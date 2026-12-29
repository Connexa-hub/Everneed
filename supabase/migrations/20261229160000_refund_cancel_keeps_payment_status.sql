-- FIN-03: cancellation is not proof of a provider refund.
-- Keep the captured parent payment status unchanged until a provider-confirmed
-- refund finalizer updates it. Cancellation may reverse the cancelled seller's
-- unearned ledger accrual, but must not claim customer funds were returned.
begin;

create or replace function private.sync_order(p_order text)
returns void
language plpgsql
set search_path = ''
as $function$
declare
  o record;
  a record;
  i integer;
begin
  for i in 1..4 loop
    select *
      into o
      from public.orders
     where id = p_order
     for update;
    if not found then
      return;
    end if;

    select
      count(*) filter (where status not in ('cancelled', 'rejected')) as n_active,
      coalesce(bool_and(status in ('accepted', 'preparing', 'ready', 'handover_pending', 'at_hub', 'consolidated', 'out_for_delivery', 'delivered'))
        filter (where status not in ('cancelled', 'rejected')), false) as all_accepted,
      coalesce(bool_or(status in ('preparing', 'ready', 'handover_pending', 'at_hub', 'consolidated')), false) as any_prep,
      coalesce(bool_and(status in ('ready', 'out_for_delivery', 'delivered'))
        filter (where status not in ('cancelled', 'rejected')), false) as all_ready,
      coalesce(bool_and(status in ('consolidated', 'out_for_delivery', 'delivered'))
        filter (where status not in ('cancelled', 'rejected')), false) as all_consolidated
      into a
      from public.seller_orders
     where order_id = p_order;

    if a.n_active = 0 and o.status not in ('cancelled', 'delivered') then
      perform set_config('app.order_bypass', '1', true);
      -- Cancellation closes fulfilment only. A captured payment remains paid
      -- until a matching provider-confirmed refund is finalized.
      update public.orders
         set status = 'cancelled'
       where id = p_order;
      return;
    elsif o.status = 'paid' and a.all_accepted then
      update public.orders set status = 'confirmed' where id = p_order;
    elsif o.status = 'confirmed' and a.any_prep then
      update public.orders set status = 'preparing' where id = p_order;
    elsif o.status = 'preparing'
       and ((o.route = 'direct' and a.all_ready) or (o.route = 'hub' and a.all_consolidated)) then
      update public.orders set status = 'ready_for_delivery' where id = p_order;
    else
      return;
    end if;
  end loop;
end;
$function$;

create or replace function private.cancel_so(
  p_so text,
  p_reason text,
  p_actor uuid,
  p_to text
)
returns void
language plpgsql
set search_path = ''
as $function$
declare
  so record;
  o record;
  it record;
  paid_share numeric;
  all_lines numeric;
  mine numeric;
  owner uuid;
  v_refund_id text;
begin
  select *
    into so
    from public.seller_orders
   where id = p_so
   for update;
  if not found or so.status in ('delivered', 'cancelled', 'rejected') then
    return;
  end if;

  select * into o from public.orders where id = so.order_id;
  perform set_config('app.order_bypass', '1', true);
  update public.seller_orders
     set status = p_to, rejected_reason = p_reason
   where id = p_so;

  for it in
    select id, product_id, size, qty, variant_id, inventory_reserved
      from public.order_items
     where seller_order_id = p_so
     order by id
  loop
    if it.variant_id is not null then
      if it.inventory_reserved then
        perform private.restore_variant_order_item(it.id);
      end if;
    else
      perform private.stock_add(it.product_id, it.size, it.qty);
    end if;
  end loop;

  if o.payment_status in ('paid', 'partially_refunded') and so.released then
    select coalesce(sum(line_total), 0)
      into mine
      from public.order_items
     where seller_order_id = p_so;
    select coalesce(sum(line_total), 0)
      into all_lines
      from public.order_items
     where order_id = o.id;

    paid_share := case
      when all_lines > 0 then round(mine / all_lines * (o.total - o.delivery_fee), 2)
      else 0
    end;

    if paid_share > 0 then
      insert into public.refunds(
        order_id, seller_order_id, opened_by, reason, amount, status, resolution
      ) values (
        o.id, p_so, p_actor, p_reason, paid_share, 'approved',
        'Automatic refund request; awaiting provider confirmation'
      )
      returning id into v_refund_id;
    end if;

    -- Remove the cancelled seller's unearned accrual from availability. This is
    -- not a customer refund and does not change the captured parent payment.
    update public.ledger_entries
       set status = 'reversed'
     where seller_order_id = p_so
       and kind in ('sale', 'commission')
       and status in ('pending', 'available');

    if v_refund_id is not null then
      perform private.notify(
        o.user_id,
        'refund_approved',
        'Refund request approved',
        'The seller cancelled this part of your order. Your refund request is awaiting payment-provider confirmation; it is not yet marked refunded.',
        jsonb_build_object('order_id', o.id, 'refund_id', v_refund_id, 'amount', paid_share)
      );
      perform private.notify_admins(
        'refund_due',
        'Approved refund awaiting provider processing',
        null,
        jsonb_build_object(
          'order_id', o.id,
          'seller_order_id', p_so,
          'amount', paid_share,
          'refund_id', v_refund_id
        )
      );
    else
      perform private.notify(
        o.user_id,
        'order_cancelled',
        'Part of your order was cancelled',
        p_reason,
        jsonb_build_object('order_id', o.id)
      );
    end if;
  else
    perform private.notify(
      o.user_id,
      'order_cancelled',
      'Part of your order was cancelled',
      p_reason,
      jsonb_build_object('order_id', o.id)
    );
  end if;

  select st.owner_id
    into owner
    from public.stores st
   where st.id = so.store_id;
  perform private.audit(
    p_actor,
    'seller_order_' || p_to,
    'seller_order',
    p_so,
    jsonb_build_object('status', so.status),
    jsonb_build_object('reason', p_reason, 'refund_id', v_refund_id)
  );
  perform private.sync_order(o.id);
end;
$function$;

commit;
