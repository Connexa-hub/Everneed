-- 20261215100000: freeze scoped-offer eligibility and seller funding consent at quote time.
-- Sensitive quote context stays in a private immutable table, never the shopper-readable orders row.
begin;
create table private.order_financial_quote_context (
  order_id text primary key references public.orders(id) on delete restrict,
  quote_context jsonb not null check (jsonb_typeof(quote_context)='object'),
  created_at timestamptz not null default now()
);
alter table private.order_financial_quote_context enable row level security;
revoke all on private.order_financial_quote_context from public,anon,authenticated,service_role;
comment on table private.order_financial_quote_context is
  'Private immutable quote-time product category, promotion scope/target and seller funding consent evidence used only by the v2 snapshot builder.';

create or replace function private.reject_order_financial_quote_context_mutation()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  raise exception 'Checkout financial quote context is immutable.' using errcode='55000';
end
$$;
revoke all on function private.reject_order_financial_quote_context_mutation() from public,anon,authenticated,service_role;
create trigger order_financial_quote_context_immutable
before update or delete on private.order_financial_quote_context
for each row execute function private.reject_order_financial_quote_context_mutation();


create or replace function public.get_offer_store_funding_quote_context(
  p_offer_id text,p_store_ids text[]
) returns jsonb
language plpgsql stable security definer set search_path=''
as $$
declare v_rows jsonb;
begin
  if coalesce(auth.role(),'')<>'service_role' then raise exception 'Service role required.'; end if;
  if p_offer_id is null or length(trim(p_offer_id)) not between 1 and 128
     or p_store_ids is null or cardinality(p_store_ids) not between 1 and 50
     or exists(select 1 from unnest(p_store_ids) as u(store_id) where nullif(trim(u.store_id),'') is null) then
    raise exception 'Invalid quote-time funding context request.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'store_id',c.store_id,'seller_funding_bps',c.seller_funding_bps,
    'consented_at',c.consented_at,'consented_by',c.consented_by
  ) order by c.store_id),'[]'::jsonb)
  into v_rows
  from private.offer_store_funding_consent c
  where c.offer_id=p_offer_id and c.store_id=any(p_store_ids) and c.revoked_at is null;
  return v_rows;
end
$$;
revoke all on function public.get_offer_store_funding_quote_context(text,text[]) from public,anon,authenticated,service_role;
grant execute on function public.get_offer_store_funding_quote_context(text,text[]) to service_role;


create or replace function public.create_order_with_financial_snapshot_v2(
  p_user uuid,p_items jsonb,p_country text,p_pm text,p_cust jsonb,
  p_k numeric,p_cur text,p_discount_base numeric,p_offer jsonb,p_fee numeric,
  p_card_id text,p_pricing_context jsonb
) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
  v_order jsonb;
  v_order_id text;
  v_offer_id text;
  v_snapshot jsonb;
  v_quote_context jsonb;
begin
  if coalesce(auth.role(),'')<>'service_role' then
    raise exception 'Service role required.';
  end if;
  if p_pm is distinct from 'card' then
    raise exception 'Financial snapshot v2 is restricted to card checkout.';
  end if;

  v_quote_context:=p_pricing_context->'financial_quote_context';
  if jsonb_typeof(v_quote_context) is distinct from 'object'
     or v_quote_context->>'schema_version' is distinct from '1'
     or jsonb_typeof(v_quote_context->'items') is distinct from 'array'
     or jsonb_typeof(v_quote_context->'seller_consents') is distinct from 'array' then
    raise exception 'Immutable financial quote context is missing or invalid.';
  end if;
  v_order := public.create_order_with_snapshot(
    p_user,p_items,p_country,p_pm,p_cust,p_k,p_cur,p_discount_base,p_offer,p_fee,p_card_id,p_pricing_context
  );
  v_order_id := v_order->>'id';
  v_offer_id := nullif(p_offer->>'id','');
  if v_offer_id is not null and not exists(select 1 from public.offers where id=v_offer_id) then
    raise exception 'Promotion identity does not match a persisted offer.';
  end if;
  update public.orders set financial_offer_id=v_offer_id where id=v_order_id;
  insert into private.order_financial_quote_context(order_id,quote_context)
  values(v_order_id,v_quote_context);
  v_snapshot := private.build_order_financial_snapshot_v2(v_order_id);
  select to_jsonb(o) into v_order from public.orders o where o.id=v_order_id;
  return v_order || jsonb_build_object('financial_snapshot_v2',v_snapshot);
end
$$;
revoke all on function public.create_order_with_financial_snapshot_v2(uuid,jsonb,text,text,jsonb,numeric,text,numeric,jsonb,numeric,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_order_with_financial_snapshot_v2(uuid,jsonb,text,text,jsonb,numeric,text,numeric,jsonb,numeric,text,jsonb) to service_role;
revoke all on function private.build_order_financial_snapshot_v2(text) from public,anon,authenticated,service_role;
create or replace function private.build_order_financial_snapshot_v2(p_order_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_v1 jsonb;
  v_offer_id text;
  v_currency text;
  v_exponent smallint;
  v_gross bigint;
  v_net bigint;
  v_discount bigint;
  v_rounding_adjustment bigint;
  v_delivery bigint;
  v_total bigint;
  v_item_count integer;
  v_input jsonb;
  v_alloc jsonb;
  v_items jsonb;
  v_store_allocations jsonb;
  v_platform_discount bigint;
  v_reservation uuid;
  v_reservations uuid[] := '{}';
  v_payload jsonb;
  v_offer_scope text;
  v_offer_target text;
  v_financial_quote_context jsonb;
  v_seller_bps integer;
  v_policy text := 'commission-policy-v1';
begin
  if p_order_id is null or length(trim(p_order_id)) not between 1 and 128 then
    raise exception 'Invalid order identifier.';
  end if;
  select * into strict v_order from public.orders where id=p_order_id for update;
  if v_order.checkout_snapshot is null or v_order.checkout_snapshot_version<>1
     or v_order.payment_status not in ('awaiting_payment','awaiting_transfer')
     or exists(select 1 from private.order_financial_snapshots_v2 where order_id=p_order_id) then
    raise exception 'Order is not eligible for financial snapshot v2.';
  end if;
  v_v1:=v_order.checkout_snapshot;
  select quote_context into strict v_financial_quote_context
  from private.order_financial_quote_context where order_id=p_order_id;
  if jsonb_typeof(v_financial_quote_context) is distinct from 'object'
     or v_financial_quote_context->>'schema_version' is distinct from '1'
     or jsonb_typeof(v_financial_quote_context->'items') is distinct from 'array'
     or jsonb_typeof(v_financial_quote_context->'seller_consents') is distinct from 'array'
     or jsonb_array_length(v_financial_quote_context->'items')<>(
       select count(*)::integer from public.order_items where order_id=p_order_id
     ) then
    raise exception 'Quote-time financial context does not match persisted checkout items.';
  end if;
  v_offer_id:=v_order.financial_offer_id;
  v_currency:=upper(v_order.currency);
  v_exponent:=(v_v1->>'currency_exponent')::smallint;
  v_gross:=(v_v1->'amounts'->>'gross_merchandise_minor')::bigint;
  v_net:=(v_v1->'amounts'->>'net_merchandise_minor')::bigint;
  v_discount:=coalesce((v_v1->'amounts'->>'recorded_order_discount_minor')::bigint,0);
  v_delivery:=(v_v1->'amounts'->>'delivery_fee_minor')::bigint;
  v_total:=(v_v1->'amounts'->>'total_minor')::bigint;

  select count(*)::integer into v_item_count
  from public.order_items where order_id=p_order_id;

  if v_gross<=0 or v_net<0 or v_discount<0 or v_discount>v_gross
     or v_delivery<0 or v_total<>v_net+v_delivery
     or v_item_count not between 1 and 50 then
    raise exception 'V1 checkout quote does not reconcile; refusing financial snapshot v2.';
  end if;
  v_rounding_adjustment:=v_net-(v_gross-v_discount);
  if abs(v_rounding_adjustment)>v_item_count then
    raise exception 'V1 rounding adjustment exceeds the safe per-line rounding bound.';
  end if;
  if v_discount>0 and v_offer_id is null then
    raise exception 'Discount funding cannot be identified; checkout must fail closed.';
  end if;
  if v_offer_id is not null then
    if jsonb_typeof(v_financial_quote_context->'offer') is distinct from 'object'
       or v_financial_quote_context->'offer'->>'id' is distinct from v_offer_id then
      raise exception 'Quote-time promotion identity does not match the order.';
    end if;
    v_offer_scope:=v_financial_quote_context->'offer'->>'scope';
    v_offer_target:=v_financial_quote_context->'offer'->>'target';
    if v_offer_scope is null or v_offer_scope not in ('all','collection')
       or (v_offer_scope='collection' and coalesce(length(trim(v_offer_target)),0)=0) then
      raise exception 'Quote-time promotion scope or target is unsupported; checkout must fail closed.';
    end if;
  elsif jsonb_typeof(v_financial_quote_context->'offer')='object' then
    raise exception 'Quote-time promotion context exists without an order promotion identity.';
  end if;

  select jsonb_agg(jsonb_build_object(
    'order_item_id',i.id,
    'store_id',i.store_id,
    'gross_minor',round(i.line_total*100)::bigint,
    'commission_rate',f.commission_rate,
    'seller_funding_bps',coalesce(nullif(qc.consent_context->>'seller_funding_bps','')::integer,0),
    'platform_funding_bps',10000-coalesce(nullif(qc.consent_context->>'seller_funding_bps','')::integer,0),
    'offer_eligible',case
      when v_offer_id is null then false
      when v_offer_scope='all' then true
      when v_offer_scope='collection' then coalesce(qi.item_context->>'category'=v_offer_target,false)
      else false
    end
  ) order by i.id)
  into v_input
  from public.order_items i
  join public.order_item_fees f on f.order_item_id=i.id
  left join lateral (
    select q.value as item_context
    from jsonb_array_elements(v_financial_quote_context->'items') q(value)
    where q.value->>'store_id'=i.store_id
      and (q.value->>'product_id') is not distinct from i.product_id::text
    limit 1
  ) qi on true
  left join lateral (
    select q.value as consent_context
    from jsonb_array_elements(v_financial_quote_context->'seller_consents') q(value)
    where q.value->>'store_id'=i.store_id
    limit 1
  ) qc on true
  where i.order_id=p_order_id;

  if v_input is null or jsonb_array_length(v_input) not between 1 and 50 then
    raise exception 'Persisted checkout items or commission records are incomplete.';
  end if;

  v_alloc:=private.allocate_order_financial_items_v2_scoped(v_input,v_discount);
  v_items:=v_alloc->'items';
  v_platform_discount:=(v_alloc->>'platform_funded_discount_minor')::bigint;

  if v_platform_discount>0 then
    if v_offer_id is null then raise exception 'Platform subsidy requires an identifiable campaign.'; end if;
    v_reservation:=private.reserve_offer_campaign_budget(
      p_order_id,v_offer_id,v_currency,v_platform_discount
    );
    v_reservations:=array_append(v_reservations,v_reservation);
  end if;

  select jsonb_agg(
    e || jsonb_build_object(
      'offer_id',v_offer_id,
      'funding_source',case
        when (e->>'discount_minor')::bigint=0 then 'none'
        when (e->>'seller_discount_minor')::bigint=0 then 'platform'
        when (e->>'platform_discount_minor')::bigint=0 then 'seller'
        else 'split'
      end,
      'seller_consent_at',nullif(qc.consent_context->>'consented_at','')::timestamptz
    ) order by e->>'order_item_id'
  ) into v_items
  from jsonb_array_elements(v_items) e
  left join lateral (
    select q.value as consent_context
    from jsonb_array_elements(v_financial_quote_context->'seller_consents') q(value)
    where q.value->>'store_id'=e->>'store_id'
    limit 1
  ) qc on true;

  select jsonb_agg(jsonb_build_object(
    'store_id',x.store_id,
    'gross_minor',x.gross_minor,
    'seller_funded_discount_minor',x.seller_discount_minor,
    'platform_funded_discount_minor',x.platform_discount_minor,
    'commission_minor',x.commission_minor,
    'seller_payable_minor',x.seller_payable_minor
  ) order by x.store_id)
  into v_store_allocations
  from (
    select store_id,
      sum(gross_minor)::bigint gross_minor,
      sum(seller_discount_minor)::bigint seller_discount_minor,
      sum(platform_discount_minor)::bigint platform_discount_minor,
      sum(commission_minor)::bigint commission_minor,
      sum(seller_payable_minor)::bigint seller_payable_minor
    from jsonb_to_recordset(v_items) as a(
      store_id text,gross_minor bigint,seller_discount_minor bigint,
      platform_discount_minor bigint,commission_minor bigint,seller_payable_minor bigint
    )
    group by store_id
  ) x;

  v_payload:=jsonb_build_object(
    'schema_version',2,
    'order_id',p_order_id,
    'currency',v_currency,
    'currency_exponent',v_exponent,
    'offer_id',v_offer_id,
    'pricing',v_v1->'pricing',
    'policy',jsonb_build_object(
      'commission_policy_version',v_policy,
      'discount_funding_policy_version','seller-consent-platform-budget-v1',
      'rounding_policy',v_alloc->>'rounding_policy',
      'funding_split_rounding_policy',v_alloc->>'funding_split_rounding_policy'
    ),
    'amounts',jsonb_build_object(
      'gross_merchandise_minor',v_gross,
      'net_merchandise_minor',v_net,
      'discount_minor',v_discount,
      'rounding_adjustment_minor',v_rounding_adjustment,
      'seller_funded_discount_minor',(v_alloc->>'seller_funded_discount_minor')::bigint,
      'platform_funded_discount_minor',v_platform_discount,
      'commission_minor',(v_alloc->>'commission_minor')::bigint,
      'seller_payable_minor',(v_alloc->>'seller_payable_minor')::bigint,
      'delivery_fee_minor',v_delivery,
      'total_minor',v_total
    ),
    'items',v_items,
    'store_allocations',v_store_allocations,
    'budget_reservation_ids',to_jsonb(v_reservations)
  );
  if current_setting('app.fin02a_debug',true)='on' then
    raise notice 'FIN02A DEBUG amounts=% items=%',v_payload->'amounts',v_payload->'items';
  end if;
  perform public.persist_order_financial_snapshot_v2(p_order_id,v_payload,v_reservations);
  return v_payload;
end
$$;
commit;
