-- FIN-03: provider completion must match the exact approved refund and its paid order.
-- Source-only forward migration. No provider call or external database mutation occurs here.
begin;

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

revoke all on function private.guard_refund_provider_confirmation() from public, anon, authenticated, service_role;

drop trigger if exists refunds_require_provider_confirmation on public.refunds;
create trigger refunds_require_provider_confirmation
before insert or update of status on public.refunds
for each row
execute function private.guard_refund_provider_confirmation();

-- Preserve the existing admin authorization, throttle, locks and amount ceiling.
-- This RPC records an approval only; provider execution and accounting are separate.
create or replace function public.refund(
  p_order text,
  p_seller_order text,
  p_amount numeric,
  p_reason text
) returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  order_row record;
  seller_order_row record;
  already_reserved numeric;
  refund_id text;
  seller_order_count integer;
begin
  perform private.need_admin();
  perform private.throttle('refund', 30, 60);

  select *
    into order_row
    from public.orders
   where id = p_order
   for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if order_row.payment_status not in ('paid', 'partially_refunded') then
    raise exception 'This order has no payment to refund.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter a refund amount.';
  end if;

  if p_seller_order is null then
    select count(*)
      into seller_order_count
      from public.seller_orders
     where order_id = p_order
       and status not in ('cancelled', 'rejected');

    if seller_order_count <> 1 then
      raise exception 'Choose which seller order to refund.';
    end if;

    select id
      into p_seller_order
      from public.seller_orders
     where order_id = p_order
       and status not in ('cancelled', 'rejected');
  end if;

  select *
    into seller_order_row
    from public.seller_orders
   where id = p_seller_order
     and order_id = p_order
   for update;

  if not found then
    raise exception 'Seller order not found on this order.';
  end if;

  select coalesce(sum(amount), 0)
    into already_reserved
    from public.refunds
   where order_id = p_order
     and status in ('approved', 'processed');

  if already_reserved + p_amount > order_row.total then
    raise exception 'That is more than the customer paid.';
  end if;

  insert into public.refunds(
    order_id,
    seller_order_id,
    opened_by,
    reason,
    amount,
    status,
    resolution
  )
  values (
    p_order,
    p_seller_order,
    auth.uid(),
    left(p_reason, 500),
    p_amount,
    'approved',
    'Approved; awaiting provider confirmation'
  )
  returning id into refund_id;

  perform private.notify(
    order_row.user_id,
    'refund_approved',
    'Refund approved',
    'Your refund request is approved and awaiting payment-provider confirmation.',
    jsonb_build_object('order_id', p_order, 'amount', p_amount, 'refund_id', refund_id)
  );

  perform private.notify_admins(
    'refund_due',
    'Approved refund awaiting provider processing',
    null,
    jsonb_build_object(
      'order_id', p_order,
      'seller_order_id', p_seller_order,
      'amount', p_amount,
      'refund_id', refund_id
    )
  );

  perform private.audit(
    auth.uid(),
    'refund_approved',
    'order',
    p_order,
    null,
    jsonb_build_object(
      'amount', p_amount,
      'reason', p_reason,
      'seller_order_id', p_seller_order,
      'refund_id', refund_id,
      'provider_confirmation_required', true
    )
  );

  return refund_id;
end
$function$;

commit;
