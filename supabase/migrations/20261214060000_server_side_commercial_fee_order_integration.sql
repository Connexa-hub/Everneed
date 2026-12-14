-- 20261214060000: route-aware delivery and approved commission integration.
-- This migration is stacked on the variant + financial snapshot integration branch.
-- No staging/production application or live fee configuration is performed.

create table private.order_commercial_fee_quotes (
  order_id text primary key references public.orders(id) on delete restrict,
  quote jsonb not null check (jsonb_typeof(quote)='object'),
  quote_hash text not null check (quote_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
comment on table private.order_commercial_fee_quotes is
  'Immutable server-calculated delivery and commission quote. Card quote uses the v2 seller-consideration basis; other order types use persisted line totals.';
alter table private.order_commercial_fee_quotes enable row level security;
revoke all on private.order_commercial_fee_quotes from public,anon,authenticated,service_role;

create or replace function private.reject_commercial_quote_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'Persisted commercial fee quotes are immutable.' using errcode='55000';
end
$$;
revoke all on function private.reject_commercial_quote_mutation() from public,anon,authenticated,service_role;
create trigger order_commercial_fee_quote_immutable
before update or delete on private.order_commercial_fee_quotes
for each row execute function private.reject_commercial_quote_mutation();

create or replace function private.persist_commercial_fee_quote(p_order_id text,p_quote jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_hash text;
  v_existing_hash text;
  v_seller_count integer;
  v_order_seller_count integer;
begin
  if p_order_id is null or length(trim(p_order_id)) not between 1 and 128
     or p_quote is null or jsonb_typeof(p_quote)<>'object'
     or p_quote->>'schema_version' is distinct from '1'
     or jsonb_typeof(p_quote->'delivery')<>'object'
     or jsonb_typeof(p_quote->'sellers')<>'array'
     or jsonb_typeof(p_quote->'totals')<>'object' then
    raise exception 'Invalid commercial fee quote snapshot.';
  end if;

  select * into strict v_order from public.orders where id=p_order_id for update;
  if upper(v_order.country) is distinct from p_quote->>'country'
     or upper(v_order.currency) is distinct from p_quote->>'currency'
     or v_order.route is distinct from p_quote->>'route'
     or round(v_order.delivery_fee*100)::bigint is distinct from (p_quote->'delivery'->>'amount_minor')::bigint
     or round(v_order.delivery_fee*100)::bigint is distinct from (p_quote->'totals'->>'delivery_fee_minor')::bigint
     or coalesce(p_quote->'totals'->>'commission_minor','') !~ '^[0-9]+$'
     or (p_quote->>'currency_exponent')::smallint is distinct from private.commercial_expected_currency_exponent(upper(v_order.currency)) then
    raise exception 'Commercial fee quote does not match the persisted order route, currency or delivery amount.';
  end if;

  select count(*) into v_seller_count from jsonb_array_elements(p_quote->'sellers');
  select count(*) into v_order_seller_count from public.seller_orders where order_id=p_order_id;
  if v_seller_count<1 or v_seller_count>50 or v_seller_count<>v_order_seller_count
     or exists(
       select 1 from public.seller_orders so
       where so.order_id=p_order_id
         and not exists(select 1 from jsonb_array_elements(p_quote->'sellers') q where q->>'store_id'=so.store_id)
     )
     or exists(
       select 1 from jsonb_array_elements(p_quote->'sellers') q
       where not exists(select 1 from public.seller_orders so where so.order_id=p_order_id and so.store_id=q->>'store_id')
     ) then
    raise exception 'Commercial fee quote seller packages do not match the order.';
  end if;

  v_hash:=encode(extensions.digest(convert_to(p_quote::text,'UTF8'),'sha256'),'hex');
  select quote_hash into v_existing_hash from private.order_commercial_fee_quotes where order_id=p_order_id;
  if found then
    if v_existing_hash<>v_hash then raise exception 'A different commercial fee quote is already persisted.'; end if;
    return;
  end if;

  insert into private.order_commercial_fee_quotes(order_id,quote,quote_hash)
  values(p_order_id,p_quote,v_hash);
end
$$;
revoke all on function private.persist_commercial_fee_quote(text,jsonb) from public,anon,authenticated,service_role;

-- Card checkout persists its v2 snapshot after seller-funded discount allocation.
-- Capture the final per-item seller-consideration basis and require exact commission reconciliation.
create or replace function private.capture_v2_commercial_fee_quote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_sellers jsonb;
  v_quote jsonb;
  v_snapshot_commission bigint;
begin
  select * into strict v_order from public.orders where id=new.order_id;
  select jsonb_agg(jsonb_build_object(
    'store_id',x.store_id,
    'commission_basis_items',x.basis_items
  ) order by x.store_id)
  into v_sellers
  from (
    select store_id,jsonb_agg(seller_consideration_minor order by order_item_id) basis_items
    from jsonb_to_recordset(new.payload->'items') as x(
      order_item_id text,store_id text,seller_consideration_minor bigint
    )
    group by store_id
  ) x;

  v_quote:=private.build_commercial_fee_quote(
    upper(v_order.country),upper(v_order.currency),v_order.route,v_sellers,new.created_at
  );
  v_snapshot_commission:=(new.payload->'amounts'->>'commission_minor')::bigint;
  if (v_quote->'totals'->>'commission_minor')::bigint is distinct from v_snapshot_commission
     or (v_quote->'delivery'->>'amount_minor')::bigint is distinct from round(v_order.delivery_fee*100)::bigint then
    raise exception 'Commercial fee quote does not reconcile with the immutable financial snapshot.';
  end if;

  if exists(
    select 1
    from jsonb_to_recordset(new.payload->'items') as x(store_id text,commission_rate numeric)
    join jsonb_array_elements(v_quote->'sellers') s on s->>'store_id'=x.store_id
    where x.commission_rate is distinct from (s->>'commission_rate_pct')::numeric
  ) then
    raise exception 'Approved commission policy rate differs from the immutable financial snapshot.';
  end if;
  perform private.persist_commercial_fee_quote(new.order_id,v_quote);
  return new;
end
$$;
revoke all on function private.capture_v2_commercial_fee_quote() from public,anon,authenticated,service_role;
drop trigger if exists order_financial_snapshot_v2_capture_commercial_quote on private.order_financial_snapshots_v2;
create trigger order_financial_snapshot_v2_capture_commercial_quote
after insert on private.order_financial_snapshots_v2
for each row execute function private.capture_v2_commercial_fee_quote();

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
  v_delivery_policy jsonb; v_commission_policy jsonb; v_commercial_quote jsonb;
  v_commercial_sellers jsonb; v_quote_at timestamptz := now();
  v_delivery_minor bigint; v_currency_exponent smallint;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Your cart is empty or too large.'; end if;
  if coalesce(p_k,0)<=0 or coalesce(p_discount_base,0)<0
     or coalesce(p_fee,0)<>0 then
    raise exception 'Invalid pricing or caller-supplied delivery fee; delivery is calculated by the server.';
  end if;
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

  v_currency_exponent := private.commercial_expected_currency_exponent(upper(p_cur));
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',upper(p_country),upper(p_cur),route_,null,v_quote_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_currency_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;
  p_fee := v_delivery_minor::numeric / 100;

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
    if (select is_official from public.stores where id = it->>'store_id') then
      rate := 0;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',upper(p_country),upper(p_cur),'any',it->>'store_id',v_quote_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_currency_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      rate := (v_commission_policy->>'commission_rate_pct')::numeric;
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

  -- Non-card orders do not create a v2 financial snapshot, so persist their
  -- immutable commercial quote here from the exact persisted buyer-currency item lines.
  -- Card orders are quoted after v2 seller-funded discount allocation by the snapshot trigger.
  if p_pm <> 'card' then
    select jsonb_agg(jsonb_build_object(
      'store_id',x.store_id,
      'commission_basis_items',x.basis_items
    ) order by x.store_id)
    into v_commercial_sellers
    from (
      select i.store_id,
        jsonb_agg(round(i.line_total*100)::bigint order by i.id) as basis_items
      from public.order_items i
      where i.order_id=oid
      group by i.store_id
    ) x;
    v_commercial_quote := private.build_commercial_fee_quote(
      upper(p_country),upper(p_cur),route_,v_commercial_sellers,v_quote_at
    );
    if (v_commercial_quote->'delivery'->>'amount_minor')::bigint <> v_delivery_minor then
      raise exception 'Commercial quote delivery amount changed during order creation.';
    end if;
    perform private.persist_commercial_fee_quote(oid,v_commercial_quote);
  end if;

  select to_jsonb(o) into ord from public.orders o where o.id = oid;
  return ord;
end $$;

comment on function public.create_order(uuid,jsonb,text,text,jsonb,numeric,text,numeric,jsonb,numeric,text) is
  'Atomic order creator. Delivery fee is resolved from the selected route and approved server-side tariff; commission uses an approved seller-accepted schedule. Caller p_fee must be zero.';

commit;
