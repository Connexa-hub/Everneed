-- Regression for owner-only temporary store pause and normalized global store-name uniqueness.
-- All fixtures and attempted writes roll back; no staging or production database is touched.
begin;

create or replace function public.zz_store_pause_as(p_user uuid)
returns void
language plpgsql
set search_path = ''
as $function$
begin
  perform pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.json_build_object('sub', p_user, 'role', 'authenticated')::text,
    true
  );
  perform pg_catalog.set_config('request.jwt.claim.sub', p_user::text, true);
  perform pg_catalog.set_config('request.jwt.claim.role', 'authenticated', true);
  execute 'set local role authenticated';
end
$function$;

create or replace function public.zz_store_pause_anon()
returns void
language plpgsql
set search_path = ''
as $function$
begin
  perform pg_catalog.set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform pg_catalog.set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
end
$function$;

create or replace function public.zz_store_pause_reset()
returns void
language plpgsql
set search_path = ''
as $function$
begin
  execute 'reset role';
end
$function$;

do $test$
declare
  owner_id uuid := gen_random_uuid();
  buyer_id uuid := gen_random_uuid();
  other_id uuid := gen_random_uuid();
  duplicate_owner_id uuid := gen_random_uuid();
  store_id text := gen_random_uuid()::text;
  duplicate_store_id text := gen_random_uuid()::text;
  second_store_id text := gen_random_uuid()::text;
  product_id text := gen_random_uuid()::text;
  existing_order_id text := gen_random_uuid()::text;
  existing_seller_order_id text := gen_random_uuid()::text;
  category_id text;
  pause_result jsonb;
  err text;
  duplicate_name_rejected boolean := false;
  one_store_rejected boolean := false;
  non_owner_rejected boolean := false;
  expiry_cap_rejected boolean := false;
  past_expiry_rejected boolean := false;
  direct_write_rejected boolean := false;
  checkout_rejected boolean := false;
begin
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values
    (owner_id,'authenticated','authenticated','store-pause-owner-'||owner_id||'@example.test','',pg_catalog.now(),'{}'::jsonb,'{}'::jsonb,pg_catalog.now(),pg_catalog.now(),false),
    (buyer_id,'authenticated','authenticated','store-pause-buyer-'||buyer_id||'@example.test','',pg_catalog.now(),'{}'::jsonb,'{}'::jsonb,pg_catalog.now(),pg_catalog.now(),false),
    (other_id,'authenticated','authenticated','store-pause-other-'||other_id||'@example.test','',pg_catalog.now(),'{}'::jsonb,'{}'::jsonb,pg_catalog.now(),pg_catalog.now(),false),
    (duplicate_owner_id,'authenticated','authenticated','store-pause-duplicate-'||duplicate_owner_id||'@example.test','',pg_catalog.now(),'{}'::jsonb,'{}'::jsonb,pg_catalog.now(),pg_catalog.now(),false);

  update public.profiles set role='merchant' where id in (owner_id, duplicate_owner_id);
  select c.id into category_id from public.collections c where pg_catalog.lower(c.name)='phones and tablets' limit 1;
  if category_id is null then raise exception 'FAIL: seeded Phones and Tablets category missing'; end if;

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(store_id,owner_id,'pause-ci-'||owner_id,'  Pause   CI Store  ','approved','live','NG','Africa/Lagos');

  if (select s.name from public.stores s where s.id=store_id) <> 'Pause CI Store' then
    raise exception 'FAIL: store name was not trimmed and whitespace-collapsed on insert';
  end if;

  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(store_id,'plan-free','trialing',pg_catalog.now(),pg_catalog.now()+interval '30 days');

  -- Satisfy the current Nigeria activation gate so the pre-pause store is genuinely live.
  insert into public.store_verification_checks(store_id,check_type,status,provider,reviewed_at)
  values
    (store_id,'phone','verified','ci-fixture',pg_catalog.now()),
    (store_id,'identity','verified','ci-fi-fixture',pg_catalog.now()),
    (store_id,'face_liveness','verified','ci-fi-fixture',pg_catalog.now()),
    (store_id,'business_address','verified','ci-fi-fixture',pg_catalog.now());

  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(product_id,'Pause Checkout Fixture',category_id,1000,store_id,'published',product_id,10);

  -- A pre-existing paid/accepted seller order must remain untouched by pause/resume.
  insert into public.orders(id,user_id,items,total,country,pm,cust,status,at,route,payment_status)
  values(existing_order_id,buyer_id,'[]'::jsonb,1000,'NG','card','{}'::jsonb,'paid',
    (extract(epoch from now())*1000)::bigint,'direct','paid');
  insert into public.seller_orders(id,order_id,store_id,status,released,subtotal,commission,earning,accept_by)
  values(existing_seller_order_id,existing_order_id,store_id,'accepted',true,1000,100,900,pg_catalog.now()+interval '1 day');

  if not private.store_live(store_id) then
    raise exception 'FAIL: fixture store must be live before pause';
  end if;

  -- Owner rename is normalized and audited; the global index rejects normalized/case duplicates.
  perform public.zz_store_pause_as(owner_id);
  update public.stores set name=E'  Renamed   Pause CI Store  ' where id=store_id;
  perform public.zz_store_pause_reset();
  if (select s.name from public.stores s where s.id=store_id) <> 'Renamed Pause CI Store' then
    raise exception 'FAIL: seller rename was not normalized';
  end if;
  if not exists (
    select 1 from public.audit_log a
    where a.actor_id=owner_id and a.target_type='store' and a.target_id=store_id
      and a.action='store_name_rename'
      and a.before->>'name'='Pause CI Store'
      and a.after->>'name'='Renamed Pause CI Store'
  ) then raise exception 'FAIL: normalized seller rename was not audited'; end if;

  begin
    insert into public.stores(id,owner_id,slug,name,status,activation_status,country)
    values(duplicate_store_id,duplicate_owner_id,'pause-ci-duplicate-'||duplicate_owner_id,
      E'\t renamed pause ci store\n','draft','verification_required','NG');
  exception when unique_violation then
    duplicate_name_rejected := true;
  end;
  if not duplicate_name_rejected then
    raise exception 'FAIL: globally duplicate normalized case-insensitive store name was accepted';
  end if;

  begin
    insert into public.stores(id,owner_id,slug,name,status,activation_status,country)
    values(second_store_id,owner_id,'pause-ci-second-'||owner_id,'Second Store For Same Owner',
      'draft','verification_required','NG');
  exception when unique_violation then
    one_store_rejected := true;
  end;
  if not one_store_rejected then raise exception 'FAIL: one-store-per-owner uniqueness was not preserved'; end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint c
    where c.conrelid='public.stores'::regclass and c.conname='stores_owner_id_key'
  ) then raise exception 'FAIL: stores_owner_id_key is missing'; end if;

  if has_function_privilege('anon','public.seller_set_pause(timestamptz)','EXECUTE') then
    raise exception 'FAIL: anonymous/PUBLIC can execute seller_set_pause';
  end if;

  -- Non-owner must not be able to pause or resume the seller's store.
  perform public.zz_store_pause_as(other_id);
  begin
    perform public.seller_set_pause(pg_catalog.now()+interval '2 days');
  exception when others then
    non_owner_rejected := true;
    get stacked diagnostics err = message_text;
  end;
  perform public.zz_store_pause_reset();
  if not non_owner_rejected or err not like 'No seller store is associated%' then
    raise exception 'FAIL: non-owner pause was not denied by owner lookup (error=%)',err;
  end if;

  -- Expiry must be strictly future and no more than 90 days from validation time.
  perform public.zz_store_pause_as(owner_id);
  err := null;
  begin
    perform public.seller_set_pause(pg_catalog.now()+interval '91 days');
  exception when others then
    expiry_cap_rejected := true;
    get stacked diagnostics err = message_text;
  end;
  if not expiry_cap_rejected or err not like 'Pause expiry must be in the future%' then
    raise exception 'FAIL: pause expiry beyond 90 days was not rejected (error=%)',err;
  end if;

  err := null;
  begin
    perform public.seller_set_pause(pg_catalog.now()-interval '1 minute');
  exception when others then
    past_expiry_rejected := true;
    get stacked diagnostics err = message_text;
  end;
  if not past_expiry_rejected or err not like 'Pause expiry must be in the future%' then
    raise exception 'FAIL: past pause expiry was not rejected (error=%)',err;
  end if;

  pause_result := public.seller_set_pause(pg_catalog.now()+interval '2 days');
  if pause_result->>'is_paused' <> 'true' or pause_result->>'business_timezone' <> 'Africa/Lagos' then
    raise exception 'FAIL: pause RPC did not return the active pause and business timezone';
  end if;
  if private.store_live(store_id) then raise exception 'FAIL: paused store still passes private.store_live'; end if;

  -- Public storefront and product reads must hide the paused store and its products.
  perform public.zz_store_pause_anon();
  if exists(select 1 from public.stores s where s.id=store_id) then
    raise exception 'FAIL: paused store remains publicly visible';
  end if;
  if exists(select 1 from public.products p where p.id=product_id) then
    raise exception 'FAIL: paused product remains publicly visible';
  end if;
  perform public.zz_store_pause_reset();

  -- Exercise the actual checkout RPC. Its existing private.store_live check must reject
  -- the paused product before stock/order writes.
  err := null;
  begin
    perform public.create_order(
      buyer_id,
      pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('id',product_id,'qty',1)),
      'NG','card','{}'::jsonb,1,'NGN',0,null,0,null
    );
  exception when others then
    checkout_rejected := true;
    get stacked diagnostics err = message_text;
  end;
  if not checkout_rejected or err not like 'A product in your cart is no longer available%' then
    raise exception 'FAIL: checkout did not reject paused store product (error=%)',err;
  end if;
  if (select p.stock from public.products p where p.id=product_id) <> 10 then
    raise exception 'FAIL: rejected checkout changed product stock';
  end if;
  if exists(select 1 from public.orders o where o.id <> existing_order_id and o.user_id=buyer_id) then
    raise exception 'FAIL: rejected checkout created an order';
  end if;

  -- Direct app writes to paused_until are blocked; only the owner RPC may change it.
  perform public.zz_store_pause_as(owner_id);
  begin
    update public.stores set paused_until=pg_catalog.now()+interval '3 days' where id=store_id;
  exception when others then
    direct_write_rejected := true;
  end;
  if not direct_write_rejected then
    raise exception 'FAIL: direct authenticated paused_until write bypassed seller_set_pause';
  end if;

  perform public.zz_store_pause_reset();

  -- Pause does not rewrite or cancel existing orders/payments/fulfilment.
  if not exists (
    select 1 from public.orders o
    join public.seller_orders so on so.order_id=o.id
    where o.id=existing_order_id and o.payment_status='paid' and o.status='paid'
      and so.id=existing_seller_order_id and so.status='accepted' and so.released
  ) then raise exception 'FAIL: pausing store changed an existing order or seller-order state'; end if;

  perform public.zz_store_pause_as(owner_id);
  perform public.seller_set_pause(null);
  perform public.zz_store_pause_reset();
  if (select s.paused_until from public.stores s where s.id=store_id) is not null then
    raise exception 'FAIL: NULL pause did not resume the store';
  end if;
  if not private.store_live(store_id) then raise exception 'FAIL: resumed store did not return to live gate'; end if;
  if not exists (
    select 1 from public.audit_log a
    where a.actor_id=owner_id and a.target_type='store' and a.target_id=store_id
      and a.action='seller_store_pause'
  ) then raise exception 'FAIL: pause action was not audited'; end if;
  if not exists (
    select 1 from public.audit_log a
    where a.actor_id=owner_id and a.target_type='store' and a.target_id=store_id
      and a.action='seller_store_resume'
  ) then raise exception 'FAIL: resume action was not audited'; end if;

  raise notice 'PASS: owner-only pause/resume, expiry bounds, storefront visibility, actual checkout rejection, unchanged existing orders, normalized global names, and one-store-per-owner';
end
$test$;

rollback;
