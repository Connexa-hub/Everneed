-- FIN-03: atomically claim one provider submission for an approved refund.
-- This creates a durable, replay-safe submission intent only; it does not call Paystack.
begin;

-- The confirmation gate already requires exactly one provider row per refund.
-- Enforce that invariant at write time, not only when public.refunds is processed.
create unique index if not exists provider_refunds_one_per_refund_uq
  on private.provider_refunds(refund_id);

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
begin
  if p_refund_id is null or btrim(p_refund_id) = '' then
    raise exception 'A refund ID is required.';
  end if;

  -- Lock order before refund, matching public.refund()'s order-first lock order.
  select r.order_id
    into v_order_id
    from public.refunds as r
   where r.id = p_refund_id;
  if not found then
    raise exception 'Refund not found.';
  end if;

  select o.*
    into v_order
    from public.orders as o
   where o.id = v_order_id
   for update;
  if not found then
    raise exception 'Refund order not found.';
  end if;

  select r.*
    into v_refund
    from public.refunds as r
   where r.id = p_refund_id
     and r.order_id = v_order_id
   for update;
  if not found then
    raise exception 'Refund changed while acquiring its submission lock.';
  end if;

  -- The key is server-derived and stable across retries. A caller cannot create
  -- a second provider idempotency key to bypass an uncertain first submission.
  v_idempotency_key := 'everneed-refund-v1:' || v_refund.id;

  select pr.*
    into v_existing
    from private.provider_refunds as pr
   where pr.refund_id = v_refund.id
   for update;

  if found then
    if v_existing.provider <> 'paystack'
       or v_existing.idempotency_key <> v_idempotency_key then
      raise exception 'Existing provider refund claim has an unexpected identity.';
    end if;

    -- A replay returns the existing lifecycle row unchanged. In particular,
    -- submitting/reconciliation_required rows must be reconciled, not resubmitted.
    return query
      select v_existing.id, v_existing.refund_id, v_existing.payment_attempt_id,
             v_existing.idempotency_key, v_existing.amount_minor, v_existing.currency,
             v_existing.currency_exponent, v_existing.status, true;
    return;
  end if;

  if v_refund.status <> 'approved' then
    raise exception 'Refund must be approved before provider submission.';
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

revoke all on function private.claim_provider_refund_submission(text)
  from public, anon, authenticated, service_role;
grant execute on function private.claim_provider_refund_submission(text)
  to service_role;

comment on function private.claim_provider_refund_submission(text) is
  'Service-only atomic idempotent claim for one approved refund. Returns an existing claim on replay; callers must reconcile uncertain states and must not blindly resubmit. Does not call Paystack.';

commit;
