-- 20261216190000: approved per-offer discount and delivery-subsidy caps.
-- Cap values are deliberately not seeded. Positive discounts/subsidies fail closed
-- until an owner/finance-approved cap policy exists for the offer and currency.
begin;

create table private.offer_campaign_cap_policies (
  id uuid primary key default gen_random_uuid(),
  offer_id text not null references public.offers(id) on delete restrict,
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  policy_version text not null check (length(trim(policy_version)) between 1 and 80),
  max_discount_minor bigint,
  max_discount_bps integer,
  max_delivery_subsidy_minor bigint,
  max_delivery_subsidy_bps integer,
  effective_from timestamptz not null,
  effective_until timestamptz,
  approved_by uuid,
  approved_at timestamptz,
  approval_reference text,
  created_at timestamptz not null default now(),
  constraint offer_campaign_cap_effective_window
    check (effective_until is null or effective_until > effective_from),
  constraint offer_campaign_cap_discount_amount
    check (max_discount_minor is null or max_discount_minor >= 0),
  constraint offer_campaign_cap_discount_rate
    check (max_discount_bps is null or max_discount_bps between 0 and 10000),
  constraint offer_campaign_cap_delivery_amount
    check (max_delivery_subsidy_minor is null or max_delivery_subsidy_minor >= 0),
  constraint offer_campaign_cap_delivery_rate
    check (max_delivery_subsidy_bps is null or max_delivery_subsidy_bps between 0 and 10000),
  constraint offer_campaign_cap_approval_pair
    check (
      (approved_by is null and approved_at is null and approval_reference is null)
      or
      (approved_by is not null and approved_at is not null
       and length(trim(coalesce(approval_reference,''))) between 1 and 160)
    )
);
create unique index offer_campaign_cap_policy_version_unique
  on private.offer_campaign_cap_policies(offer_id,currency,policy_version);

create table private.offer_campaign_cap_revocations (
  policy_id uuid primary key references private.offer_campaign_cap_policies(id) on delete restrict,
  revoked_by uuid not null,
  revoked_at timestamptz not null default now(),
  reason text not null check (length(trim(reason)) between 8 and 1000),
  approval_reference text not null check (length(trim(approval_reference)) between 1 and 160)
);

alter table private.offer_campaign_cap_policies enable row level security;
alter table private.offer_campaign_cap_revocations enable row level security;
revoke all on private.offer_campaign_cap_policies from public,anon,authenticated,service_role;
revoke all on private.offer_campaign_cap_revocations from public,anon,authenticated,service_role;

comment on table private.offer_campaign_cap_policies is
  'Owner/finance-approved, versioned per-offer/per-currency ceilings. No default or seeded cap values.';
comment on column private.offer_campaign_cap_policies.max_discount_minor is
  'Maximum total discount for one offer checkout in currency minor units; null means unconfigured and therefore disallowed for a positive discount.';
comment on column private.offer_campaign_cap_policies.max_discount_bps is
  'Maximum discount as basis points of gross merchandise; null means unconfigured.';
comment on column private.offer_campaign_cap_policies.max_delivery_subsidy_minor is
  'Maximum delivery subsidy for one offer checkout in currency minor units; null means unconfigured.';
comment on column private.offer_campaign_cap_policies.max_delivery_subsidy_bps is
  'Maximum delivery subsidy as basis points of the pre-subsidy delivery charge; null means unconfigured.';

create or replace function private.reject_offer_campaign_cap_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name='offer_campaign_cap_policies' and old.approved_at is null then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  raise exception 'Approved offer campaign cap policies and revocations are immutable; supersede or revoke by append-only record.'
    using errcode='55000';
end
$$;
revoke all on function private.reject_offer_campaign_cap_mutation() from public,anon,authenticated,service_role;

create trigger offer_campaign_cap_policy_immutable
before update or delete on private.offer_campaign_cap_policies
for each row execute function private.reject_offer_campaign_cap_mutation();
create trigger offer_campaign_cap_revocation_immutable
before update or delete on private.offer_campaign_cap_revocations
for each row execute function private.reject_offer_campaign_cap_mutation();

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
    'approved_at',v_policy.approved_at,'approval_reference',v_policy.approval_reference
  );
end
$$;
revoke all on function private.resolve_offer_campaign_cap_policy(text,text,timestamptz) from public,anon,authenticated,service_role;

create or replace function private.assert_offer_campaign_caps(
  p_offer_id text,p_currency text,p_gross_minor bigint,p_discount_minor bigint,
  p_delivery_basis_minor bigint,p_delivery_subsidy_minor bigint,p_quoted_at timestamptz
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_policy jsonb;
  v_max_discount bigint;
  v_discount_bps integer;
  v_max_delivery bigint;
  v_delivery_bps integer;
begin
  if p_gross_minor is null or p_gross_minor<0
     or p_discount_minor is null or p_discount_minor<0
     or p_delivery_basis_minor is null or p_delivery_basis_minor<0
     or p_delivery_subsidy_minor is null or p_delivery_subsidy_minor<0
     or p_discount_minor>p_gross_minor then
    raise exception 'Invalid offer campaign cap calculation inputs.';
  end if;
  if p_discount_minor=0 and p_delivery_subsidy_minor=0 then
    return jsonb_build_object('required',false,'discount_minor',0,'delivery_subsidy_minor',0);
  end if;

  v_policy:=private.resolve_offer_campaign_cap_policy(p_offer_id,p_currency,p_quoted_at);
  v_max_discount:=nullif(v_policy->>'max_discount_minor','')::bigint;
  v_discount_bps:=nullif(v_policy->>'max_discount_bps','')::integer;
  v_max_delivery:=nullif(v_policy->>'max_delivery_subsidy_minor','')::bigint;
  v_delivery_bps:=nullif(v_policy->>'max_delivery_subsidy_bps','')::integer;

  if p_discount_minor>0 then
    if v_max_discount is null and v_discount_bps is null then
      raise exception 'Discount cap is not configured for offer % and currency %.',p_offer_id,p_currency;
    end if;
    if v_max_discount is not null and p_discount_minor>v_max_discount then
      raise exception 'Offer discount exceeds its approved per-checkout amount cap.';
    end if;
    if v_discount_bps is not null
       and p_discount_minor::numeric*10000 > p_gross_minor::numeric*v_discount_bps then
      raise exception 'Offer discount exceeds its approved gross-merchandise percentage cap.';
    end if;
  end if;

  if p_delivery_subsidy_minor>0 then
    if v_max_delivery is null and v_delivery_bps is null then
      raise exception 'Delivery subsidy cap is not configured for offer % and currency %.',p_offer_id,p_currency;
    end if;
    if p_delivery_basis_minor<=0 then
      raise exception 'A positive pre-subsidy delivery charge is required for a delivery subsidy.';
    end if;
    if v_max_delivery is not null and p_delivery_subsidy_minor>v_max_delivery then
      raise exception 'Delivery subsidy exceeds its approved per-checkout amount cap.';
    end if;
    if v_delivery_bps is not null
       and p_delivery_subsidy_minor::numeric*10000 > p_delivery_basis_minor::numeric*v_delivery_bps then
      raise exception 'Delivery subsidy exceeds its approved pre-subsidy delivery percentage cap.';
    end if;
  end if;

  return v_policy || jsonb_build_object(
    'required',true,'gross_merchandise_minor',p_gross_minor,
    'discount_minor',p_discount_minor,'delivery_basis_minor',p_delivery_basis_minor,
    'delivery_subsidy_minor',p_delivery_subsidy_minor
  );
end
$$;
revoke all on function private.assert_offer_campaign_caps(text,text,bigint,bigint,bigint,bigint,timestamptz) from public,anon,authenticated,service_role;

create or replace function private.extend_offer_campaign_reservation_for_subsidy(
  p_reservation_id uuid,p_amount_minor bigint
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res private.offer_budget_reservations%rowtype;
begin
  if p_reservation_id is null or p_amount_minor is null or p_amount_minor<=0 then
    raise exception 'Invalid delivery subsidy reservation extension.';
  end if;
  select * into v_res from private.offer_budget_reservations
  where id=p_reservation_id for update;
  if not found or v_res.status<>'reserved' then
    raise exception 'An active campaign reservation is required for delivery subsidy.';
  end if;
  if v_res.amount_minor::numeric+p_amount_minor::numeric>9223372036854775807 then
    raise exception 'Combined campaign reservation exceeds the supported integer range.';
  end if;

  update private.offer_campaign_budgets
  set reserved_minor=reserved_minor+p_amount_minor,updated_at=now()
  where offer_id=v_res.offer_id and currency=v_res.currency
    and reserved_minor::numeric+consumed_minor::numeric+p_amount_minor::numeric<=approved_budget_minor::numeric;
  if not found then
    raise exception 'Campaign budget cannot cover the delivery subsidy reservation.';
  end if;

  update private.offer_budget_reservations
  set amount_minor=amount_minor+p_amount_minor
  where id=p_reservation_id and status='reserved';
  if not found then raise exception 'Campaign reservation changed while extending delivery subsidy.'; end if;
  return p_reservation_id;
end
$$;
revoke all on function private.extend_offer_campaign_reservation_for_subsidy(uuid,bigint) from public,anon,authenticated,service_role;

-- Record amount-only campaign reservation extensions as append-only audit events too.
create or replace function private.audit_offer_budget_reservation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    insert into private.offer_budget_reservation_events(
      reservation_id,order_id,offer_id,currency,amount_minor,from_status,to_status,actor_id
    ) values(new.id,new.order_id,new.offer_id,new.currency,new.amount_minor,null,new.status,auth.uid());
    return new;
  end if;
  if old.status is distinct from new.status or old.amount_minor is distinct from new.amount_minor then
    insert into private.offer_budget_reservation_events(
      reservation_id,order_id,offer_id,currency,amount_minor,from_status,to_status,actor_id,reason
    ) values(
      new.id,new.order_id,new.offer_id,new.currency,new.amount_minor,old.status,new.status,
      auth.uid(),
      case when old.amount_minor is distinct from new.amount_minor
        then 'Delivery subsidy cap reservation extension'
        else coalesce(new.release_reason,'') end
    );
  end if;
  return new;
end
$$;
revoke all on function private.audit_offer_budget_reservation() from public,anon,authenticated,service_role;

-- The existing BEFORE INSERT snapshot guard is the authoritative cap boundary.
-- It reads subsidy only from the server-created v1 checkout snapshot, applies the
-- cap policy, extends the existing atomic campaign hold, and hashes the evidence.
create or replace function private.guard_snapshot_v2_store_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amounts jsonb:=new.payload->'amounts';
  v_policy jsonb:=new.payload->'policy';
  v_order public.orders%rowtype;
  v_gross bigint;
  v_net bigint;
  v_discount bigint;
  v_platform_discount bigint;
  v_delivery bigint;
  v_delivery_subsidy bigint;
  v_delivery_basis bigint;
  v_total bigint;
  v_offer_id text;
  v_cap_evidence jsonb;
  v_reservation uuid;
  v_reserved numeric;
begin
  perform private.validate_snapshot_v2_store_totals(new.payload->'items',new.payload->'store_allocations');
  select * into strict v_order from public.orders where id=new.order_id;
  v_gross:=(v_amounts->>'gross_merchandise_minor')::bigint;
  v_net:=(v_amounts->>'net_merchandise_minor')::bigint;
  v_discount:=(v_amounts->>'discount_minor')::bigint;
  v_platform_discount:=(v_amounts->>'platform_funded_discount_minor')::bigint;
  v_delivery:=(v_amounts->>'delivery_fee_minor')::bigint;
  v_total:=(v_amounts->>'total_minor')::bigint;
  v_delivery_subsidy:=coalesce(nullif(v_order.checkout_snapshot->'amounts'->>'delivery_subsidy_minor','')::bigint,0);
  v_delivery_basis:=v_delivery+v_delivery_subsidy;
  v_offer_id:=nullif(new.payload->>'offer_id','');

  if new.payload->>'order_id' is distinct from new.order_id
     or new.payload->>'offer_id' is distinct from v_order.financial_offer_id
     or upper(new.currency) is distinct from upper(v_order.currency)
     or new.currency_exponent is distinct from (v_order.checkout_snapshot->>'currency_exponent')::smallint
     or v_order.checkout_snapshot_version<>1
     or v_gross is null or v_net is null or v_discount is null or v_platform_discount is null
     or v_delivery is null or v_total is null or v_delivery_subsidy<0
     or v_gross-v_net<>v_discount or v_net+v_delivery<>v_total
     or v_total<>round(v_order.total*100)::bigint
     or v_delivery<>round(v_order.delivery_fee*100)::bigint
     or v_discount<>round(coalesce(v_order.discount,0)*100)::bigint
     or v_gross<>(v_order.checkout_snapshot->'amounts'->>'gross_merchandise_minor')::bigint
     or v_net<>(v_order.checkout_snapshot->'amounts'->>'net_merchandise_minor')::bigint then
    raise exception 'Snapshot v2 does not agree with immutable checkout quote identity or totals.';
  end if;

  if v_discount>0 or v_delivery_subsidy>0 then
    if v_offer_id is null then
      raise exception 'Discount or delivery subsidy requires an identifiable offer campaign.';
    end if;
    v_cap_evidence:=private.assert_offer_campaign_caps(
      v_offer_id,upper(new.currency),v_gross,v_discount,v_delivery_basis,v_delivery_subsidy,new.created_at
    );
  else
    v_cap_evidence:=null;
  end if;

  if v_delivery_subsidy>0 then
    if v_platform_discount>0 then
      if cardinality(new.budget_reservation_ids)<>1 then
        raise exception 'A single active platform campaign reservation is required before adding delivery subsidy.';
      end if;
      v_reservation:=new.budget_reservation_ids[1];
      perform private.extend_offer_campaign_reservation_for_subsidy(v_reservation,v_delivery_subsidy);
    else
      if cardinality(new.budget_reservation_ids)<>0 then
        raise exception 'Unexpected campaign reservation identifiers for seller-funded discount.';
      end if;
      v_reservation:=private.reserve_offer_campaign_budget(
        new.order_id,v_offer_id,upper(new.currency),v_delivery_subsidy
      );
      new.budget_reservation_ids:=array_append(new.budget_reservation_ids,v_reservation);
    end if;
  end if;

  select coalesce(sum(r.amount_minor),0) into v_reserved
  from private.offer_budget_reservations r
  where r.id=any(new.budget_reservation_ids)
    and r.order_id=new.order_id and r.currency=upper(new.currency) and r.status='reserved';
  if v_reserved<>v_platform_discount::numeric+v_delivery_subsidy::numeric then
    raise exception 'Campaign reservations must exactly match platform discount plus delivery subsidy.';
  end if;

  v_amounts:=v_amounts||jsonb_build_object(
    'delivery_subsidy_minor',v_delivery_subsidy,
    'delivery_charge_before_subsidy_minor',v_delivery_basis
  );
  v_policy:=coalesce(v_policy,'{}'::jsonb);
  if v_cap_evidence is not null then
    v_policy:=v_policy||jsonb_build_object('offer_campaign_caps',v_cap_evidence);
  end if;
  new.payload:=jsonb_set(new.payload,'{amounts}',v_amounts,true);
  new.payload:=jsonb_set(new.payload,'{policy}',v_policy,true);
  new.payload:=jsonb_set(new.payload,'{budget_reservation_ids}',to_jsonb(new.budget_reservation_ids),true);

  if new.payload->'budget_reservation_ids' is distinct from to_jsonb(new.budget_reservation_ids) then
    raise exception 'Snapshot campaign reservation references do not match persisted reservation IDs.';
  end if;
  new.payload_hash:=encode(extensions.digest(convert_to(new.payload::text,'UTF8'),'sha256'),'hex');
  return new;
end
$$;
revoke all on function private.guard_snapshot_v2_store_totals() from public,anon,authenticated,service_role;

comment on function private.guard_snapshot_v2_store_totals() is
  'FIN-02A insert guard: validates quote identity and totals, enforces approved offer discount/delivery-subsidy caps, extends the atomic campaign reservation, and hashes immutable cap evidence.';

commit;
