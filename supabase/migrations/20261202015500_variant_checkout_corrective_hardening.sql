-- Variant checkout corrective follow-up.
-- Keep historical applied source 20261119141116 unchanged; this forward migration
-- aligns all currently supported currencies to their two-decimal quote exponent and
-- prevents deletion of a variant while an order still owns an outstanding reservation.
begin;

create or replace function public.create_order(p_user uuid, p_items jsonb, p_country text, p_pm text, p_cust jsonb, p_k numeric, p_cur text,
  p_discount_base numeric, p_offer jsonb, p_fee numeric, p_card_id text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  it jsonb; p record; n int; sizes_ok boolean; v public.product_variants%rowtype; active_variant_count integer;
  base_price numeric; variant_id_ uuid; variant_sku_ text; variant_options_ jsonb; variant_reserved_ boolean;
  oid text := gen_random_uuid()::text; status_ text; route_ text; reason_ text;
  stores_n int; only_store text; sub_base numeric := 0; disc numeric; total_ numeric; dg int := 2;
  lines jsonb := '[]'::jsonb; ord jsonb; so record; rate numeric; cat_rate jsonb; plan_disc numeric; zones jsonb; has_outside boolean := false;
  line_base numeric; item_id text; code text;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Your cart is empty or too large.'; end if;
  if coalesce(p_k, 0) <= 0 or p_fee < 0 or p_discount_base < 0 then raise exception 'Invalid pricing.'; end if;
  status_ := case p_pm when 'card' then 'awaiting_payment' when 'bank' then 'awaiting_transfer' when 'whatsapp' then 'sent' when 'card_later' then 'awaiting_delivery' end;
  if status_ is null then raise exception 'Choose a payment method.'; end if;

  -- validate and reserve stock atomically (one UPDATE per line; the row lock serialises racing buyers)
  create temp table if not exists _co(product_id text, store_id text, name text, size text, qty int, base numeric, col text, official boolean, variant_id uuid, variant_sku text, variant_options jsonb, inventory_reserved boolean) on commit drop;
  delete from _co;
  for it in select * from jsonb_array_elements(p_items) loop
    if (it->>'qty') !~ '^[0-9]+$' or (it->>'qty')::int not between 1 and 50 then raise exception 'Invalid quantity.'; end if;
    select pr.*, s.is_official into p from public.products pr join public.stores s on s.id = pr.store_id where pr.id = it->>'id';
    if not found or p.status <> 'published' or not private.store_live(p.store_id) then raise exception 'A product in your cart is no longer available.'; end if;
    if cardinality(p.cty) > 0 and not (p_country = any (p.cty)) then raise exception '% is not sold in your country.', p.name; end if;
    if (it->>'qty')::int < p.min_order_qty or (p.max_order_qty is not null and (it->>'qty')::int > p.max_order_qty) then
      raise exception 'Quantity for % must be between % and %.', p.name, p.min_order_qty, coalesce(p.max_order_qty,50);
    end if;
    item_id := p.id; variant_id_ := null; variant_sku_ := null; variant_options_ := '{}'::jsonb; variant_reserved_ := false; base_price := p.price;
    select count(*) into active_variant_count from public.product_variants pv where pv.product_id=p.id and pv.active;
    if nullif(it->>'variant_id','') is not null then
      begin variant_id_ := (it->>'variant_id')::uuid; exception when invalid_text_representation then raise exception 'Invalid product variant selection.'; end;
      select * into v from public.product_variants pv where pv.id=variant_id_ and pv.product_id=p.id and pv.store_id=p.store_id and pv.active for update;
      if not found then raise exception 'The selected product option is no longer available.'; end if;
      base_price := case when v.sale_price is not null and (v.sale_starts_at is null or v.sale_starts_at<=now()) and (v.sale_ends_at is null or v.sale_ends_at>now()) then v.sale_price else v.price end;
      variant_sku_ := v.sku; variant_options_ := v.option_values;
      if v.track_stock and v.stock is not null then
        perform set_config('everneed.inventory_reason','checkout_reservation',true);
        perform set_config('everneed.inventory_reference',oid,true);
        update public.product_variants pv set stock=pv.stock-(it->>'qty')::int
          where pv.id=variant_id_ and (pv.stock >= (it->>'qty')::int or pv.allow_backorder);
        get diagnostics n=row_count;
        if n=0 then raise exception 'Not enough stock for % (%).',p.name,coalesce(v.sku,'selected option'); end if;
        variant_reserved_ := true;
      end if;
    elsif active_variant_count>0 then
      raise exception 'Choose an option for % before checkout.',p.name;
    elsif p.track_stock and nullif(it->>'size','') is not null and p.stocks ? (it->>'size') then
      update public.products set stocks=jsonb_set(stocks,array[it->>'size'],to_jsonb((stocks->>(it->>'size'))::int-(it->>'qty')::int))
        where id=p.id and (stocks->>(it->>'size'))::int >= (it->>'qty')::int;
      get diagnostics n=row_count; if n=0 then raise exception 'Not enough % (%) left.',p.name,it->>'size'; end if;
    elsif p.stock is not null and p.track_stock then
      update public.products set stock=stock-(it->>'qty')::int where id=p.id and stock >= (it->>'qty')::int;
      get diagnostics n=row_count; if n=0 then raise exception 'Not enough % left.',p.name; end if;
    end if;
    insert into _co(product_id,store_id,name,size,qty,base,col,official,variant_id,variant_sku,variant_options,inventory_reserved)
      values(p.id,p.store_id,p.name,nullif(it->>'size',''),(it->>'qty')::int,base_price*(it->>'qty')::int,p.col,p.is_official,variant_id_,variant_sku_,variant_options_,variant_reserved_);
    sub_base := sub_base + base_price*(it->>'qty')::int;
  end loop;

  if p_pm in ('whatsapp', 'card_later') and exists (select 1 from _co where not official) then
    raise exception 'That payment method is not available for orders with seller products. Pay by card or bank transfer.';
  end if;

  -- route (A3): direct only for one eligible seller, otherwise hub
  select count(distinct store_id), min(store_id) into stores_n, only_store from _co;
  if stores_n > 1 then route_ := 'hub'; reason_ := 'Items from several sellers are checked and delivered together by EverNeed.';
  elsif not private.polb('direct_enabled', true) then route_ := 'hub'; reason_ := 'Direct delivery is switched off.';
  else
    select sp.delivery_zones into zones from public.store_private sp where sp.store_id = only_store and sp.direct_delivery_enabled;
    if zones is not null and exists (select 1 from jsonb_array_elements_text(zones) z
         where lower(z) in (lower(coalesce(p_cust->>'state', '')), lower(coalesce(p_cust->>'city', '')))) then
      route_ := 'direct'; reason_ := 'The seller delivers to your area.';
    else route_ := 'hub'; reason_ := 'The seller does not deliver directly to your area.'; end if;
  end if;

  disc := least(p_discount_base, sub_base);
  total_ := round((sub_base - disc) * p_k + p_fee, 2);
  if p_offer is not null and p_offer->>'id' is not null then
    if not public.redeem_offer(p_offer->>'id') then raise exception 'That discount code has just been used up.'; end if;
  end if;

  select jsonb_agg(jsonb_build_object('id',product_id,'name',name,'size',coalesce(size,''),'price',round(base/qty*p_k,dg),'qty',qty,
           'variant_id',variant_id,'variant_sku',coalesce(variant_sku,''),'variant_options',variant_options)) into lines from _co;
  insert into public.orders(id, user_id, items, total, country, pm, cust, status, payment_status, at, currency, card_id, coupon, discount, offer, route, route_reason, delivery_fee)
  values (oid, p_user, lines, total_, p_country, p_pm, p_cust, status_, status_, (extract(epoch from now()) * 1000)::bigint, p_cur, p_card_id,
          nullif(p_offer->>'code', ''), round(disc * p_k, 2),
          case when p_offer is null then null else jsonb_build_object('name', p_offer->>'name', 'kind', p_offer->>'kind', 'value', p_offer->'value') end,
          route_, reason_, p_fee);
  code := lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint) % 10000)::text, 4, '0');
  insert into public.order_secrets(order_id, delivery_code) values (oid, code);

  for so in select store_id, sum(base) base from _co group by store_id loop
    insert into public.seller_orders(order_id, store_id, subtotal, accept_by) values (oid, so.store_id, so.base, now() + make_interval(hours => private.pol('accept_hours', 24)::int));
  end loop;
  for it in select to_jsonb(c) from _co c loop
    select s.id into so from public.seller_orders s where s.order_id = oid and s.store_id = it->>'store_id';
    select sp.commission_override into rate from public.store_private sp where sp.store_id = it->>'store_id';
    if (select is_official from public.stores where id = it->>'store_id') then rate := 0;
    else
      select data->'category_commission' into cat_rate from public.settings where id = 'policy';
      rate := coalesce(rate, nullif(cat_rate->>(it->>'col'), '')::numeric, private.pol('commission_pct', 10));
      select coalesce(max(pl.commission_discount), 0) into plan_disc from public.store_subscriptions ss join public.store_plans pl on pl.id = ss.plan_id where ss.store_id = it->>'store_id';
      rate := greatest(rate - plan_disc, 0);
    end if;
    line_base := (it->>'base')::numeric;
    with ins as (
      insert into public.order_items(order_id,seller_order_id,product_id,store_id,name,size,unit_price,qty,line_total,variant_id,variant_sku,variant_options,inventory_reserved)
      values(oid,(select id from public.seller_orders where order_id=oid and store_id=it->>'store_id'),it->>'product_id',it->>'store_id',it->>'name',nullif(it->>'size',''),
              round(line_base/(it->>'qty')::int*p_k,dg),(it->>'qty')::int,round(line_base*p_k,2),nullif(it->>'variant_id','')::uuid,nullif(it->>'variant_sku',''),coalesce(it->'variant_options','{}'::jsonb),coalesce((it->>'inventory_reserved')::boolean,false))
      returning id)
    insert into public.order_item_fees(order_item_id, commission_rate, commission_amount) select id, rate, round(line_base * rate / 100, 2) from ins;
  end loop;
  update public.seller_orders s set commission = f.c, earning = s.subtotal - f.c
    from (select i.seller_order_id, sum(fe.commission_amount) c from public.order_items i join public.order_item_fees fe on fe.order_item_id = i.id where i.order_id = oid group by 1) f
   where s.id = f.seller_order_id;

  select to_jsonb(o) into ord from public.orders o where o.id = oid;
  return ord;
end $$;

-- Restore variant reservations through the existing idempotent helper when a seller order is cancelled.
-- Keep legacy product stock restoration for order items that have no variant identity.
create or replace function private.cancel_so(p_so text, p_reason text, p_actor uuid, p_to text)
returns void
language plpgsql
set search_path to ''
as $function$
declare
  so record;
  o record;
  it record;
  paid_share numeric;
  all_lines numeric;
  mine numeric;
  owner uuid;
begin
  select * into so from public.seller_orders where id = p_so for update;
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
    select coalesce(sum(line_total), 0) into mine
      from public.order_items where seller_order_id = p_so;
    select coalesce(sum(line_total), 0) into all_lines
      from public.order_items where order_id = o.id;
    paid_share := case
      when all_lines > 0 then round(mine / all_lines * (o.total - o.delivery_fee), 2)
      else 0
    end;
    if paid_share > 0 then
      insert into public.refunds(order_id, seller_order_id, opened_by, reason, amount, status, resolution)
      values (o.id, p_so, p_actor, p_reason, paid_share, 'approved', 'Automatic refund: seller order ' || p_to);
    end if;
    update public.ledger_entries
       set status = 'reversed'
     where seller_order_id = p_so
       and kind in ('sale', 'commission')
       and status in ('pending', 'available');
    update public.orders
       set payment_status = case
         when (select count(*) from public.seller_orders x
                where x.order_id = o.id and x.status not in ('cancelled', 'rejected')) = 0
         then 'refunded' else 'partially_refunded' end
     where id = o.id;
    perform private.notify(o.user_id, 'refund_approved', 'Part of your order was cancelled',
      'A refund is on its way for the cancelled items.', jsonb_build_object('order_id', o.id));
    perform private.notify_admins('refund_due', 'Refund to process', null,
      jsonb_build_object('order_id', o.id, 'seller_order_id', p_so, 'amount', paid_share));
  else
    perform private.notify(o.user_id, 'order_cancelled', 'Part of your order was cancelled',
      p_reason, jsonb_build_object('order_id', o.id));
  end if;

  select st.owner_id into owner from public.stores st where st.id = so.store_id;
  perform private.audit(p_actor, 'seller_order_' || p_to, 'seller_order', p_so,
    jsonb_build_object('status', so.status), jsonb_build_object('reason', p_reason));
  perform private.sync_order(o.id);
end;
$function$;

create or replace function private.prevent_reserved_variant_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if exists (
    select 1
    from public.order_items oi
    where oi.variant_id = old.id
      and oi.inventory_reserved
      and not oi.inventory_restored
  ) then
    raise exception 'Cannot delete a product variant while reserved order items are outstanding.'
      using errcode = '23503';
  end if;
  return old;
end;
$function$;

revoke all on function private.prevent_reserved_variant_delete()
  from public, anon, authenticated, service_role;

drop trigger if exists product_variants_prevent_reserved_delete on public.product_variants;
create trigger product_variants_prevent_reserved_delete
before delete on public.product_variants
for each row execute function private.prevent_reserved_variant_delete();

comment on function private.prevent_reserved_variant_delete() is
  'Prevents hard deletion of a variant while an order item still has an outstanding stock reservation.';

commit;
