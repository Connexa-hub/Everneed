-- Slice C trial/plan expiry regression.
-- Effective status must enforce the existing 3-day grace even when stored status
-- still says trialing/active and expire_rentals() has not run. All fixtures roll back.
begin;

do $test$
declare
  v_now timestamptz := timestamptz '2027-01-10 12:00:00+00';
  owner_id uuid := gen_random_uuid();
  grace_owner uuid := gen_random_uuid();
  direct_owner uuid := gen_random_uuid();
  pastdue_owner uuid := gen_random_uuid();
  cancelled_owner uuid := gen_random_uuid();
  future_owner uuid := gen_random_uuid();
  main_store_id text := gen_random_uuid()::text;
  grace_store text := gen_random_uuid()::text;
  direct_store text := gen_random_uuid()::text;
  pastdue_store text := gen_random_uuid()::text;
  cancelled_store text := gen_random_uuid()::text;
  future_store text := gen_random_uuid()::text;
  product_id text := gen_random_uuid()::text;
  blocked_product text := gen_random_uuid()::text;
  variant_id uuid;
  category_id text;
  ent jsonb;
  cap jsonb;
  err text;
  n int;
  audit_before int;
begin
  -- ---------- pure effective-status matrix ----------
  if private.subscription_effective_status('trialing', v_now + interval '1 day', null, v_now) <> 'trialing' then
    raise exception 'FAIL: trialing before period end';
  end if;
  if private.subscription_effective_status('trialing', v_now - interval '1 day', null, v_now) <> 'past_due' then
    raise exception 'FAIL: trialing 1d past end must be past_due (grace)';
  end if;
  if private.subscription_effective_status('trialing', v_now - interval '4 days', null, v_now) <> 'expired' then
    raise exception 'FAIL: trialing 4d past end must be expired';
  end if;
  if private.subscription_effective_status('active', v_now - interval '2 days', null, v_now) <> 'past_due' then
    raise exception 'FAIL: active in grace must be past_due';
  end if;
  if private.subscription_effective_status('past_due', v_now - interval '4 days', v_now + interval '30 days', v_now) <> 'expired' then
    raise exception 'FAIL: grace_until beyond period+3d must be capped';
  end if;
  if private.subscription_grace_until(v_now - interval '4 days', v_now + interval '30 days') <> v_now - interval '1 day' then
    raise exception 'FAIL: grace cap must be period end + 3 days';
  end if;
  if private.subscription_grace_until(null, v_now + interval '30 days') is not null
     or private.subscription_effective_status('trialing', null, v_now + interval '30 days', v_now) <> 'expired'
     or private.subscription_effective_status('active', null, v_now + interval '30 days', v_now) <> 'expired'
     or private.subscription_effective_status('past_due', null, v_now + interval '30 days', v_now) <> 'expired' then
    raise exception 'FAIL: null period end with future grace_until must fail closed';
  end if;
  if private.subscription_effective_status('cancelled', v_now + interval '1 day', null, v_now) <> 'cancelled'
     or private.subscription_effective_status('nonsense', v_now + interval '1 day', null, v_now) <> 'expired'
     or private.subscription_effective_status('trialing', null, null, v_now) <> 'expired' then
    raise exception 'FAIL: cancelled/unknown/null must fail closed';
  end if;
  if not private.subscription_is_live('past_due') or private.subscription_is_live('expired') then
    raise exception 'FAIL: is_live must include grace and exclude expired';
  end if;

  -- ---------- ACL: scheduler + helpers are not client-callable ----------
  if has_function_privilege('anon', 'public.expire_rentals()', 'execute')
     or has_function_privilege('authenticated', 'public.expire_rentals()', 'execute')
     or not has_function_privilege('service_role', 'public.expire_rentals()', 'execute') then
    raise exception 'FAIL: expire_rentals must be service-role only';
  end if;
  if has_function_privilege('authenticated', 'private.subscription_effective_status(text,timestamptz,timestamptz,timestamptz)', 'execute')
     or has_function_privilege('anon', 'private.store_subscription_effective_status(text,timestamptz)', 'execute') then
    raise exception 'FAIL: effective-status helpers must not be client-callable';
  end if;

  -- Commission discount in create_order must require an effectively-live plan.
  if pg_get_functiondef('public.create_order(uuid,jsonb,text,text,jsonb,numeric,text,numeric,jsonb,numeric,text)'::regprocedure)
       not like '%commission_discount%subscription_effective_status%' then
    raise exception 'FAIL: create_order commission discount ignores expiry';
  end if;

  -- ---------- fixtures ----------
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  select u, 'authenticated','authenticated','trial-expiry-'||u||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false
    from unnest(array[owner_id,grace_owner,direct_owner,pastdue_owner,cancelled_owner,future_owner]) u;
  update public.profiles set role='merchant'
   where id in (owner_id,grace_owner,direct_owner,pastdue_owner,cancelled_owner,future_owner);

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone) values
    (main_store_id,owner_id,'trial-expiry-'||owner_id,'Trial Expiry Store','approved','live','NG','Africa/Lagos'),
    (grace_store,grace_owner,'trial-grace-'||grace_owner,'Trial Grace Store','approved','live','NG','Africa/Lagos'),
    (direct_store,direct_owner,'trial-direct-'||direct_owner,'Trial Direct Store','approved','live','NG','Africa/Lagos'),
    (pastdue_store,pastdue_owner,'trial-pastdue-'||pastdue_owner,'Trial Pastdue Store','approved','live','NG','Africa/Lagos'),
    (cancelled_store,cancelled_owner,'trial-cancelled-'||cancelled_owner,'Trial Cancelled Store','approved','live','NG','Africa/Lagos'),
    (future_store,future_owner,'trial-future-'||future_owner,'Trial Future Store','approved','live','NG','Africa/Lagos');

  insert into public.store_verification_checks(store_id,check_type,status,provider,reviewed_at)
  select main_store_id, c, 'verified','ci-fixture', now()
    from unnest(array['phone','identity','face_liveness','business_address']) c;

  select id into category_id from public.collections order by id limit 1;
  if category_id is null then raise exception 'FAIL: catalogue category fixture missing'; end if;

  -- Main store: stored trialing, period ended 1 day ago -> effective past_due, still live.
  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(main_store_id,'plan-growth','trialing',now()-interval '31 days',now()-interval '1 day');

  perform set_config('request.jwt.claims',
    json_build_object('sub',owner_id,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  perform set_config('request.jwt.claim.role','authenticated',true);

  if not private.store_live(main_store_id) then
    raise exception 'FAIL: store in 3-day grace must stay live';
  end if;
  if public.support_tier(main_store_id) <> 'growth' then
    raise exception 'FAIL: support tier must keep plan tier during grace, got %', public.support_tier(main_store_id);
  end if;
  ent := public.my_store_entitlements();
  if ent->>'effective_status' <> 'past_due' or (ent->>'subscription_live')::boolean is not true
     or ent->>'subscription_status' <> 'trialing' or ent->>'grace_until' is null then
    raise exception 'FAIL: entitlements must expose effective past_due during grace: %', ent;
  end if;

  -- Free plan switching ends with the trial, not with grace.
  begin
    perform public.choose_plan('plan-starter');
    raise exception 'FAIL: choose_plan allowed during grace';
  exception when others then
    if sqlerrm not like '%pay for the new plan%' then raise; end if;
  end;

  -- Product + variant creation still allowed during grace.
  insert into public.products(id,name,col,price,store_id,status,slug,stock)
  values(product_id,'Grace Product',category_id,1000,main_store_id,'draft',product_id,10);
  insert into public.product_variants(product_id,option_values,price,active)
  values(product_id,jsonb_build_object('Option','grace'),1000,true) returning id into variant_id;

  -- Move main store past grace: stored status still trialing, effective expired.
  update public.store_subscriptions
     set current_period_end = now() - interval '4 days', grace_until = null
   where store_id = main_store_id;

  if private.store_live(main_store_id) then
    raise exception 'FAIL: expired store must not be live even though stored status is trialing';
  end if;
  if public.support_tier(main_store_id) <> 'none' then
    raise exception 'FAIL: support tier must fall back to none when expired';
  end if;
  ent := public.my_store_entitlements();
  if ent->>'effective_status' <> 'expired' or (ent->>'subscription_live')::boolean is not false then
    raise exception 'FAIL: entitlements must expose effective expired: %', ent;
  end if;
  cap := public.seller_product_capabilities(main_store_id);
  if cap->>'effective_status' <> 'expired' or (cap->>'product_variants_enabled')::boolean is not false then
    raise exception 'FAIL: capabilities must switch plan features off when expired: %', cap;
  end if;

  begin
    insert into public.products(id,name,col,price,store_id,status,slug,stock)
    values(blocked_product,'Expired Product',category_id,1000,main_store_id,'draft',blocked_product,10);
    raise exception 'FAIL: expired seller inserted a product';
  exception when others then
    if sqlerrm not like '%seller plan is not active%' then raise; end if;
  end;

  begin
    insert into public.product_variants(product_id,option_values,price,active)
    values(product_id,jsonb_build_object('Option','expired'),1000,true);
    raise exception 'FAIL: expired seller inserted a variant';
  exception when others then
    if sqlerrm not like '%seller plan is not active%' then raise; end if;
  end;

  -- Archiving stays allowed so expiry cannot strand live catalogue rows.
  update public.product_variants set active=false where id=variant_id;
  update public.products set status='archived' where id=product_id;
  if (select status from public.products where id=product_id) <> 'archived' then
    raise exception 'FAIL: expired seller must still be able to archive a product';
  end if;

  -- Official store stays live regardless of subscription dates.
  if exists (select 1 from public.stores where id='everneed-official') and not private.store_live('everneed-official') then
    raise exception 'FAIL: official store must remain live';
  end if;

  -- ---------- expire_rentals transitions + audit/notification + idempotence ----------
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claim.role','service_role',true);

  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end,grace_until) values
    (grace_store,'plan-growth','trialing',now()-interval '31 days',now()-interval '1 day',null),
    (direct_store,'plan-growth','active',now()-interval '34 days',now()-interval '4 days',null),
    (pastdue_store,'plan-growth','past_due',now()-interval '34 days',now()-interval '4 days',now()-interval '1 day'),
    (cancelled_store,'plan-growth','cancelled',now()-interval '40 days',now()-interval '10 days',null),
    (future_store,'plan-growth','trialing',now(),now()+interval '10 days',null);
  -- Official subscription past its period must be skipped by the scheduler.
  update public.store_subscriptions
     set status='trialing', current_period_end=now()-interval '10 days', grace_until=null
   where store_id='everneed-official';

  n := public.expire_rentals();
  if n < 3 then raise exception 'FAIL: expire_rentals transitioned only % rows', n; end if;

  if (select status from public.store_subscriptions where store_id=grace_store) <> 'past_due'
     or (select grace_until from public.store_subscriptions where store_id=grace_store)
        <> (select current_period_end + interval '3 days' from public.store_subscriptions where store_id=grace_store) then
    raise exception 'FAIL: trialing 1d past end must become past_due with grace = period+3d';
  end if;
  if (select status from public.store_subscriptions where store_id=direct_store) <> 'expired' then
    raise exception 'FAIL: active 4d past end must go straight to expired';
  end if;
  if (select status from public.store_subscriptions where store_id=pastdue_store) <> 'expired' then
    raise exception 'FAIL: past_due past grace must become expired';
  end if;
  if (select status from public.store_subscriptions where store_id=cancelled_store) <> 'cancelled'
     or (select status from public.store_subscriptions where store_id=future_store) <> 'trialing'
     or (select status from public.store_subscriptions where store_id='everneed-official') <> 'trialing' then
    raise exception 'FAIL: cancelled/future/official subscriptions must be untouched';
  end if;

  if (select count(*) from public.audit_log
       where target_type='store' and target_id=grace_store and action='subscription_past_due') <> 1
     or (select count(*) from public.audit_log
       where target_type='store' and target_id in (direct_store,pastdue_store) and action='subscription_expired') <> 2 then
    raise exception 'FAIL: each transition must write exactly one audit row';
  end if;
  if (select count(*) from public.notifications
       where user_id=grace_owner and kind='subscription_past_due' and data->>'store_id'=grace_store) <> 1
     or (select count(*) from public.notifications
       where user_id in (direct_owner,pastdue_owner) and kind='subscription_expired') <> 2 then
    raise exception 'FAIL: each transition must notify the store owner exactly once';
  end if;

  select count(*) into audit_before from public.audit_log
   where target_type='store' and target_id in (grace_store,direct_store,pastdue_store)
     and action in ('subscription_past_due','subscription_expired');
  perform public.expire_rentals();
  if (select count(*) from public.audit_log
       where target_type='store' and target_id in (grace_store,direct_store,pastdue_store)
         and action in ('subscription_past_due','subscription_expired')) <> audit_before then
    raise exception 'FAIL: second expire_rentals run must be a no-op for transitioned stores';
  end if;

  -- Scheduler: when pg_cron is installed the hourly job must exist exactly as specified.
  if exists (select 1 from pg_extension where extname='pg_cron') then
    if not exists (select 1 from cron.job
                    where jobname='everneed-expire-rentals-hourly'
                      and schedule='7 * * * *' and active
                      and command like '%expire_rentals%') then
      raise exception 'FAIL: hourly pg_cron expire_rentals job missing or wrong';
    end if;
  else
    raise notice 'pg_cron not installed in this database; scheduler job assertion skipped (effective-status gates still enforced)';
  end if;

  raise notice 'trial expiry effective-status checks passed';
end
$test$;

rollback;
