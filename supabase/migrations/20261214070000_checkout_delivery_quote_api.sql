-- 20261214070000: shopper-scoped delivery quotes, server route selection and one-time order binding.
-- Quote creation is read-only with respect to inventory, orders, payments and fee-policy data.
-- It writes only a short-lived quote token. No tariff rows are seeded by this migration.
begin;

create table private.checkout_delivery_quotes (
  id uuid primary key default gen_random_uuid(),
  shopper_id uuid not null,
  items_fingerprint text not null check (items_fingerprint ~ '^[0-9a-f]{64}$'),
  address_fingerprint text not null check (address_fingerprint ~ '^[0-9a-f]{64}$'),
  country text not null check (country ~ '^[A-Z]{2}$'),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  route text not null check (route in ('direct','hub')),
  delivery_policy_id uuid not null references private.commercial_fee_policies(id) on delete restrict,
  policy_version text not null,
  delivery_minor bigint not null check (delivery_minor >= 0),
  currency_exponent smallint not null check (currency_exponent between 0 and 4),
  quoted_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  consumed_order_id text,
  constraint checkout_delivery_quote_expiry check (expires_at > quoted_at),
  constraint checkout_delivery_quote_consumption_pair check (
    (consumed_at is null and consumed_order_id is null)
    or (consumed_at is not null and consumed_order_id is not null)
  ),
  constraint checkout_delivery_quote_order_unique unique (consumed_order_id)
);
comment on table private.checkout_delivery_quotes is
  'Short-lived, shopper-bound delivery quote tokens. The quote contains no commission or seller terms and is consumed once by atomic order creation.';

alter table private.checkout_delivery_quotes enable row level security;
revoke all on private.checkout_delivery_quotes from public, anon, authenticated, service_role;
create index checkout_delivery_quotes_shopper_expiry_idx
  on private.checkout_delivery_quotes(shopper_id,expires_at desc);

alter table public.orders add column if not exists delivery_quote_id uuid;
create unique index if not exists orders_delivery_quote_id_unique
  on public.orders(delivery_quote_id) where delivery_quote_id is not null;

create or replace function private.checkout_delivery_items_fingerprint(p_items jsonb)
returns text
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_id text;
  v_variant text;
  v_size text;
  v_qty integer;
  v_canonical jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception using message='delivery_quote_invalid_cart',errcode='P0001';
  end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_id:=nullif(trim(v_item->>'id'),'');
    v_variant:=nullif(trim(v_item->>'variant_id'),'');
    v_size:=coalesce(trim(v_item->>'size'),'');
    if v_id is null or coalesce(v_item->>'qty','') !~ '^[0-9]+$' then
      raise exception using message='delivery_quote_invalid_cart',errcode='P0001';
    end if;
    v_qty:=(v_item->>'qty')::integer;
    if v_qty not between 1 and 50 then
      raise exception using message='delivery_quote_invalid_cart',errcode='P0001';
    end if;
    if v_variant is not null then
      begin
        v_variant:=v_variant::uuid::text;
      exception when invalid_text_representation then
        raise exception using message='delivery_quote_invalid_cart',errcode='P0001';
      end;
    end if;
    v_canonical:=v_canonical||jsonb_build_array(jsonb_build_object(
      'id',v_id,'variant_id',v_variant,'size',v_size,'qty',v_qty
    ));
  end loop;

  select coalesce(jsonb_agg(value order by value->>'id',coalesce(value->>'variant_id',''),value->>'size',(value->>'qty')::integer),'[]'::jsonb)
    into v_canonical
  from jsonb_array_elements(v_canonical);
  return encode(extensions.digest(convert_to(v_canonical::text,'UTF8'),'sha256'),'hex');
end
$$;
revoke all on function private.checkout_delivery_items_fingerprint(jsonb) from public,anon,authenticated,service_role;

create or replace function private.checkout_delivery_address_fingerprint(p_country text,p_address jsonb)
returns text
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v_country text:=upper(trim(coalesce(p_country,'')));
  v_street text:=lower(trim(coalesce(p_address->>'street','')));
  v_city text:=lower(trim(coalesce(p_address->>'city','')));
  v_state text:=lower(trim(coalesce(p_address->>'state','')));
  v_postcode text:=lower(trim(coalesce(p_address->>'zip',p_address->>'postcode','')));
  v_value jsonb;
begin
  if v_country !~ '^[A-Z]{2}$' or v_street='' or v_city='' or v_state='' then
    raise exception using message='delivery_quote_invalid_address',errcode='P0001';
  end if;
  v_value:=jsonb_build_object(
    'country',v_country,'street',v_street,'city',v_city,'state',v_state,'postcode',v_postcode
  );
  return encode(extensions.digest(convert_to(v_value::text,'UTF8'),'sha256'),'hex');
end
$$;
revoke all on function private.checkout_delivery_address_fingerprint(text,jsonb) from public,anon,authenticated,service_role;

create or replace function private.select_checkout_delivery_route(
  p_store_ids text[],p_state text,p_city text
)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_store text;
  v_zones jsonb;
begin
  select count(distinct x),min(x) into v_count,v_store
  from unnest(coalesce(p_store_ids,'{}'::text[])) x
  where nullif(trim(x),'') is not null;

  if v_count=0 then return null; end if;
  if v_count>1 then return 'hub'; end if;
  if not private.polb('direct_enabled',true) then return 'hub'; end if;

  select sp.delivery_zones into v_zones
  from public.store_private sp
  where sp.store_id=v_store and sp.direct_delivery_enabled;

  if v_zones is not null and jsonb_typeof(v_zones)='array'
     and exists(
       select 1 from jsonb_array_elements_text(v_zones) z
       where lower(trim(z)) in (lower(trim(coalesce(p_state,''))),lower(trim(coalesce(p_city,''))))
     ) then
    return 'direct';
  end if;
  return 'hub';
end
$$;
revoke all on function private.select_checkout_delivery_route(text[],text,text) from public,anon,authenticated,service_role;

create or replace function public.quote_checkout_delivery(p_items jsonb,p_address jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid:=auth.uid();
  v_country text;
  v_currency text;
  v_exponent smallint;
  v_route text;
  v_policy jsonb;
  v_item jsonb;
  v_product public.products%rowtype;
  v_variant_id uuid;
  v_active_variants integer;
  v_store_ids text[]:='{}'::text[];
  v_quote_id uuid;
  v_fingerprint text;
  v_address_fingerprint text;
  v_expires timestamptz;
  v_delivery_minor bigint;
begin
  if v_actor is null then
    raise exception using message='delivery_quote_auth_required',errcode='P0001';
  end if;
  if jsonb_typeof(p_address) is distinct from 'object' then
    raise exception using message='delivery_quote_invalid_address',errcode='P0001';
  end if;

  v_country:=upper(trim(coalesce(p_address->>'country','')));
  v_currency:=case v_country
    when 'NG' then 'NGN' when 'GH' then 'GHS' when 'KE' then 'KES'
    when 'ZA' then 'ZAR' when 'GB' then 'GBP' when 'US' then 'USD'
    else null end;
  if v_currency is null then
    return jsonb_build_object('status','unserviceable','code','unserviceable');
  end if;
  perform private.checkout_delivery_address_fingerprint(v_country,p_address);
  v_fingerprint:=private.checkout_delivery_items_fingerprint(p_items);

  for v_item in select value from jsonb_array_elements(p_items) loop
    select * into v_product
    from public.products p
    where p.id=nullif(trim(v_item->>'id'),'');
    if not found or v_product.status<>'published' or not private.store_live(v_product.store_id) then
      return jsonb_build_object('status','unserviceable','code','unserviceable');
    end if;
    if cardinality(v_product.cty)>0 and not (v_country=any(v_product.cty)) then
      return jsonb_build_object('status','unserviceable','code','unserviceable');
    end if;
    if (v_item->>'qty')::integer<v_product.min_order_qty
       or (v_product.max_order_qty is not null and (v_item->>'qty')::integer>v_product.max_order_qty) then
      raise exception using message='delivery_quote_invalid_cart',errcode='P0001';
    end if;

    select count(*) into v_active_variants
    from public.product_variants pv
    where pv.product_id=v_product.id and pv.active;
    if nullif(trim(v_item->>'variant_id'),'') is not null then
      begin
        v_variant_id:=(v_item->>'variant_id')::uuid;
      exception when invalid_text_representation then
        raise exception using message='delivery_quote_invalid_cart',errcode='P0001';
      end;
      if not exists(
        select 1 from public.product_variants pv
        where pv.id=v_variant_id and pv.product_id=v_product.id
          and pv.store_id=v_product.store_id and pv.active
      ) then
        return jsonb_build_object('status','unserviceable','code','unserviceable');
      end if;
    elsif v_active_variants>0 then
      raise exception using message='delivery_quote_variant_required',errcode='P0001';
    end if;
    v_store_ids:=array_append(v_store_ids,v_product.store_id);
  end loop;

  v_route:=private.select_checkout_delivery_route(v_store_ids,p_address->>'state',p_address->>'city');
  if v_route is null then
    return jsonb_build_object('status','unserviceable','code','unserviceable');
  end if;

  v_exponent:=private.commercial_expected_currency_exponent(v_currency);
  begin
    v_policy:=private.resolve_commercial_fee_policy('delivery',v_country,v_currency,v_route,null,now());
  exception when raise_exception then
    if sqlerrm like 'No unique approved delivery fee policy%' then
      return jsonb_build_object('status','no_policy','code','no_policy','route',v_route,'currency',v_currency);
    end if;
    raise;
  end;

  if (v_policy->>'currency_exponent')::smallint<>v_exponent then
    return jsonb_build_object('status','no_policy','code','no_policy','route',v_route,'currency',v_currency);
  end if;
  v_delivery_minor:=(v_policy->>'delivery_fee_minor')::bigint;
  v_quote_id:=gen_random_uuid();
  v_expires:=now()+interval '10 minutes';
  v_address_fingerprint:=private.checkout_delivery_address_fingerprint(v_country,p_address);

  insert into private.checkout_delivery_quotes(
    id,shopper_id,items_fingerprint,address_fingerprint,country,currency,route,
    delivery_policy_id,policy_version,delivery_minor,currency_exponent,quoted_at,expires_at
  ) values(
    v_quote_id,v_actor,v_fingerprint,v_address_fingerprint,v_country,v_currency,v_route,
    (v_policy->>'policy_id')::uuid,v_policy->>'policy_version',v_delivery_minor,v_exponent,now(),v_expires
  );

  return jsonb_build_object(
    'status','quoted','quote_id',v_quote_id,'version',v_policy->>'policy_version',
    'expires_at',v_expires,'currency',v_currency,'exponent',v_exponent,
    'delivery_minor',v_delivery_minor,'route',v_route
  );
end
$$;
revoke all on function public.quote_checkout_delivery(jsonb,jsonb) from public,anon,service_role;
grant execute on function public.quote_checkout_delivery(jsonb,jsonb) to authenticated;

create or replace function public.get_checkout_delivery_quote(p_quote_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_actor uuid:=auth.uid();
  v_quote private.checkout_delivery_quotes%rowtype;
  v_status text;
begin
  if v_actor is null then
    raise exception using message='delivery_quote_auth_required',errcode='P0001';
  end if;
  select * into v_quote from private.checkout_delivery_quotes q
  where q.id=p_quote_id and q.shopper_id=v_actor;
  if not found then
    raise exception using message='delivery_quote_not_found',errcode='P0001';
  end if;
  v_status:=case
    when v_quote.consumed_at is not null then 'already_used'
    when v_quote.expires_at<=now() then 'expired'
    else 'quoted'
  end;
  return jsonb_build_object(
    'status',v_status,'quote_id',v_quote.id,'version',v_quote.policy_version,
    'expires_at',v_quote.expires_at,'currency',v_quote.currency,
    'exponent',v_quote.currency_exponent,'delivery_minor',v_quote.delivery_minor,
    'route',v_quote.route
  );
end
$$;
revoke all on function public.get_checkout_delivery_quote(uuid) from public,anon,service_role;
grant execute on function public.get_checkout_delivery_quote(uuid) to authenticated;

create or replace function private.guard_order_delivery_quote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quote_id uuid;
  v_quote private.checkout_delivery_quotes%rowtype;
  v_items_fingerprint text;
  v_address_fingerprint text;
  v_store_ids text[];
  v_route text;
  v_policy jsonb;
  v_amount_minor bigint;
begin
  if nullif(trim(coalesce(new.cust->>'delivery_quote_id','')),'') is null then
    return new;
  end if;
  begin
    v_quote_id:=(new.cust->>'delivery_quote_id')::uuid;
  exception when invalid_text_representation then
    raise exception using message='delivery_quote_mismatch',errcode='P0001';
  end;

  select * into v_quote
  from private.checkout_delivery_quotes q
  where q.id=v_quote_id
  for update;
  if not found then
    raise exception using message='delivery_quote_not_found',errcode='P0001';
  end if;
  if v_quote.consumed_at is not null then
    raise exception using message='delivery_quote_already_used',errcode='P0001';
  end if;
  if v_quote.expires_at<=now() then
    raise exception using message='delivery_quote_expired',errcode='P0001';
  end if;
  if v_quote.shopper_id is distinct from new.user_id
     or v_quote.country is distinct from upper(new.country)
     or v_quote.currency is distinct from upper(new.currency) then
    raise exception using message='delivery_quote_mismatch',errcode='P0001';
  end if;

  v_items_fingerprint:=private.checkout_delivery_items_fingerprint(new.items);
  v_address_fingerprint:=private.checkout_delivery_address_fingerprint(new.country,new.cust);
  if v_items_fingerprint is distinct from v_quote.items_fingerprint
     or v_address_fingerprint is distinct from v_quote.address_fingerprint then
    raise exception using message='delivery_quote_mismatch',errcode='P0001';
  end if;

  select array_agg(distinct p.store_id order by p.store_id) into v_store_ids
  from jsonb_array_elements(new.items) i
  join public.products p on p.id=i->>'id';
  v_route:=private.select_checkout_delivery_route(v_store_ids,new.cust->>'state',new.cust->>'city');
  if v_route is null or v_route is distinct from new.route or v_route is distinct from v_quote.route then
    raise exception using message='delivery_quote_mismatch',errcode='P0001';
  end if;

  begin
    v_policy:=private.resolve_commercial_fee_policy(
      'delivery',upper(new.country),upper(new.currency),v_route,null,now()
    );
  exception when raise_exception then
    raise exception using message='delivery_quote_policy_changed',errcode='P0001';
  end;
  if (v_policy->>'policy_id')::uuid is distinct from v_quote.delivery_policy_id
     or v_policy->>'policy_version' is distinct from v_quote.policy_version
     or (v_policy->>'delivery_fee_minor')::bigint is distinct from v_quote.delivery_minor
     or (v_policy->>'currency_exponent')::smallint is distinct from v_quote.currency_exponent then
    raise exception using message='delivery_quote_policy_changed',errcode='P0001';
  end if;

  v_amount_minor:=round(new.delivery_fee*power(10::numeric,v_quote.currency_exponent))::bigint;
  if v_amount_minor is distinct from v_quote.delivery_minor then
    raise exception using message='delivery_quote_mismatch',errcode='P0001';
  end if;

  new.delivery_quote_id:=v_quote.id;
  new.cust:=coalesce(new.cust,'{}'::jsonb)-'delivery_quote_id';
  return new;
end
$$;
revoke all on function private.guard_order_delivery_quote() from public,anon,authenticated,service_role;

create or replace function private.consume_order_delivery_quote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.delivery_quote_id is not null then
    update private.checkout_delivery_quotes
    set consumed_at=now(),consumed_order_id=new.id
    where id=new.delivery_quote_id and consumed_at is null;
    if not found then
      raise exception using message='delivery_quote_already_used',errcode='P0001';
    end if;
  end if;
  return new;
end
$$;
revoke all on function private.consume_order_delivery_quote() from public,anon,authenticated,service_role;

drop trigger if exists orders_guard_delivery_quote on public.orders;
create trigger orders_guard_delivery_quote
before insert on public.orders
for each row execute function private.guard_order_delivery_quote();

drop trigger if exists orders_consume_delivery_quote on public.orders;
create trigger orders_consume_delivery_quote
after insert on public.orders
for each row execute function private.consume_order_delivery_quote();

comment on column public.orders.delivery_quote_id is
  'Private quote-token reference for the route-aware delivery amount shown to the shopper; populated only when the Paystack checkout quote flow is used.';

commit;
