-- V3 seller variant plan entitlement and active-cap regression.
-- All fixtures and entitlement changes are rolled back.
begin;
do $$
declare
  seller_user uuid := gen_random_uuid();
  admin_user uuid := gen_random_uuid();
  store_id_ text := gen_random_uuid()::text;
  product_id_ text := gen_random_uuid()::text;
  category_id text;
  feature_blocked boolean := false;
  inactive_insert_blocked boolean := false;
  edit_blocked boolean := false;
  reactivation_feature_blocked boolean := false;
  disabled_archive_variant uuid;
  cap_blocked boolean := false;
  restore_blocked boolean := false;
  archived_variant uuid;
  active_count integer;
  g integer;
begin
  if to_regprocedure('private.product_variant_guard()') is null then
    raise exception 'FAIL: product_variant_guard is missing';
  end if;

  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values(seller_user,'authenticated','authenticated','variant-cap-seller-'||seller_user||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
        (admin_user,'authenticated','authenticated','variant-cap-admin-'||admin_user||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);
  insert into public.profiles(id,name,email,role)
  values(seller_user,'Variant Cap Seller','variant-cap-seller-'||seller_user||'@example.test','merchant'),
        (admin_user,'Variant Cap Admin','variant-cap-admin-'||admin_user||'@example.test','admin')
  on conflict(id) do update set role=excluded.role,name=excluded.name,email=excluded.email;
  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(store_id_,seller_user,'variant-cap-'||seller_user,'Variant Cap Store','approved','live','NG','Africa/Lagos');
  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(store_id_,'plan-free','trialing',now(),now()+interval '30 days');
  select id into category_id from public.collections order by id limit 1;
  if category_id is null then raise exception 'FAIL: catalogue category fixture missing'; end if;

  perform set_config('request.jwt.claim.sub',seller_user::text,true);
  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(product_id_,'Variant cap product',category_id,1000,store_id_,'draft',product_id_,10);

  update public.seller_plan_entitlements set product_variants_enabled=false where plan_id='plan-free';
  begin
    insert into public.product_variants(product_id,option_values,price,active)
    values(product_id_,jsonb_build_object('Option','disabled-active'),1000,true);
  exception when raise_exception then
    if sqlerrm not ilike '%not enabled%' then raise; end if;
    feature_blocked:=true;
  end;
  if not feature_blocked then raise exception 'FAIL: seller inserted an active variant while plan feature was disabled'; end if;

  begin
    insert into public.product_variants(product_id,option_values,price,active)
    values(product_id_,jsonb_build_object('Option','disabled-archived'),1000,false);
  exception when raise_exception then
    if sqlerrm not ilike '%not enabled%' then raise; end if;
    inactive_insert_blocked:=true;
  end;
  if not inactive_insert_blocked then raise exception 'FAIL: seller inserted an inactive variant while plan feature was disabled'; end if;

  update public.seller_plan_entitlements set product_variants_enabled=true where plan_id='plan-free';
  insert into public.product_variants(product_id,sku,option_values,price,active)
  values(product_id_,'V3-DISABLED-ARCHIVE',jsonb_build_object('Option','archive-me'),1000,true)
  returning id into disabled_archive_variant;

  update public.seller_plan_entitlements set product_variants_enabled=false where plan_id='plan-free';
  begin
    update public.product_variants set price=1100 where id=disabled_archive_variant;
  exception when raise_exception then
    if sqlerrm not ilike '%not enabled%' then raise; end if;
    edit_blocked:=true;
  end;
  if not edit_blocked then raise exception 'FAIL: seller edited an existing variant while plan feature was disabled'; end if;

  -- Archiving remains permitted after a plan downgrade.
  update public.product_variants set active=false where id=disabled_archive_variant;
  if exists(select 1 from public.product_variants where id=disabled_archive_variant and active) then
    raise exception 'FAIL: seller could not archive an existing variant after plan downgrade';
  end if;

  -- Downgraded sellers may archive, but must not reactivate the archived row.
  begin
    update public.product_variants set active=true where id=disabled_archive_variant;
  exception when raise_exception then
    if sqlerrm not ilike '%not enabled%' then raise; end if;
    reactivation_feature_blocked:=true;
  end;
  if not reactivation_feature_blocked then
    raise exception 'FAIL: seller reactivated a variant while product_variants_enabled was false';
  end if;

  update public.seller_plan_entitlements set product_variants_enabled=true where plan_id='plan-free';

  for g in 1..60 loop
    insert into public.product_variants(product_id,sku,option_values,price,active)
    values(product_id_,'V3-'||g,jsonb_build_object('Option',g::text),1000,true);
  end loop;

  select id into archived_variant from public.product_variants where product_id=product_id_ and sku='V3-1';
  begin
    insert into public.product_variants(product_id,sku,option_values,price,active)
    values(product_id_,'V3-61',jsonb_build_object('Option','61'),1000,true);
  exception when raise_exception then
    if sqlerrm not ilike '%at most 60 active variants%' then raise; end if;
    cap_blocked:=true;
  end;
  if not cap_blocked then raise exception 'FAIL: seller exceeded the 60-active-variant cap'; end if;

  update public.product_variants set active=false where id=archived_variant;
  insert into public.product_variants(product_id,sku,option_values,price,active)
  values(product_id_,'V3-61',jsonb_build_object('Option','61'),1000,true);
  begin
    update public.product_variants set active=true where id=archived_variant;
  exception when raise_exception then
    if sqlerrm not ilike '%at most 60 active variants%' then raise; end if;
    restore_blocked:=true;
  end;
  if not restore_blocked then raise exception 'FAIL: seller reactivated a variant above the active cap'; end if;

  select count(*) into active_count from public.product_variants where product_id=product_id_ and active;
  if active_count <> 60 then raise exception 'FAIL: expected 60 active variants after archive/add, found %',active_count; end if;

  -- Admin override is intentional even when the seller plan flag is disabled.
  update public.seller_plan_entitlements set product_variants_enabled=false where plan_id='plan-free';
  perform set_config('request.jwt.claim.sub',admin_user::text,true);
  insert into public.product_variants(product_id,sku,option_values,price,active)
  values(product_id_,'V3-ADMIN',jsonb_build_object('Option','admin-override'),1000,true);

  raise notice 'PASS: plan flag, disabled-plan reactivation rejection, 60-active cap boundary, admin override';
end
$$;
rollback;
