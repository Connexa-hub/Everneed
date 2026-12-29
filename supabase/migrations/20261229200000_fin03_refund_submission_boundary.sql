-- FIN-03: enforce replay facts and a one-shot server-authored submission boundary.
begin;
create or replace function private.claim_provider_refund_submission(
  p_refund_id text
)
returns table (
  provider_refund_id uuid,
  refund_id text,
  payment_attempt_id uuid,
  idempotency_key text,
  amount_minor bigint,
  currency text,
  currency_exponent smallint,
  status text,
  replayed boolean
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order_id text;
  v_order public.orders%rowtype;
  v_refund public.refunds%rowtype;
  v_attempt private.payment_attempts%rowtype;
  v_existing private.provider_refunds%rowtype;
  v_attempt_count integer;
  v_exponent smallint;
  v_scale numeric;
  v_snapshot_total_minor bigint;
  v_amount_minor numeric;
  v_expected_hash text;
  v_idempotency_key text;
  v_replayed boolean := false;
  v_existing_found boolean := false;
begin
  if p_refund_id is null or btrim(p_refund_id) = '' then
    raise exception 'A refund ID is required.';
  end if;

  -- Lock refund before order, matching the provider-confirmation trigger's
  -- refund-row -> order-row lock order and avoiding a claim/confirmation deadlock.
  select r.*
    into v_refund
    from public.refunds as r
   where r.id = p_refund_id
   for update;
  if not found then
    raise exception 'Refund not found.';
  end if;
  v_order_id := v_refund.order_id;

  select o.*
    into v_order
    from public.orders as o
   where o.id = v_order_id
   for update;
  if not found then
    raise exception 'Refund order not found.';
  end if;

  -- The key is server-derived and stable across retries. A caller cannot create
  -- a second provider idempotency key to bypass an uncertain first submission.
  v_idempotency_key := 'everneed-refund-v1:' || v_refund.id;

  select pr.*
    into v_existing
    from private.provider_refunds as pr
   where pr.refund_id = v_refund.id
   for update;
  v_existing_found := found;

  if v_refund.status not in ('approved','processed') then
    raise exception 'Refund must be approved or already processed before provider claim replay.';
  end if;

  if v_order.payment_status not in ('paid', 'partially_refunded') then
    raise exception 'Refund order does not have a captured payment.';
  end if;

  -- Do not submit against legacy or malformed snapshots. No current catalog,
  -- mutable order total, or guessed currency exponent is used as a substitute.
  if v_order.checkout_snapshot is null
     or jsonb_typeof(v_order.checkout_snapshot) <> 'object'
     or v_order.checkout_snapshot_version is distinct from 1
     or v_order.checkout_snapshot_hash is null
     or v_order.currency is null
     or v_order.currency !~ '^[A-Z]{3}$'
     or v_order.checkout_snapshot->>'order_id' is distinct from v_order.id
     or v_order.checkout_snapshot->>'user_id' is distinct from v_order.user_id::text
     or v_order.checkout_snapshot->>'currency' is distinct from v_order.currency
     or coalesce(v_order.checkout_snapshot->>'currency_exponent', '') !~ '^[0-4]$'
     or coalesce(v_order.checkout_snapshot #>> '{amounts,total_minor}', '') !~ '^[1-9][0-9]*$' then
    raise exception 'Refund submission requires a valid immutable checkout snapshot.';
  end if;

  v_exponent := (v_order.checkout_snapshot->>'currency_exponent')::smallint;
  v_scale := power(10::numeric, v_exponent);
  v_snapshot_total_minor := (v_order.checkout_snapshot #>> '{amounts,total_minor}')::bigint;
  v_expected_hash := encode(
    extensions.digest(convert_to(v_order.checkout_snapshot::text, 'UTF8'), 'sha256'),
    'hex'
  );

  if v_order.checkout_snapshot_hash is distinct from v_expected_hash
     or v_order.total * v_scale is distinct from v_snapshot_total_minor::numeric then
    raise exception 'Refund submission checkout snapshot hash or total is invalid.';
  end if;

  v_amount_minor := v_refund.amount * v_scale;
  if v_amount_minor is null
     or v_amount_minor <= 0
     or v_amount_minor <> trunc(v_amount_minor)
     or v_amount_minor > v_snapshot_total_minor then
    raise exception 'Approved refund amount is not representable within the captured payment.';
  end if;

  -- Require one and only one verified successful charge for this exact buyer,
  -- order and immutable checkout snapshot. A foreign user's attempt is ignored;
  -- multiple matching successful attempts fail closed for reconciliation.
  select count(*)
    into v_attempt_count
    from private.payment_attempts as pa
   where pa.order_id = v_order.id
     and pa.user_id = v_order.user_id
     and pa.provider = 'paystack'
     and pa.status = 'succeeded'
     and pa.provider_transaction_id is not null
     and pa.verified_at is not null
     and pa.succeeded_at is not null
     and pa.amount_minor = v_snapshot_total_minor
     and pa.currency = v_order.currency
     and pa.currency_exponent = v_exponent
     and pa.checkout_snapshot_version = v_order.checkout_snapshot_version
     and pa.checkout_snapshot_hash = v_order.checkout_snapshot_hash;

  if v_attempt_count <> 1 then
    raise exception 'Refund submission requires exactly one matching successful Paystack charge attempt.';
  end if;

  select pa.*
    into v_attempt
    from private.payment_attempts as pa
   where pa.order_id = v_order.id
     and pa.user_id = v_order.user_id
     and pa.provider = 'paystack'
     and pa.status = 'succeeded'
     and pa.provider_transaction_id is not null
     and pa.verified_at is not null
     and pa.succeeded_at is not null
     and pa.amount_minor = v_snapshot_total_minor
     and pa.currency = v_order.currency
     and pa.currency_exponent = v_exponent
     and pa.checkout_snapshot_version = v_order.checkout_snapshot_version
     and pa.checkout_snapshot_hash = v_order.checkout_snapshot_hash
   for key share;

  if v_existing_found then
    if v_existing.provider is distinct from 'paystack'
       or v_existing.refund_id is distinct from v_refund.id
       or v_existing.payment_attempt_id is distinct from v_attempt.id
       or v_existing.idempotency_key is distinct from v_idempotency_key
       or v_existing.amount_minor is distinct from v_amount_minor::bigint
       or v_existing.currency is distinct from v_order.currency
       or v_existing.currency_exponent is distinct from v_exponent
       or v_existing.status not in ('submitting','pending_provider','succeeded','failed','reconciliation_required')
       or (v_existing.status = 'submitting' and (v_existing.submitted_at is not null or v_existing.confirmed_at is not null))
       or (v_existing.status <> 'submitting' and v_existing.submitted_at is null)
       or (v_existing.status = 'succeeded' and (v_existing.confirmed_at is null or v_existing.confirmed_at < v_existing.submitted_at))
       or (v_existing.status <> 'succeeded' and v_existing.confirmed_at is not null)
       or (v_refund.status = 'processed' and v_existing.status <> 'succeeded') then
      raise exception 'Refund provider claim requires reconciliation: existing row does not match current eligible refund and verified charge facts.';
    end if;
    return query select v_existing.id,v_existing.refund_id,v_existing.payment_attempt_id,
      v_existing.idempotency_key,v_existing.amount_minor,v_existing.currency,
      v_existing.currency_exponent,v_existing.status,true;
    return;
  end if;

  insert into private.provider_refunds(
    refund_id, payment_attempt_id, provider, idempotency_key,
    amount_minor, currency, currency_exponent, status
  ) values (
    v_refund.id, v_attempt.id, 'paystack', v_idempotency_key,
    v_amount_minor::bigint, v_order.currency, v_exponent, 'submitting'
  )
  returning * into v_existing;

  return query
    select v_existing.id, v_existing.refund_id, v_existing.payment_attempt_id,
           v_existing.idempotency_key, v_existing.amount_minor, v_existing.currency,
           v_existing.currency_exponent, v_existing.status, v_replayed;
end
$function$;
;
create or replace function private.guard_refund_provider_confirmation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.orders%rowtype;
  v_attempt private.payment_attempts%rowtype;
  v_provider_refund private.provider_refunds%rowtype;
  v_exponent smallint;
  v_scale numeric;
  v_snapshot_total_minor bigint;
  v_expected_hash text;
  v_provider_refund_count integer;
begin
  if new.status <> 'processed' then
    return new;
  end if;

  -- Bind the approved refund to a valid, immutable order snapshot. Legacy orders
  -- without a verifiable snapshot cannot be represented as provider-processed.
  select o.*
    into v_order
    from public.orders as o
   where o.id = new.order_id
   for key share;

  if not found
     or v_order.checkout_snapshot is null
     or jsonb_typeof(v_order.checkout_snapshot) <> 'object'
     or v_order.checkout_snapshot_version is distinct from 1
     or v_order.checkout_snapshot_hash is null
     or v_order.currency is null
     or v_order.currency !~ '^[A-Z]{3}$'
     or v_order.checkout_snapshot->>'order_id' is distinct from v_order.id
     or v_order.checkout_snapshot->>'user_id' is distinct from v_order.user_id::text
     or v_order.checkout_snapshot->>'currency' is distinct from v_order.currency then
    raise exception 'Refund provider confirmation is not bound to a valid immutable order snapshot.';
  end if;

  v_exponent := nullif(v_order.checkout_snapshot->>'currency_exponent', '')::smallint;
  if v_exponent is null or v_exponent < 0 or v_exponent > 4 then
    raise exception 'Refund provider confirmation has no supported currency exponent.';
  end if;

  v_scale := power(10::numeric, v_exponent);
  v_snapshot_total_minor := nullif(v_order.checkout_snapshot #>> '{amounts,total_minor}', '')::bigint;
  v_expected_hash := encode(
    extensions.digest(convert_to(v_order.checkout_snapshot::text, 'UTF8'), 'sha256'),
    'hex'
  );

  if v_snapshot_total_minor is null
     or v_snapshot_total_minor <= 0
     or v_order.checkout_snapshot_hash is distinct from v_expected_hash
     or v_order.total * v_scale is distinct from v_snapshot_total_minor::numeric then
    raise exception 'Refund provider confirmation order snapshot amount or hash is invalid.';
  end if;

  if new.amount * v_scale <> trunc(new.amount * v_scale) then
    raise exception 'Approved refund amount cannot be represented in the order currency minor units.';
  end if;

  -- One approved refund maps to exactly one provider refund record here. Partial
  -- provider executions are intentionally rejected until an explicit aggregate
  -- reconciliation policy exists; no sum-of-partials shortcut is permitted.
  select count(*)
    into v_provider_refund_count
    from private.provider_refunds as pr
   where pr.refund_id = new.id;

  if v_provider_refund_count <> 1 then
    raise exception 'Refund requires exactly one provider confirmation record.';
  end if;

  select pr.*
    into v_provider_refund
    from private.provider_refunds as pr
   where pr.refund_id = new.id;

  if v_provider_refund.provider <> 'paystack'
     or v_provider_refund.status <> 'succeeded'
     or v_provider_refund.confirmed_at is null
     or v_provider_refund.submitted_at is null
     or v_provider_refund.confirmed_at < v_provider_refund.submitted_at
     or nullif(trim(v_provider_refund.provider_refund_reference), '') is null
     or nullif(trim(v_provider_refund.idempotency_key), '') is null
     or v_provider_refund.amount_minor::numeric is distinct from new.amount * v_scale
     or v_provider_refund.currency is distinct from v_order.currency
     or v_provider_refund.currency_exponent is distinct from v_exponent
     or v_provider_refund.payment_attempt_id is null then
    raise exception 'Provider refund confirmation does not exactly match the approved refund.';
  end if;

  -- The provider refund must be attached to the successful Paystack charge for
  -- this same order/customer and the exact immutable checkout amount/currency.
  select pa.*
    into v_attempt
    from private.payment_attempts as pa
   where pa.id = v_provider_refund.payment_attempt_id
     and pa.order_id = v_order.id
     and pa.user_id = v_order.user_id
     and pa.provider = 'paystack'
     and pa.status = 'succeeded'
     and pa.provider_transaction_id is not null
     and pa.verified_at is not null
     and pa.succeeded_at is not null
     and pa.amount_minor = v_snapshot_total_minor
     and pa.currency = v_order.currency
     and pa.currency_exponent = v_exponent
     and pa.checkout_snapshot_version = v_order.checkout_snapshot_version
     and pa.checkout_snapshot_hash = v_order.checkout_snapshot_hash;

  if not found then
    raise exception 'Provider refund confirmation is not linked to the succeeded Paystack charge for this order.';
  end if;

  return new;
end
$function$;
;
create or replace function private.guard_provider_refund_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op='INSERT' then
    new.submitted_at := null; new.confirmed_at := null;
    if new.status in ('submitting','pending_provider','succeeded','reconciliation_required') then
      new.submitted_at := clock_timestamp();
    end if;
    if new.status='succeeded' then new.confirmed_at := clock_timestamp(); end if;
    return new;
  end if;
  if row(new.refund_id,new.payment_attempt_id,new.provider,new.idempotency_key,new.amount_minor,new.currency,new.currency_exponent)
     is distinct from row(old.refund_id,old.payment_attempt_id,old.provider,old.idempotency_key,old.amount_minor,old.currency,old.currency_exponent) then
    raise exception 'Provider refund identity and amount fields are immutable.';
  end if;
  if old.submitted_at is not null and new.submitted_at is distinct from old.submitted_at then
    raise exception 'Provider refund submitted_at is immutable once server-authored.';
  end if;
  if old.confirmed_at is not null and new.confirmed_at is distinct from old.confirmed_at then
    raise exception 'Provider refund confirmed_at is immutable once server-authored.';
  end if;
  if old.submitted_at is null and new.submitted_at is not null then
    if new.status not in ('submitting','pending_provider','succeeded','reconciliation_required') then
      raise exception 'Provider refund submitted_at requires a submission lifecycle state.';
    end if;
    new.submitted_at := clock_timestamp();
  end if;
  if old.confirmed_at is null and new.confirmed_at is not null then
    if new.status <> 'succeeded' then raise exception 'Provider refund confirmed_at requires succeeded status.'; end if;
    new.confirmed_at := clock_timestamp();
  end if;
  if old.confirmed_at is null and new.status='succeeded' then new.confirmed_at := clock_timestamp(); end if;
  return new;
end $$;
drop trigger if exists provider_refunds_immutable_fields on private.provider_refunds;
create trigger provider_refunds_immutable_fields before insert or update on private.provider_refunds
for each row execute function private.guard_provider_refund_immutable();
revoke all on function private.guard_provider_refund_immutable() from public,anon,authenticated,service_role;
commit;;
create or replace function private.guard_refund_provider_confirmation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.orders%rowtype;
  v_attempt private.payment_attempts%rowtype;
  v_provider_refund private.provider_refunds%rowtype;
  v_exponent smallint;
  v_scale numeric;
  v_snapshot_total_minor bigint;
  v_expected_hash text;
  v_provider_refund_count integer;
begin
  if new.status <> 'processed' then
    return new;
  end if;

  -- Bind the approved refund to a valid, immutable order snapshot. Legacy orders
  -- without a verifiable snapshot cannot be represented as provider-processed.
  select o.*
    into v_order
    from public.orders as o
   where o.id = new.order_id
   for key share;

  if not found
     or v_order.checkout_snapshot is null
     or jsonb_typeof(v_order.checkout_snapshot) <> 'object'
     or v_order.checkout_snapshot_version is distinct from 1
     or v_order.checkout_snapshot_hash is null
     or v_order.currency is null
     or v_order.currency !~ '^[A-Z]{3}$'
     or v_order.checkout_snapshot->>'order_id' is distinct from v_order.id
     or v_order.checkout_snapshot->>'user_id' is distinct from v_order.user_id::text
     or v_order.checkout_snapshot->>'currency' is distinct from v_order.currency then
    raise exception 'Refund provider confirmation is not bound to a valid immutable order snapshot.';
  end if;

  v_exponent := nullif(v_order.checkout_snapshot->>'currency_exponent', '')::smallint;
  if v_exponent is null or v_exponent < 0 or v_exponent > 4 then
    raise exception 'Refund provider confirmation has no supported currency exponent.';
  end if;

  v_scale := power(10::numeric, v_exponent);
  v_snapshot_total_minor := nullif(v_order.checkout_snapshot #>> '{amounts,total_minor}', '')::bigint;
  v_expected_hash := encode(
    extensions.digest(convert_to(v_order.checkout_snapshot::text, 'UTF8'), 'sha256'),
    'hex'
  );

  if v_snapshot_total_minor is null
     or v_snapshot_total_minor <= 0
     or v_order.checkout_snapshot_hash is distinct from v_expected_hash
     or v_order.total * v_scale is distinct from v_snapshot_total_minor::numeric then
    raise exception 'Refund provider confirmation order snapshot amount or hash is invalid.';
  end if;

  if new.amount * v_scale <> trunc(new.amount * v_scale) then
    raise exception 'Approved refund amount cannot be represented in the order currency minor units.';
  end if;

  -- One approved refund maps to exactly one provider refund record here. Partial
  -- provider executions are intentionally rejected until an explicit aggregate
  -- reconciliation policy exists; no sum-of-partials shortcut is permitted.
  select count(*)
    into v_provider_refund_count
    from private.provider_refunds as pr
   where pr.refund_id = new.id;

  if v_provider_refund_count <> 1 then
    raise exception 'Refund requires exactly one provider confirmation record.';
  end if;

  select pr.*
    into v_provider_refund
    from private.provider_refunds as pr
   where pr.refund_id = new.id;

  if v_provider_refund.provider <> 'paystack'
     or v_provider_refund.status <> 'succeeded'
     or v_provider_refund.confirmed_at is null
     or v_provider_refund.submitted_at is null
     or v_provider_refund.confirmed_at < v_provider_refund.submitted_at
     or nullif(trim(v_provider_refund.provider_refund_reference), '') is null
     or nullif(trim(v_provider_refund.idempotency_key), '') is null
     or v_provider_refund.amount_minor::numeric is distinct from new.amount * v_scale
     or v_provider_refund.currency is distinct from v_order.currency
     or v_provider_refund.currency_exponent is distinct from v_exponent
     or v_provider_refund.payment_attempt_id is null then
    raise exception 'Provider refund confirmation does not exactly match the approved refund.';
  end if;

  -- The provider refund must be attached to the successful Paystack charge for
  -- this same order/customer and the exact immutable checkout amount/currency.
  select pa.*
    into v_attempt
    from private.payment_attempts as pa
   where pa.id = v_provider_refund.payment_attempt_id
     and pa.order_id = v_order.id
     and pa.user_id = v_order.user_id
     and pa.provider = 'paystack'
     and pa.status = 'succeeded'
     and pa.provider_transaction_id is not null
     and pa.verified_at is not null
     and pa.succeeded_at is not null
     and pa.amount_minor = v_snapshot_total_minor
     and pa.currency = v_order.currency
     and pa.currency_exponent = v_exponent
     and pa.checkout_snapshot_version = v_order.checkout_snapshot_version
     and pa.checkout_snapshot_hash = v_order.checkout_snapshot_hash;

  if not found then
    raise exception 'Provider refund confirmation is not linked to the succeeded Paystack charge for this order.';
  end if;

  return new;
end
$function$;
;
create or replace function private.guard_provider_refund_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op='INSERT' then
    new.submitted_at := null; new.confirmed_at := null;
    if new.status in ('submitting','pending_provider','succeeded','reconciliation_required') then
      new.submitted_at := clock_timestamp();
    end if;
    if new.status='succeeded' then new.confirmed_at := clock_timestamp(); end if;
    return new;
  end if;
  if row(new.refund_id,new.payment_attempt_id,new.provider,new.idempotency_key,new.amount_minor,new.currency,new.currency_exponent)
     is distinct from row(old.refund_id,old.payment_attempt_id,old.provider,old.idempotency_key,old.amount_minor,old.currency,old.currency_exponent) then
    raise exception 'Provider refund identity and amount fields are immutable.';
  end if;
  if old.submitted_at is not null and new.submitted_at is distinct from old.submitted_at then
    raise exception 'Provider refund submitted_at is immutable once server-authored.';
  end if;
  if old.confirmed_at is not null and new.confirmed_at is distinct from old.confirmed_at then
    raise exception 'Provider refund confirmed_at is immutable once server-authored.';
  end if;
  if old.submitted_at is null and new.submitted_at is not null then
    if new.status not in ('submitting','pending_provider','succeeded','reconciliation_required') then
      raise exception 'Provider refund submitted_at requires a submission lifecycle state.';
    end if;
    new.submitted_at := clock_timestamp();
  end if;
  if old.confirmed_at is null and new.confirmed_at is not null then
    if new.status <> 'succeeded' then raise exception 'Provider refund confirmed_at requires succeeded status.'; end if;
    new.confirmed_at := clock_timestamp();
  end if;
  if old.confirmed_at is null and new.status='succeeded' then new.confirmed_at := clock_timestamp(); end if;
  return new;
end $$;
drop trigger if exists provider_refunds_immutable_fields on private.provider_refunds;
create trigger provider_refunds_immutable_fields before insert or update on private.provider_refunds
for each row execute function private.guard_provider_refund_immutable();
revoke all on function private.guard_provider_refund_immutable() from public,anon,authenticated,service_role;
commit;;
create or replace function private.guard_provider_refund_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_submission_boundary text;
  v_confirmation_boundary text;
begin
  if tg_op = 'INSERT' then
    -- Caller timestamps are never evidence. The submission boundary and
    -- confirmation transition below are the only ways to author these fields.
    new.submitted_at := null;
    new.confirmed_at := null;
    return new;
  end if;

  if row(
    new.refund_id,new.payment_attempt_id,new.provider,new.idempotency_key,
    new.amount_minor,new.currency,new.currency_exponent
  ) is distinct from row(
    old.refund_id,old.payment_attempt_id,old.provider,old.idempotency_key,
    old.amount_minor,old.currency,old.currency_exponent
  ) then
    raise exception 'Provider refund identity and amount fields are immutable.';
  end if;

  v_submission_boundary := current_setting('everneed.provider_refund_submission_start_id', true);
  if old.submitted_at is null and new.status = 'pending_provider' then
    if current_user <> 'postgres'
       or v_submission_boundary is distinct from old.id::text
       or old.status <> 'submitting' then
      raise exception 'Provider refund submitted_at may only be authored by the pre-network submission boundary.';
    end if;
    new.submitted_at := clock_timestamp();
  elsif new.submitted_at is distinct from old.submitted_at then
    raise exception 'Provider refund submitted_at is server-authored and immutable.';
  end if;

  if new.status = 'pending_provider' and new.submitted_at is null then
    raise exception 'Provider refund cannot enter pending_provider without a server-authored submitted_at.';
  end if;

  v_confirmation_boundary := current_setting('everneed.provider_refund_confirmation_id', true);
  if old.status <> 'succeeded' and new.status = 'succeeded' then
    if current_user <> 'postgres'
       or v_confirmation_boundary is distinct from old.id::text
       or old.submitted_at is null then
      raise exception 'Provider refund confirmed_at may only be authored by a trusted confirmation boundary.';
    end if;
    -- Even if a privileged fixture has a pre-existing timestamp, a transition
    -- to succeeded gets a fresh database-authored confirmation time.
    new.confirmed_at := clock_timestamp();
  elsif new.confirmed_at is distinct from old.confirmed_at then
    raise exception 'Provider refund confirmed_at is server-authored and immutable.';
  end if;

  if new.status = 'succeeded'
     and (new.confirmed_at is null or new.submitted_at is null
          or new.confirmed_at < new.submitted_at) then
    raise exception 'Provider refund confirmation chronology is invalid.';
  end if;

  return new;
end
$$;
drop trigger if exists provider_refunds_immutable_fields on private.provider_refunds;
create trigger provider_refunds_immutable_fields
before insert or update on private.provider_refunds
for each row execute function private.guard_provider_refund_immutable();
create or replace function private.start_provider_refund_submission(p_refund_id text)
returns table (
  provider_refund_id uuid,
  refund_id text,
  idempotency_key text,
  amount_minor bigint,
  currency text,
  currency_exponent smallint,
  status text,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_refund public.refunds%rowtype;
  v_claim record;
  v_provider_refund private.provider_refunds%rowtype;
begin
  if p_refund_id is null or btrim(p_refund_id) = '' then
    raise exception 'A refund ID is required.';
  end if;

  select r.* into v_refund
    from public.refunds r
   where r.id = p_refund_id
   for update;
  if not found or v_refund.status <> 'approved' then
    raise exception 'Only a currently approved refund can cross the provider submission boundary.';
  end if;

  -- Re-run the complete claim eligibility and verified-charge derivation while
  -- holding the refund lock. This does not perform network I/O.
  select * into v_claim
    from private.claim_provider_refund_submission(p_refund_id);

  select pr.* into v_provider_refund
    from private.provider_refunds pr
   where pr.refund_id = p_refund_id
   for update;
  if not found
     or v_provider_refund.id is distinct from v_claim.provider_refund_id
     or v_provider_refund.status <> 'submitting'
     or v_provider_refund.submitted_at is not null then
    raise exception 'Refund submission already crossed its pre-network boundary; reconcile and do not resubmit.';
  end if;

  perform set_config('everneed.provider_refund_submission_start_id',v_provider_refund.id::text,true);
  update private.provider_refunds pr
     set status = 'pending_provider',
         submitted_at = clock_timestamp(),
         updated_at = clock_timestamp()
   where pr.id = v_provider_refund.id
   returning pr.* into v_provider_refund;

  return query select v_provider_refund.id,v_provider_refund.refund_id,
    v_provider_refund.idempotency_key,v_provider_refund.amount_minor,
    v_provider_refund.currency,v_provider_refund.currency_exponent,
    v_provider_refund.status,v_provider_refund.submitted_at;
end
$function$;

revoke all on function private.start_provider_refund_submission(text)
  from public,anon,authenticated,service_role;
grant execute on function private.start_provider_refund_submission(text)
  to service_role;

comment on function private.start_provider_refund_submission(text) is
  'Service-only one-shot pre-network boundary. Revalidates the approved refund and verified charge, atomically transitions submitting to pending_provider, and database-stamps submitted_at. The worker must call this immediately before POST /refund; retries after this boundary require reconciliation, never a second submission.';

revoke all on function private.guard_provider_refund_immutable() from public,anon,authenticated,service_role;
commit;
