-- PAY-01B: harden shared payment settlement core against manual non-bank settlement.
-- Preserve the trusted verified-provider path: payment-attempt settlement supplies
-- a non-empty verified reference; no-reference/blank-reference settlement is manual.
begin;
create or replace function private.confirm_payment_core(p_order text, p_reference text, p_actor uuid) returns text language plpgsql as $$
declare o record; so record; owner uuid;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found.'; end if;
  if o.payment_status = 'paid' then return 'already'; end if;
  if o.status = 'cancelled' then raise exception 'This order was cancelled.'; end if;
  -- Manual settlement (no verified provider reference) is bank-transfer-only and
  -- must follow the buyer-reported state. Trusted provider settlement supplies a
  -- non-empty reference and continues through the existing attempt-verification path.
  if nullif(trim(p_reference), '') is null then
    if o.pm is distinct from 'bank' then
      raise exception 'Manual confirmation is only allowed for bank transfer orders.';
    end if;
    if o.status is distinct from 'payment_reported'
       or o.payment_status is distinct from 'payment_reported' then
      raise exception 'Only a buyer-reported bank transfer can be confirmed.';
    end if;
  end if;
  perform set_config('app.order_bypass', '1', true);
  update public.orders set status = case when o.status in ('shipped', 'out_for_delivery', 'delivered') then o.status else 'paid' end,
         payment_status = 'paid', paid_at = (extract(epoch from now()) * 1000)::bigint, ref = coalesce(p_reference, ref) where id = p_order;
  for so in select s.*, st.owner_id, st.is_official from public.seller_orders s join public.stores st on st.id = s.store_id where s.order_id = p_order and s.status not in ('cancelled', 'rejected') loop
    update public.seller_orders set released = true, accept_by = now() + make_interval(hours => private.pol('accept_hours', 24)::int) where id = so.id;
    insert into public.ledger_entries(store_id, order_id, seller_order_id, kind, amount, note) values (so.store_id, p_order, so.id, 'sale', so.subtotal, 'Sale') on conflict do nothing;
    insert into public.ledger_entries(store_id, order_id, seller_order_id, kind, amount, note) values (so.store_id, p_order, so.id, 'commission', -so.commission, 'Commission') on conflict do nothing;
    if so.owner_id is not null then perform private.notify(so.owner_id, 'new_order', 'New order to accept', 'Accept it within ' || private.pol('accept_hours', 24)::int || ' hours.', jsonb_build_object('seller_order_id', so.id));
    else perform private.notify_admins('new_order', 'New EverNeed store order', null, jsonb_build_object('order_id', p_order)); end if;
  end loop;
  perform private.notify(o.user_id, 'payment_confirmed', 'Payment received', 'We have your payment and the sellers have been told.', jsonb_build_object('order_id', p_order));
  perform private.audit(p_actor, 'confirm_payment', 'order', p_order, jsonb_build_object('status', o.status), jsonb_build_object('reference', p_reference));
  perform private.sync_order(p_order);
  return 'paid';
end $$;
commit;
