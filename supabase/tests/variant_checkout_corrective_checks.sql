-- Variant checkout corrective regression checks.
-- All fixtures and attempted inventory mutations are rolled back.
begin;

do $$
declare
  buyer uuid := gen_random_uuid();
  seller uuid := gen_random_uuid();
  store_id text := gen_random_uuid()::text;
  product_id text := gen_random_uuid()::text;
  variant_id uuid;
  checkout jsonb;
  order_id text;
  seller_order_id text;
  stored_unit_price numeric;
  stored_line_total numeric;
  restored_stock integer;
  delete_blocked boolean := false;
begin
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values
    (buyer,'authenticated','authenticated','variant-corrective-buyer-'||buyer||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (seller,'authenticated','authenticated','variant-corrective-seller-'||seller||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);

  insert into public.profiles(id,name,email,role)
  values
    (buyer,'Variant Corrective Buyer','variant-corrective-buyer-'||buyer||'@example.test','customer'),
    (seller,'Variant Corrective Seller','variant-corrective-seller-'||seller||'@example.test','merchant')
  on conflict(id) do update set name=excluded.name,email=excluded.email,role=excluded.role;

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(store_id,seller,'variant-corrective-'||seller,'Variant Corrective Store','approved','live','NG','Africa/Lagos');

  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(store_id,'plan-starter','trialing',now(),now()+interval '30 days');

  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(product_id,'Fractional Variant Product',(select id from public.collections order by id limit 1),
    1000,store_id,'published',product_id,10);

  insert into public.product_variants(product_id,store_id,sku,option_values,price,stock,track_stock,allow_backorder,active)
  values(product_id,store_id,'VAR-CORRECTIVE',jsonb_build_object('Size','M'),100.505,5,true,false,true)
  returning id into variant_id;

  checkout := public.create_order(
    buyer,
    jsonb_build_array(jsonb_build_object('id',product_id,'variant_id',variant_id,'qty',1)),
    'NG','bank',
    jsonb_build_object('name','CI buyer','phone','0000000000','city','Lagos','state','Lagos','street','CI address'),
    1,'NGN',0,null,0,null
  );
  order_id := checkout->>'id';

  if checkout->'items'->0->>'price' <> '100.51' then
    raise exception 'FAIL: NGN order JSON unit price did not preserve two-decimal precision; got %',
      checkout->'items'->0->>'price';
  end if;

  select oi.unit_price,oi.line_total,so.id
    into stored_unit_price,stored_line_total,seller_order_id
  from public.order_items oi
  join public.seller_orders so on so.id=oi.seller_order_id
  where oi.order_id=order_id and oi.variant_id=variant_id;

  if stored_unit_price <> 100.51 or stored_line_total <> 100.51 then
    raise exception 'FAIL: persisted NGN item precision mismatch (unit %, line %)',
      stored_unit_price,stored_line_total;
  end if;

  begin
    delete from public.product_variants where id=variant_id;
  exception when foreign_key_violation then
    delete_blocked := true;
  end;
  if not delete_blocked or not exists(select 1 from public.product_variants where id=variant_id) then
    raise exception 'FAIL: reserved variant deletion was not blocked';
  end if;

  perform private.cancel_so(seller_order_id,'Corrective regression cancellation',seller,'cancelled');
  select stock into restored_stock from public.product_variants where id=variant_id;
  if restored_stock <> 5 then
    raise exception 'FAIL: cancellation did not restore variant inventory after delete protection';
  end if;
  if not exists(select 1 from public.order_items where order_id=order_id and variant_id=variant_id and inventory_restored) then
    raise exception 'FAIL: cancellation did not mark the reservation restored';
  end if;

  delete from public.product_variants where id=variant_id;
  if exists(select 1 from public.product_variants where id=variant_id) then
    raise exception 'FAIL: restored variant could not be deleted';
  end if;

  raise notice 'PASS: NGN fractional unit-price precision and reserved-variant delete protection';
end
$$;

rollback;
