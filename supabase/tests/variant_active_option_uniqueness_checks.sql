-- V2 active variant option-combination uniqueness regression.
-- All fixtures are rolled back; no staging data is touched by CI.
begin;
do $$
declare
  admin_user uuid := gen_random_uuid();
  seller_user uuid := gen_random_uuid();
  store_id_ text := gen_random_uuid()::text;
  product_a text := gen_random_uuid()::text;
  product_b text := gen_random_uuid()::text;
  category_id text;
  variant_id uuid;
  duplicate_blocked boolean := false;
  reactivation_blocked boolean := false;
begin
  if not exists (
    select 1 from pg_indexes
     where schemaname='public'
       and tablename='product_variants'
       and indexname='product_variants_active_product_options_key'
       and indexdef ilike 'CREATE UNIQUE INDEX%'
       and pg_get_expr((select i.indpred from pg_index i where i.indexrelid=to_regclass('public.product_variants_active_product_options_key')),(select i.indrelid from pg_index i where i.indexrelid=to_regclass('public.product_variants_active_product_options_key')))='active'
  ) then
    raise exception 'FAIL: active product/options unique index is missing';
  end if;

  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values(admin_user,'authenticated','authenticated','variant-unique-admin-'||admin_user||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
        (seller_user,'authenticated','authenticated','variant-unique-seller-'||seller_user||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);
  insert into public.profiles(id,name,email,role)
  values(admin_user,'Variant Unique Admin','variant-unique-admin-'||admin_user||'@example.test','admin'),
        (seller_user,'Variant Unique Seller','variant-unique-seller-'||seller_user||'@example.test','merchant')
  on conflict(id) do update set role=excluded.role,name=excluded.name,email=excluded.email;
  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(store_id_,seller_user,'variant-unique-'||seller_user,'Variant Unique Store','approved','live','NG','Africa/Lagos');
  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(store_id_,'plan-free','trialing',now(),now()+interval '30 days');
  select id into category_id from public.collections order by id limit 1;
  if category_id is null then raise exception 'FAIL: catalogue category fixture missing'; end if;

  perform set_config('request.jwt.claim.sub',admin_user::text,true);
  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(product_a,'Variant unique A',category_id,1000,store_id_,'draft',product_a,10),
        (product_b,'Variant unique B',category_id,1000,store_id_,'draft',product_b,10);

  insert into public.product_variants(product_id,sku,option_values,price,active)
  values(product_a,'VU-A1',jsonb_build_object('Colour','Red','Size','M'),1000,true)
  returning id into variant_id;

  begin
    -- Reversed key order is still the same JSONB object and must conflict.
    insert into public.product_variants(product_id,sku,option_values,price,active)
    values(product_a,'VU-A2',jsonb_build_object('Size','M','Colour','Red'),1000,true);
  exception when unique_violation then duplicate_blocked:=true;
  end;
  if not duplicate_blocked then raise exception 'FAIL: duplicate active option combination was accepted'; end if;

  -- Different combinations on the same product and the same combination on another product remain valid.
  insert into public.product_variants(product_id,sku,option_values,price,active)
  values(product_a,'VU-A3',jsonb_build_object('Colour','Red','Size','L'),1000,true),
        (product_b,'VU-B1',jsonb_build_object('Colour','Red','Size','M'),1000,true);

  insert into public.product_variants(product_id,sku,option_values,price,active)
  values(product_a,'VU-A4',jsonb_build_object('Colour','Red','Size','M'),1000,false);

  begin
    update public.product_variants set active=true where product_id=product_a and sku='VU-A4';
  exception when unique_violation then reactivation_blocked:=true;
  end;
  if not reactivation_blocked then raise exception 'FAIL: archived duplicate could be reactivated while its matching variant is active'; end if;

  update public.product_variants set active=false where id=variant_id;
  update public.product_variants set active=true where product_id=product_a and sku='VU-A4';
  if not exists(select 1 from public.product_variants where product_id=product_a and sku='VU-A4' and active) then
    raise exception 'FAIL: archived option combination could not be restored after the previous variant was archived';
  end if;

  raise notice 'PASS: active product/option uniqueness, JSONB key-order equivalence, archive and reactivation';
end
$$;
rollback;
