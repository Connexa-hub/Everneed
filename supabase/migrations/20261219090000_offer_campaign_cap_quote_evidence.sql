-- 20261219090000: retain cap approver identity and expose the same cap check to quote construction.
-- This migration is a local-CI change only; no staging or production application is authorized.
begin;

create or replace function private.resolve_offer_campaign_cap_policy(
  p_offer_id text,p_currency text,p_quoted_at timestamptz
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_policy private.offer_campaign_cap_policies%rowtype;
begin
  if nullif(trim(p_offer_id),'') is null or p_currency is null
     or upper(p_currency) !~ '^[A-Z]{3}$' or p_quoted_at is null then
    raise exception 'Invalid offer campaign cap lookup.';
  end if;

  select count(*) into v_count
  from private.offer_campaign_cap_policies p
  where p.offer_id=p_offer_id and p.currency=upper(p_currency)
    and p.approved_by is not null and p.approved_at is not null and p.approved_at<=p_quoted_at
    and length(trim(coalesce(p.approval_reference,'')))>0
    and p.effective_from<=p_quoted_at and (p.effective_until is null or p.effective_until>p_quoted_at)
    and not exists(select 1 from private.offer_campaign_cap_revocations r where r.policy_id=p.id);

  if v_count<>1 then
    raise exception 'No unique approved offer campaign cap policy for offer % and currency %.',p_offer_id,upper(p_currency);
  end if;

  select p.* into strict v_policy
  from private.offer_campaign_cap_policies p
  where p.offer_id=p_offer_id and p.currency=upper(p_currency)
    and p.approved_by is not null and p.approved_at is not null and p.approved_at<=p_quoted_at
    and length(trim(coalesce(p.approval_reference,'')))>0
    and p.effective_from<=p_quoted_at and (p.effective_until is null or p.effective_until>p_quoted_at)
    and not exists(select 1 from private.offer_campaign_cap_revocations r where r.policy_id=p.id);

  return jsonb_build_object(
    'policy_id',v_policy.id,'policy_version',v_policy.policy_version,
    'offer_id',v_policy.offer_id,'currency',v_policy.currency,
    'max_discount_minor',v_policy.max_discount_minor,'max_discount_bps',v_policy.max_discount_bps,
    'max_delivery_subsidy_minor',v_policy.max_delivery_subsidy_minor,
    'max_delivery_subsidy_bps',v_policy.max_delivery_subsidy_bps,
    'effective_from',v_policy.effective_from,'effective_until',v_policy.effective_until,
    'approved_by',v_policy.approved_by,
    'approved_at',v_policy.approved_at,'approval_reference',v_policy.approval_reference
  );
end
$$;
revoke all on function private.resolve_offer_campaign_cap_policy(text,text,timestamptz) from public,anon,authenticated,service_role;

-- Replace the five-argument helper with a defaulted extended signature. Existing
-- callers retain their five-argument call shape; quote/allocation callers that
-- know the authoritative offer and amounts must supply all cap inputs.
drop function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz);

create function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now(),
  p_offer_id text default null,
  p_gross_minor bigint default null,
  p_discount_minor bigint default 0,
  p_delivery_basis_minor bigint default 0,
  p_delivery_subsidy_minor bigint default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_basis_item text;
  v_basis_items jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_item_basis_minor bigint;
  v_is_official boolean;
  v_rate numeric;
  v_commission_minor bigint;
  v_commission_percentage_minor bigint;
  v_minimum_commission_minor bigint;
  v_delivery_minor bigint;
  v_minimum_delivery_basket_minor bigint;
  v_small_order_fee_minor bigint;
  v_basket_minor bigint:=0;
  v_total_commission_minor bigint:=0;
  v_exponent smallint;
  v_seller_quotes jsonb:='[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
  v_cap_evidence jsonb;
begin
  if p_country is null or p_country !~ '^[A-Z]{2}$'
     or p_currency is null or p_currency !~ '^[A-Z]{3}$'
     or p_route is null or p_route not in ('direct','hub')
     or p_quoted_at is null or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;
  if p_discount_minor is null or p_discount_minor<0
     or p_delivery_basis_minor is null or p_delivery_basis_minor<0
     or p_delivery_subsidy_minor is null or p_delivery_subsidy_minor<0 then
    raise exception 'Invalid offer campaign cap quote amounts.';
  end if;
  if (p_discount_minor>0 or p_delivery_subsidy_minor>0)
     and (nullif(trim(p_offer_id),'') is null or p_gross_minor is null or p_gross_minor<0) then
    raise exception 'Positive offer discount or delivery subsidy requires an identifiable campaign and gross merchandise basis.';
  end if;

  v_seller_count:=jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;
  select count(distinct value->>'store_id') into v_distinct_seller_count from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count<>v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent:=private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy:=private.resolve_commercial_fee_policy('delivery',p_country,p_currency,p_route,null,p_quoted_at);
  if (v_delivery_policy->>'currency_exponent')::smallint<>v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor:=(v_delivery_policy->>'delivery_fee_minor')::bigint;
  v_minimum_delivery_basket_minor:=(v_delivery_policy->>'minimum_delivery_basket_minor')::bigint;
  v_small_order_fee_minor:=(v_delivery_policy->>'small_order_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id:=nullif(trim(v_seller->>'store_id'),'');
    v_basis_items:=v_seller->'commission_basis_items';
    if v_store_id is null or jsonb_typeof(v_basis_items) is distinct from 'array'
       or jsonb_array_length(v_basis_items) not between 1 and 50 then
      raise exception 'Seller commission basis must contain 1 to 50 integer minor-unit item amounts.';
    end if;

    v_basis_minor:=0;
    v_commission_minor:=0;
    v_commission_percentage_minor:=0;
    select s.is_official into v_is_official from public.stores s where s.id=v_store_id;
    if not found then raise exception 'Commercial quote references an unknown seller store.'; end if;

    if coalesce(v_is_official,false) then
      v_rate:=0;
      v_minimum_commission_minor:=0;
      v_commission_policy:=null;
    else
      v_commission_policy:=private.resolve_commercial_fee_policy('commission',p_country,p_currency,'any',v_store_id,p_quoted_at);
      if (v_commission_policy->>'currency_exponent')::smallint<>v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate:=(v_commission_policy->>'commission_rate_pct')::numeric;
      v_minimum_commission_minor:=(v_commission_policy->>'minimum_commission_minor')::bigint;
    end if;

    for v_basis_item in select value #>> '{}' from jsonb_array_elements(v_basis_items) loop
      if coalesce(v_basis_item,'') !~ '^[0-9]+$' then
        raise exception 'Seller commission basis items must be non-negative integer minor-unit amounts.';
      end if;
      v_item_basis_minor:=v_basis_item::bigint;
      v_basis_minor:=v_basis_minor+v_item_basis_minor;
      v_basket_minor:=v_basket_minor+v_item_basis_minor;
      v_commission_minor:=v_commission_minor+private.commercial_commission_minor(v_item_basis_minor,v_rate);
    end loop;

    v_commission_percentage_minor:=v_commission_minor;
    v_commission_minor:=greatest(v_commission_minor,coalesce(v_minimum_commission_minor,0));
    v_total_commission_minor:=v_total_commission_minor+v_commission_minor;
    v_seller_quotes:=v_seller_quotes||jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,'seller_plan_id',case when v_commission_policy is null then null else v_commission_policy->'seller_plan_id' end,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,'commission_percentage_minor',v_commission_percentage_minor,
      'minimum_commission_minor',coalesce(v_minimum_commission_minor,0),'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  if v_basket_minor < v_minimum_delivery_basket_minor then
    v_delivery_minor:=v_delivery_minor+v_small_order_fee_minor;
  end if;

  if p_discount_minor>0 or p_delivery_subsidy_minor>0 then
    v_cap_evidence:=private.assert_offer_campaign_caps(
      p_offer_id,upper(p_currency),p_gross_minor,p_discount_minor,
      p_delivery_basis_minor,p_delivery_subsidy_minor,p_quoted_at
    );
  else
    v_cap_evidence:=null;
  end if;

  return jsonb_build_object(
    'schema_version',1,'quoted_at',p_quoted_at,'country',p_country,'currency',p_currency,
    'currency_exponent',v_exponent,'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id','policy_version',v_delivery_policy->'policy_version',
      'base_amount_minor',(v_delivery_policy->>'delivery_fee_minor')::bigint,
      'basket_minor',v_basket_minor,'minimum_basket_minor',v_minimum_delivery_basket_minor,
      'small_order_fee_minor',case when v_basket_minor < v_minimum_delivery_basket_minor then v_small_order_fee_minor else 0 end,
      'amount_minor',v_delivery_minor,'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object('delivery_fee_minor',v_delivery_minor,'commission_minor',v_total_commission_minor),
    'offer_campaign_caps',v_cap_evidence
  );
end
$$;
revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz,text,bigint,bigint,bigint,bigint) from public,anon,authenticated,service_role;

commit;
