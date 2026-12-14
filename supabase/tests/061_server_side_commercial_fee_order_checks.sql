-- End-to-end order-creation checks for server-side route delivery and approved commission.
-- All Auth/store/product/order/policy fixtures are transaction-local and rolled back.
begin;

do $$
declare
  v_admin uuid:=gen_random_uuid();
  v_seller uuid:=gen_random_uuid();
  v_buyer uuid:=gen_random_uuid();
  v_store text:=gen_random_uuid()::text;
  v_product text:=gen_random_uuid()::text;
  v_category text;
  v_delivery_policy uuid:=gen_random_uuid();
  v_commission_policy uuid:=gen_random_uuid();
  v_order jsonb;
  v_order_id text;
  v_quote jsonb;
  v_delivery_checkout_quote jsonb;
  v_stock integer;
  v_failed boolean;
  v_definition text;
begin
  if to_regclass('private.order_commercial_fee_quotes') is null then
    raise exception 'FAIL: immutable order commercial quote table is missing';
  end if;
  if not (select relrowsecurity from pg_class where oid='private.order_commercial_fee_quotes'::regclass)
     or has_table_privilege('anon','private.order_commercial_fee_quotes','select')
     or has_table_privilege('authenticated','private.order_commercial_fee_quotes','select')
     or has_table_privilege('service_role','private.order_commercial_fee_quotes','insert') then
    raise exception 'FAIL: commercial quote table RLS/ACL boundary is unsafe';
  end if;
  if not exists(
    select 1 from pg_trigger
    where tgrelid='private.order_financial_snapshots_v2'::regclass
      and tgname='order_financial_snapshot_v2_capture_commercial_quote'
      and not tgisinternal
  ) then
    raise exception 'FAIL: v2 financial snapshot commercial quote capture trigger is missing';
  end if;

  select pg_get_functiondef('public.create_order(uuid,jsonb,text,text,jsonb,numeric,text,numeric,jsonb,numeric,text)'::regprocedure)
    into v_definition;
  if position('private.resolve_commercial_fee_policy' in v_definition)=0
     or position('private.build_commercial_fee_quote' in v_definition)=0
     or position('private.pol(''commission_pct'', 10)' in v_definition)>0
     or position('commission_override' in v_definition)>0 then
    raise exception 'FAIL: create_order does not use the approved server-side commercial fee policy';
  end if;

  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values
    (v_admin,'authenticated','authenticated','fee-order-admin-'||v_admin||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_seller,'authenticated','authenticated','fee-order-seller-'||v_seller||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_buyer,'authenticated','authenticated','fee-order-buyer-'||v_buyer||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);

  insert into public.profiles(id,name,email,role)
  values
    (v_admin,'Fee Order Admin','fee-order-admin-'||v_admin||'@example.test','admin'),
    (v_seller,'Fee Order Seller','fee-order-seller-'||v_seller||'@example.test','merchant')
  on conflict(id) do update set name=excluded.name,email=excluded.email,role=excluded.role;

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(v_store,v_seller,'fee-order-'||v_store,'Fee Order Store','approved','live','NG','Africa/Lagos');
  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(v_store,'plan-free','trialing',now(),now()+interval '30 days');

  select id into v_category from public.collections where lower(name)='phones and tablets' limit 1;
  if v_category is null then raise exception 'FAIL: seeded product category is missing'; end if;
  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(v_product,'Fee Order Test Product',v_category,1000,v_store,'published','fee-order-'||v_product,10);

  -- A caller cannot choose a delivery price, even if it supplies a plausible amount.
  v_failed:=false;
  begin
    perform public.create_order(
      v_buyer,
      jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
      'NG','bank',jsonb_build_object('state','Abuja','city','Abuja'),
      1,'NGN',0,null,1,null
    );
  exception when sqlstate 'P0001' then
    v_failed:=position('caller-supplied delivery fee' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: caller-supplied delivery fee was accepted'; end if;

  -- An approved delivery tariff without a commission schedule is still insufficient.
  insert into private.commercial_fee_policies(
    id,policy_kind,policy_version,country,currency,route,currency_exponent,
    delivery_fee_minor,effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_delivery_policy,'delivery','NG-HUB-ORDER-2026-01','NG','NGN','hub',2,
    350,now()-interval '1 day',v_admin,now(),'owner-approval-order-fixture-delivery'
  );

  perform set_config('request.jwt.claim.sub',v_buyer::text,true);
  v_delivery_checkout_quote:=public.quote_checkout_delivery(
    jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
    jsonb_build_object('country','NG','street','1 Test Street','city','Abuja','state','Abuja','zip','900001')
  );
  if v_delivery_checkout_quote->>'status'<>'quoted'
     or v_delivery_checkout_quote->>'route'<>'hub'
     or (v_delivery_checkout_quote->>'delivery_minor')::bigint<>350 then
    raise exception 'FAIL: shopper delivery quote did not return the approved hub tariff: %',v_delivery_checkout_quote;
  end if;

  select stock into v_stock from public.products where id=v_product;
  v_failed:=false;
  begin
    perform public.create_order(
      v_buyer,
      jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
      'NG','bank',jsonb_build_object('street','1 Test Street','city','Abuja','state','Abuja','zip','900001','delivery_quote_id',v_delivery_checkout_quote->>'quote_id'),
      1,'NGN',0,null,0,null
    );
  exception when sqlstate 'P0001' then
    v_failed:=position('No unique approved commission fee policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: missing commission policy did not fail closed'; end if;
  if (select stock from public.products where id=v_product)<>v_stock
     or exists(select 1 from public.orders where user_id=v_buyer) then
    raise exception 'FAIL: failed commercial quote did not roll back order and stock reservation';
  end if;

  insert into private.commercial_fee_policies(
    id,policy_kind,policy_version,country,currency,route,currency_exponent,
    commission_rate_pct,seller_terms_version,effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_commission_policy,'commission','NG-COMMISSION-ORDER-2026-01','NG','NGN','any',2,
    10.25,'seller-fees-v1',now()-interval '1 day',v_admin,now(),'owner-approval-order-fixture-commission'
  );
  perform set_config('request.jwt.claim.sub',v_seller::text,true);
  perform public.accept_seller_fee_policy(v_store,v_commission_policy);

  v_order:=public.create_order(
    v_buyer,
    jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
    'NG','bank',jsonb_build_object('street','1 Test Street','city','Abuja','state','Abuja','zip','900001','delivery_quote_id',v_delivery_checkout_quote->>'quote_id'),
    1,'NGN',0,null,0,null
  );
  v_order_id:=v_order->>'id';

  if v_order_id is null
     or (v_order->>'delivery_fee')::numeric<>3.50
     or (v_order->>'total')::numeric<>1003.50
     or v_order->>'route'<>'hub' then
    raise exception 'FAIL: order did not use the selected hub tariff: %',v_order;
  end if;

  if (select delivery_quote_id from public.orders where id=v_order_id) is distinct from (v_delivery_checkout_quote->>'quote_id')::uuid
     or (select consumed_order_id from private.checkout_delivery_quotes where id=(v_delivery_checkout_quote->>'quote_id')::uuid) is distinct from v_order_id
     or (select consumed_at from private.checkout_delivery_quotes where id=(v_delivery_checkout_quote->>'quote_id')::uuid) is null then
    raise exception 'FAIL: delivery quote was not bound and consumed atomically with the order';
  end if;

  select quote into v_quote from private.order_commercial_fee_quotes where order_id=v_order_id;
  if v_quote is null
     or (v_quote->'delivery'->>'amount_minor')::bigint<>350
     or (v_quote->'sellers'->0->>'commission_minor')::bigint<>10250
     or v_quote->'sellers'->0->>'commission_policy_version'<>'NG-COMMISSION-ORDER-2026-01'
     or (select quote_hash from private.order_commercial_fee_quotes where order_id=v_order_id) !~ '^[0-9a-f]{64}$' then
    raise exception 'FAIL: immutable order commercial fee quote was not persisted correctly: %',v_quote;
  end if;

  if (select commission from public.seller_orders where order_id=v_order_id and store_id=v_store)<>102.50
     or (select commission_rate from public.order_item_fees f join public.order_items i on i.id=f.order_item_id where i.order_id=v_order_id)<>10.25 then
    raise exception 'FAIL: legacy seller-order commission was not calculated from the approved schedule';
  end if;

  v_failed:=false;
  begin
    perform public.create_order(
      v_buyer,
      jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
      'NG','bank',jsonb_build_object('street','1 Test Street','city','Abuja','state','Abuja','zip','900001','delivery_quote_id',v_delivery_checkout_quote->>'quote_id'),
      1,'NGN',0,null,0,null
    );
  exception when sqlstate 'P0001' then
    v_failed:=sqlerrm='delivery_quote_already_used';
  end;
  if not v_failed
     or (select count(*) from public.orders where user_id=v_buyer)<>1
     or (select stock from public.products where id=v_product)<>v_stock-1 then
    raise exception 'FAIL: a consumed delivery quote was replayed or failed to roll back the second reservation';
  end if;

  v_failed:=false;
  begin
    update private.order_commercial_fee_quotes set quote='{}'::jsonb where order_id=v_order_id;
  exception when sqlstate '55000' then
    v_failed:=true;
  end;
  if not v_failed then raise exception 'FAIL: persisted order commercial quote was mutable'; end if;

  raise notice 'PASS: shopper quote, one-time order binding, route-selected delivery, caller-fee rejection, approved commission, seller acceptance, immutable quote and rollback on missing policy';
end
$$;

rollback;
