-- Variant checkout corrective regression checks.
-- All fixtures and attempted inventory mutations are rolled back.
begin;

do $$
declare
  v_buyer uuid := gen_random_uuid();
  v_seller uuid := gen_random_uuid();
  v_admin uuid := gen_random_uuid();
  v_store_id text := gen_random_uuid()::text;
  v_product_id text := gen_random_uuid()::text;
  v_variant_id uuid;
  v_checkout jsonb;
  v_order_id text;
  v_seller_order_id text;
  v_stored_unit_price numeric;
  v_stored_line_total numeric;
  v_checkout_kes jsonb;
  v_order_id_kes text;
  v_seller_order_id_kes text;
  v_stored_unit_price_kes numeric;
  v_stored_line_total_kes numeric;
  v_restored_stock integer;
  v_delete_blocked boolean := false;
begin
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values
    (v_buyer,'authenticated','authenticated','variant-corrective-buyer-'||v_buyer||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_seller,'authenticated','authenticated','variant-corrective-seller-'||v_seller||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_admin,'authenticated','authenticated','variant-corrective-admin-'||v_admin||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);

  insert into public.profiles(id,name,email,role)
  values
    (v_buyer,'Variant Corrective Buyer','variant-corrective-buyer-'||v_buyer||'@example.test','customer'),
    (v_seller,'Variant Corrective Seller','variant-corrective-seller-'||v_seller||'@example.test','merchant'),
    (v_admin,'Variant Corrective Admin','variant-corrective-admin-'||v_admin||'@example.test','admin')
  on conflict(id) do update set name=excluded.name,email=excluded.email,role=excluded.role;

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(v_store_id,v_seller,'variant-corrective-'||v_seller,'Variant Corrective Store','approved','live','NG','Africa/Lagos');

  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(v_store_id,'plan-starter','trialing',now(),now()+interval '30 days');

  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(v_product_id,'Fractional Variant Product',(select id from public.collections order by id limit 1),
    1000,v_store_id,'published',v_product_id,10);

  insert into public.product_variants(product_id,store_id,sku,option_values,price,stock,track_stock,allow_backorder,active)
  values(v_product_id,v_store_id,'VAR-CORRECTIVE',jsonb_build_object('Size','M'),100.505,5,true,false,true)
  returning id into v_variant_id;

  insert into private.commercial_fee_policies(
    policy_kind,policy_version,country,currency,route,currency_exponent,
    delivery_fee_minor,effective_from,approved_by,approved_at,approval_reference
  ) values
    ('delivery','VAR-NG-HUB-CI','NG','NGN','hub',2,0,now()-interval '1 day',v_admin,now()-interval '1 minute','variant-ci-zero-ng-hub'),
    ('delivery','VAR-KE-HUB-CI','KE','KES','hub',2,0,now()-interval '1 day',v_admin,now()-interval '1 minute','variant-ci-zero-ke-hub');

  insert into private.commercial_fee_policies(
    policy_kind,policy_version,country,currency,route,currency_exponent,
    commission_rate_pct,seller_terms_version,effective_from,approved_by,approved_at,approval_reference
  ) values
    ('commission','VAR-NG-COMMISSION-CI','NG','NGN','any',2,10.00,'variant-ci-v1',now()-interval '1 day',v_admin,now()-interval '1 minute','variant-ci-commission-ng'),
    ('commission','VAR-KE-COMMISSION-CI','KE','KES','any',2,10.00,'variant-ci-v1',now()-interval '1 day',v_admin,now()-interval '1 minute','variant-ci-commission-ke');

  perform set_config('request.jwt.claim.sub',v_seller::text,true);
  perform set_config('request.jwt.claims',json_build_object('sub',v_seller,'role','authenticated')::text,true);
  perform public.accept_seller_fee_policy(v_store_id,(select id from private.commercial_fee_policies where policy_version='VAR-NG-COMMISSION-CI'));
  perform public.accept_seller_fee_policy(v_store_id,(select id from private.commercial_fee_policies where policy_version='VAR-KE-COMMISSION-CI'));
  perform set_config('request.jwt.claim.role','service_role',true);
  perform set_config('request.jwt.claims',json_build_object('sub',v_seller,'role','service_role')::text,true);

  v_checkout := public.create_order(
    v_buyer,
    jsonb_build_array(jsonb_build_object('id',v_product_id,'variant_id',v_variant_id,'qty',1)),
    'NG','bank',
    jsonb_build_object('name','CI buyer','phone','0000000000','city','Lagos','state','Lagos','street','CI address'),
    1,'NGN',0,null,0,null
  );
  v_order_id := v_checkout->>'id';

  if v_checkout->'items'->0->>'price' <> '100.51' then
    raise exception 'FAIL: NGN order JSON unit price did not preserve two-decimal precision; got %',
      v_checkout->'items'->0->>'price';
  end if;

  select oi.unit_price,oi.line_total,so.id
    into v_stored_unit_price,v_stored_line_total,v_seller_order_id
  from public.order_items oi
  join public.seller_orders so on so.id=oi.seller_order_id
  where oi.order_id=v_order_id and oi.variant_id=v_variant_id;

  if v_stored_unit_price <> 100.51 or v_stored_line_total <> 100.51 then
    raise exception 'FAIL: persisted NGN item precision mismatch (unit %, line %)',
      v_stored_unit_price,v_stored_line_total;
  end if;

  begin
    delete from public.product_variants where id=v_variant_id;
  exception when foreign_key_violation then
    v_delete_blocked := true;
  end;
  if not v_delete_blocked or not exists(select 1 from public.product_variants where id=v_variant_id) then
    raise exception 'FAIL: reserved variant deletion was not blocked';
  end if;

  perform private.cancel_so(v_seller_order_id,'Corrective regression cancellation',v_seller,'cancelled');
  select stock into v_restored_stock from public.product_variants where id=v_variant_id;
  if v_restored_stock <> 5 then
    raise exception 'FAIL: cancellation did not restore variant inventory after delete protection';
  end if;
  if not exists(select 1 from public.order_items where order_id=v_order_id and variant_id=v_variant_id and inventory_restored) then
    raise exception 'FAIL: cancellation did not mark the reservation restored';
  end if;

  -- Repeated cancellation must not restore the same reservation a second time.
  perform private.cancel_so(v_seller_order_id,'Repeated corrective regression cancellation',v_seller,'cancelled');
  select stock into v_restored_stock from public.product_variants where id=v_variant_id;
  if v_restored_stock <> 5 then
    raise exception 'FAIL: repeated cancellation restored variant inventory more than once; stock is %',v_restored_stock;
  end if;
  if not exists(select 1 from public.order_items where order_id=v_order_id and variant_id=v_variant_id and inventory_restored) then
    raise exception 'FAIL: repeated cancellation lost the restored reservation marker';
  end if;

  v_checkout_kes := public.create_order(
    v_buyer,
    jsonb_build_array(jsonb_build_object('id',v_product_id,'variant_id',v_variant_id,'qty',1)),
    'KE','bank',
    jsonb_build_object('name','CI buyer','phone','0000000000','city','Nairobi','state','Nairobi','street','CI address'),
    1,'KES',0,null,0,null
  );
  v_order_id_kes := v_checkout_kes->>'id';
  if v_checkout_kes->'items'->0->>'price' <> '100.51' then
    raise exception 'FAIL: KES order JSON unit price did not preserve two-decimal precision; got %',
      v_checkout_kes->'items'->0->>'price';
  end if;
  select oi.unit_price,oi.line_total,so.id
    into v_stored_unit_price_kes,v_stored_line_total_kes,v_seller_order_id_kes
  from public.order_items oi
  join public.seller_orders so on so.id=oi.seller_order_id
  where oi.order_id=v_order_id_kes and oi.variant_id=v_variant_id;
  if v_stored_unit_price_kes <> 100.51 or v_stored_line_total_kes <> 100.51 then
    raise exception 'FAIL: persisted KES item precision mismatch (unit %, line %)',
      v_stored_unit_price_kes,v_stored_line_total_kes;
  end if;
  perform private.cancel_so(v_seller_order_id_kes,'Corrective KES regression cancellation',v_seller,'cancelled');

  delete from public.product_variants where id=v_variant_id;
  if exists(select 1 from public.product_variants where id=v_variant_id) then
    raise exception 'FAIL: restored variant could not be deleted';
  end if;

  raise notice 'PASS: NGN/KES fractional unit-price precision and reserved-variant delete protection';
end
$$;

rollback;
