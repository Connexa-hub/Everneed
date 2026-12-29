-- FIN-03: do not represent an approved refund request as provider-processed.
-- This is a source-only forward migration. It does not submit refunds or contact Paystack.
begin;

create or replace function private.guard_refund_provider_confirmation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.status = 'processed'
     and not exists (
       select 1
       from private.provider_refunds as provider_refund
       where provider_refund.refund_id = new.id
         and provider_refund.provider = 'paystack'
         and provider_refund.status = 'succeeded'
         and provider_refund.confirmed_at is not null
     ) then
    raise exception 'A refund cannot be marked processed before verified provider confirmation.';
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

-- Preserve the existing admin authorization and amount ceiling, but record only
-- an approved request. Provider submission, confirmation, ledger posting and
-- payment-status transitions belong to the later provider lifecycle integration.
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
