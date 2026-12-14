-- Shopper-scoped, server-selected checkout delivery quote contract.
-- Fixtures are transaction-local; this test never writes to staging or production.
begin;

do $$
declare
  v_admin uuid:=gen_random_uuid();
  v_seller uuid:=gen_random_uuid();
  v_seller2 uuid:=gen_random_uuid();
  v_buyer uuid:=gen_random_uuid();
  v_other uuid:=gen_random_uuid();
  v_store text:=gen_random_uuid()::text;
  v_store2 text:=gen_random_uuid()::text;
  v_product text:=gen_random_uuid()::text;
  v_product2 text:=gen_random_uuid()::text;
  v_category text;
  v_policy uuid:=gen_random_uuid();
  v_direct_policy uuid:=gen_random_uuid();
  v_quote jsonb;
  v_read jsonb;
  v_stock integer;
  v_failed boolean:=false;
begin
  if to_regclass('private.checkout_delivery_quotes') is null
     or to_regclass('public.orders') is null then
    raise exception 'FAIL: checkout delivery quote storage is missing';
  end if;
  if not (select relrowsecurity from pg_class where oid='private.checkout_delivery_quotes'::regclass)
     or has_table_privilege('anon','private.checkout_delivery_quotes','select')
     or has_table_privilege('authenticated','private.checkout_delivery_quotes','select')
     or has_table_privilege('service_role','private.checkout_delivery_quotes','select')
     or has_table_privilege('authenticated','private.checkout_delivery_quotes','insert') then
    raise exception 'FAIL: checkout delivery quote table is not private';
  end if;
  if has_function_privilege('anon','public.quote_checkout_delivery(jsonb,jsonb)','execute')
     or not has_function_privilege('authenticated','public.quote_checkout_delivery(jsonb,jsonb)','execute') then
    raise exception 'FAIL: shopper quote RPC grants are not least-privilege';
  end if;
  if to_regprocedure('public.quote_checkout_delivery(jsonb,jsonb,text)') is not null then
    raise exception 'FAIL: quote RPC accepts a caller-selected route';
  end if;

  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values
    (v_admin,'authenticated','authenticated','delivery-quote-admin-'||v_admin||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_seller,'authenticated','authenticated','delivery-quote-seller-'||v_seller||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_seller2,'authenticated','authenticated','delivery-quote-seller2-'||v_seller2||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_buyer,'authenticated','authenticated','delivery-quote-buyer-'||v_buyer||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_other,'authenticated','authenticated','delivery-quote-other-'||v_other||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);

  insert into public.profiles(id,name,email,role)
  values
    (v_admin,'Delivery Quote Admin','delivery-quote-admin-'||v_admin||'@example.test','admin'),
    (v_seller,'Delivery Quote Seller','delivery-quote-seller-'||v_seller||'@example.test','merchant'),
    (v_seller2,'Delivery Quote Seller 2','delivery-quote-seller2-'||v_seller2||'@example.test','merchant')
  on conflict(id) do update set name=excluded.name,email=excluded.email,role=excluded.role;

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(v_store,v_seller,'delivery-quote-'||v_store,'Delivery Quote Store','approved','live','NG','Africa/Lagos');
  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(v_store,'plan-free','trialing',now(),now()+interval '30 days');

  insert into public.store_private(store_id,pickup_address,phone,direct_delivery_enabled,delivery_zones)
  values(v_store,'12 Test Road','08000000000',true,'["FCT"]'::jsonb);

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(v_store2,v_seller2,'delivery-quote-2-'||v_store2,'Delivery Quote Store 2','approved','live','NG','Africa/Lagos');
  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(v_store2,'plan-free','trialing',now(),now()+interval '30 days');

  select id into v_category from public.collections where lower(name)='phones and tablets' limit 1;
  if v_category is null then raise exception 'FAIL: seeded product category is missing'; end if;
  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(v_product,'Delivery Quote Test Product',v_category,1000,v_store,'published','delivery-quote-'||v_product,9);

  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(v_product2,'Delivery Quote Test Product 2',v_category,1500,v_store2,'published','delivery-quote-'||v_product2,9);
  select stock into v_stock from public.products where id=v_product;

  insert into private.commercial_fee_policies(
    id,policy_kind,policy_version,country,currency,route,currency_exponent,
    delivery_fee_minor,effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_policy,'delivery','NG-HUB-DQ-2026-01','NG','NGN','hub',2,
    425,now()-interval '1 day',v_admin,now(),'owner-approval-delivery-quote-fixture'
  );

  insert into private.commercial_fee_policies(
    id,policy_kind,policy_version,country,currency,route,currency_exponent,
    delivery_fee_minor,effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_direct_policy,'delivery','NG-DIRECT-DQ-2026-01','NG','NGN','direct',2,
    250,now()-interval '1 day',v_admin,now(),'owner-approval-direct-delivery-quote-fixture'
  );

  perform set_config('request.jwt.claim.sub',v_buyer::text,true);
  v_quote:=public.quote_checkout_delivery(
    jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
    jsonb_build_object('country','NG','street','12 Test Road','city','Abuja','state','FCT','zip','900001')
  );

  if v_quote->>'status'<>'quoted'
     or v_quote->>'route'<>'direct'
     or v_quote->>'currency'<>'NGN'
     or (v_quote->>'exponent')::integer<>2
     or (v_quote->>'delivery_minor')::bigint<>250
     or v_quote->>'quote_id' is null
     or v_quote->>'version'<>'NG-DIRECT-DQ-2026-01'
     or (v_quote->>'expires_at')::timestamptz<=now()
     or v_quote ? 'commission_rate_pct'
     or v_quote ? 'seller_terms_version'
     or v_quote ? 'policy_id'
     or v_quote ? 'approval_reference' then
    raise exception 'FAIL: shopper quote response is incomplete or leaks private policy data: %',v_quote;
  end if;
  if (select stock from public.products where id=v_product)<>v_stock
     or exists(select 1 from public.orders where user_id=v_buyer) then
    raise exception 'FAIL: quote creation changed stock or created an order';
  end if;

  v_read:=public.get_checkout_delivery_quote((v_quote->>'quote_id')::uuid);
  if v_read->>'status'<>'quoted'
     or v_read->>'route'<>'direct'
     or (v_read->>'delivery_minor')::bigint<>250 then
    raise exception 'FAIL: shopper could not read their active direct delivery quote';
  end if;

  v_read:=public.quote_checkout_delivery(
    jsonb_build_array(
      jsonb_build_object('id',v_product,'size','','qty',1),
      jsonb_build_object('id',v_product2,'size','','qty',1)
    ),
    jsonb_build_object('country','NG','street','12 Test Road','city','Abuja','state','FCT','zip','900001')
  );
  if v_read->>'status'<>'quoted'
     or v_read->>'route'<>'hub'
     or (v_read->>'delivery_minor')::bigint<>425 then
    raise exception 'FAIL: multi-seller basket did not select the hub tariff: %',v_read;
  end if;

  perform set_config('request.jwt.claim.sub',v_other::text,true);
  begin
    perform public.get_checkout_delivery_quote((v_quote->>'quote_id')::uuid);
  exception when sqlstate 'P0001' then
    v_failed:=sqlerrm='delivery_quote_not_found';
  end;
  if not v_failed then
    raise exception 'FAIL: a different shopper could read another shopper quote';
  end if;

  perform set_config('request.jwt.claim.sub',v_buyer::text,true);
  update private.checkout_delivery_quotes
  set quoted_at=now()-interval '20 minutes',expires_at=now()-interval '1 minute'
  where id=(v_quote->>'quote_id')::uuid;
  v_read:=public.get_checkout_delivery_quote((v_quote->>'quote_id')::uuid);
  if v_read->>'status'<>'expired' then
    raise exception 'FAIL: expired quote was not reported as expired';
  end if;

  perform set_config('request.jwt.claim.sub',v_buyer::text,true);
  v_read:=public.quote_checkout_delivery(
    jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
    jsonb_build_object('country','GB','street','12 Test Road','city','London','state','London','postcode','SW1A 1AA')
  );
  if v_read->>'status'<>'no_policy'
     or v_read->>'code'<>'no_policy'
     or v_read->>'currency'<>'GBP'
     or v_read ? 'policy_id' then
    raise exception 'FAIL: missing tariff did not return a typed, non-leaking refusal: %',v_read;
  end if;

  v_read:=public.quote_checkout_delivery(
    jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
    jsonb_build_object('country','ZZ','street','12 Test Road','city','Nowhere','state','Nowhere')
  );
  if v_read->>'status'<>'unserviceable' or v_read->>'code'<>'unserviceable' then
    raise exception 'FAIL: unsupported destination did not return unserviceable';
  end if;

  if private.checkout_delivery_items_fingerprint(
       jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',2))
     )=private.checkout_delivery_items_fingerprint(
       jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1))
     ) then
    raise exception 'FAIL: item quantity is not bound to the quote fingerprint';
  end if;
  if private.checkout_delivery_address_fingerprint('NG',jsonb_build_object('street','12 Test Road','city','Abuja','state','FCT','zip','900001'))
     =private.checkout_delivery_address_fingerprint('NG',jsonb_build_object('street','99 Other Road','city','Abuja','state','FCT','zip','900001')) then
    raise exception 'FAIL: street address is not bound to the quote fingerprint';
  end if;

  raise notice 'PASS: authenticated shopper quote, direct-zone and multi-seller hub route selection, typed no-policy/unserviceable, private fields, buyer isolation, no inventory writes and basket/address binding';
end
$$;

rollback;
