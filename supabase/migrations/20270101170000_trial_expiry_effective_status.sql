-- Slice C: trial / plan expiry enforcement.
-- Existing rule, unchanged: a trialing/active period is followed by a 3-day grace
-- period (past_due, store still live), then expired (store hidden, nothing deleted).
-- The defect was that expiry depended on public.expire_rentals() being scheduled:
-- stored status stayed 'trialing' past current_period_end and several guards,
-- entitlements, support tier and commission discount read the stored status (or
-- ignored dates entirely). This migration makes the *effective* status a pure
-- function of (status, current_period_end, grace_until, now) so every gate fails
-- closed at the right instant even if the scheduler has not run yet, and adds an
-- idempotent hourly pg_cron job that materialises transitions with audit +
-- seller notification. Migration file only: not applied to staging/production here.
begin;

-- ---------- effective-status helpers (single source of truth) ----------
-- Grace is capped at current_period_end + 3 days: a stored grace_until further
-- out (manual edit, older policy value) can never extend the approved 3 days.
create or replace function private.subscription_grace_until(p_period_end timestamptz, p_grace_until timestamptz)
returns timestamptz language sql immutable set search_path = '' as $$
  select case
    when p_period_end is null then null::timestamptz
    else least(coalesce(p_grace_until, p_period_end + interval '3 days'),
               p_period_end + interval '3 days')
  end
$$;

create or replace function private.subscription_effective_status(
  p_status text, p_period_end timestamptz, p_grace_until timestamptz,
  p_now timestamptz default pg_catalog.now())
returns text language sql stable set search_path = '' as $$
  select case pg_catalog.lower(coalesce(p_status, ''))
    when 'cancelled' then 'cancelled'
    when 'canceled' then 'cancelled'
    when 'expired' then 'expired'
    when 'past_due' then case
      when private.subscription_grace_until(p_period_end, p_grace_until) > p_now then 'past_due'
      else 'expired' end
    when 'trialing' then case
      when p_period_end > p_now then 'trialing'
      when private.subscription_grace_until(p_period_end, p_grace_until) > p_now then 'past_due'
      else 'expired' end
    when 'active' then case
      when p_period_end > p_now then 'active'
      when private.subscription_grace_until(p_period_end, p_grace_until) > p_now then 'past_due'
      else 'expired' end
    else 'expired'  -- unknown/missing status fails closed
  end
$$;

create or replace function private.subscription_is_live(p_effective_status text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p_effective_status, '') in ('trialing', 'active', 'past_due')
$$;

create or replace function private.store_subscription_effective_status(
  p_store text, p_now timestamptz default pg_catalog.now())
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select private.subscription_effective_status(ss.status, ss.current_period_end, ss.grace_until, p_now)
    from public.store_subscriptions ss where ss.store_id = p_store
  ), 'none')
$$;

-- Internal only: every caller below is SECURITY DEFINER (or a definer trigger),
-- so anon/authenticated/service_role need no direct execute grant.
revoke all on function private.subscription_grace_until(timestamptz, timestamptz) from public, anon, authenticated, service_role;
revoke all on function private.subscription_effective_status(text, timestamptz, timestamptz, timestamptz) from public, anon, authenticated, service_role;
revoke all on function private.subscription_is_live(text) from public, anon, authenticated, service_role;
revoke all on function private.store_subscription_effective_status(text, timestamptz) from public, anon, authenticated, service_role;

comment on function private.subscription_effective_status(text, timestamptz, timestamptz, timestamptz) is
  'Effective subscription status at p_now: trialing/active until current_period_end, past_due through the capped 3-day grace, then expired. Pure date logic; does not depend on expire_rentals() having run.';

-- Scheduler scan support (small table, but the hourly job should never seq-scan as it grows).
create index if not exists store_subscriptions_expiry_idx
  on public.store_subscriptions (status, current_period_end, grace_until)
  where status in ('trialing', 'active', 'past_due');

-- store_live: same approved/pause/official/activation/verification gate, effective status.
create or replace function private.store_live(p_store text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.stores s
    where s.id = p_store
      and s.status = 'approved'
      and (s.paused_until is null or s.paused_until <= pg_catalog.now())
      and (
        s.is_official
        or exists (
          select 1
          from public.store_subscriptions ss
          join public.seller_plan_entitlements e on e.plan_id = ss.plan_id
          where ss.store_id = s.id
            and s.activation_status = 'live'
            and private.store_verification_complete(s.id)
            and private.subscription_is_live(private.subscription_effective_status(ss.status, ss.current_period_end, ss.grace_until, pg_catalog.now()))
        )
      )
  )
$function$;

revoke all on function private.store_live(text) from public;
grant execute on function private.store_live(text) to anon, authenticated, service_role;

-- request_store_activation: effective status (a lapsed trial in grace may still activate; expired may not).
create or replace function public.request_store_activation(p_store text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare s record; sub record; ent record; missing text[]; has_rules boolean;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  perform private.throttle('request_store_activation',5,300);
  select * into s from public.stores where id=p_store and owner_id=auth.uid() for update;
  if not found then raise exception 'That is not your store.'; end if;
  if s.status <> 'approved' or not exists(select 1 from public.store_applications a where a.store_id=p_store and a.decision='approved') then
    return jsonb_build_object('activated',false,'reason_code','APPLICATION_NOT_APPROVED');
  end if;
  if s.activation_status='suspended' then
    return jsonb_build_object('activated',false,'reason_code','STORE_SUSPENDED');
  end if;
  select * into sub from public.store_subscriptions where store_id=p_store;
  if not found or sub.plan_id is null then
    return jsonb_build_object('activated',false,'reason_code','PLAN_NOT_SELECTED');
  end if;
  select * into ent from public.seller_plan_entitlements where plan_id=sub.plan_id;
  if not found or (not ent.active_products_unlimited and ent.active_product_limit is null)
     or (not ent.daily_new_products_unlimited and ent.daily_new_product_limit is null) then
    return jsonb_build_object('activated',false,'reason_code','PLAN_NOT_CONFIGURED');
  end if;
  if not private.subscription_is_live(private.subscription_effective_status(sub.status, sub.current_period_end, sub.grace_until, now())) then
    return jsonb_build_object('activated',false,'reason_code','SUBSCRIPTION_INACTIVE');
  end if;
  select exists(select 1 from public.seller_verification_rules r where r.country=s.country and r.enabled) into has_rules;
  if not has_rules then
    return jsonb_build_object('activated',false,'reason_code','REGIONAL_VERIFICATION_NOT_CONFIGURED');
  end if;
  select array_agg(r.check_type order by r.check_type) into missing
  from public.seller_verification_rules r
  where r.country=s.country and r.enabled and r.required
    and (r.requirement_scope in ('mandatory_compliance','unclassified')
      or (r.requirement_scope='commercial' and ent.verification_required_to_activate))
    and not exists(select 1 from public.store_verification_checks c where c.store_id=p_store
      and c.check_type=r.check_type and c.status='verified' and (c.expires_at is null or c.expires_at>now()));
  if coalesce(cardinality(missing),0)>0 then
    update public.stores set activation_status='verification_required' where id=p_store;
    perform private.queue_seller_verification_reminders(p_store,missing);
    return jsonb_build_object('activated',false,'missing_checks',to_jsonb(missing),
      'reason_code',case when exists(select 1 from public.seller_verification_rules r
        where r.country=s.country and r.check_type=any(missing) and r.requirement_scope='mandatory_compliance')
        then 'MANDATORY_COMPLIANCE_MISSING' else 'PLAN_VERIFICATION_REQUIRED' end,
      'activation_status','verification_required');
  end if;
  update public.stores set activation_status='live' where id=p_store;
  perform private.audit(auth.uid(),'store_activated','store',p_store,
    jsonb_build_object('activation_status',s.activation_status),
    jsonb_build_object('activation_status','live','plan_id',sub.plan_id));
  return jsonb_build_object('activated',true,'missing_checks','[]'::jsonb,'activation_status','live');
end $$;

revoke all on function public.request_store_activation(text) from public, anon;
grant execute on function public.request_store_activation(text) to authenticated;

-- my_store_entitlements: expose stored + effective status and grace end; 'configured' semantics unchanged.
create or replace function public.my_store_entitlements()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare s record; sub record; e record; active_used integer; daily_used integer; day_start timestamptz; eff text;
begin
  select * into s from public.stores where owner_id=auth.uid() order by created_at desc limit 1;
  if not found then return jsonb_build_object('configured',false,'reason_code','STORE_NOT_FOUND'); end if;
  select * into sub from public.store_subscriptions where store_id=s.id;
  if not found or sub.plan_id is null then return jsonb_build_object('configured',false,'reason_code','PLAN_NOT_SELECTED','effective_status',case when sub.store_id is null then 'none' else private.subscription_effective_status(sub.status,sub.current_period_end,sub.grace_until,now()) end,'subscription_live',false); end if;
  eff := private.subscription_effective_status(sub.status,sub.current_period_end,sub.grace_until,now());
  select * into e from public.seller_plan_entitlements where plan_id=sub.plan_id;
  if not found then return jsonb_build_object('configured',false,'reason_code','PLAN_NOT_CONFIGURED'); end if;
  select count(*) into active_used from public.products where store_id=s.id and status<>'archived';
  day_start := date_trunc('day',now() at time zone s.business_timezone) at time zone s.business_timezone;
  select count(*) into daily_used from public.seller_product_listing_events
    where store_id=s.id and created_at>=day_start and created_at<day_start+interval '1 day';
  return jsonb_build_object(
    'configured',((e.active_products_unlimited or e.active_product_limit is not null)
      and (e.daily_new_products_unlimited or e.daily_new_product_limit is not null)),
    'plan_id',sub.plan_id,
    'plan_name',(select name from public.store_plans where id=sub.plan_id),
    'active_products',active_used,
    'active_product_limit',e.active_product_limit,
    'active_products_unlimited',e.active_products_unlimited,
    'daily_new_products_used',daily_used,
    'daily_new_product_limit',e.daily_new_product_limit,
    'daily_new_products_unlimited',e.daily_new_products_unlimited,
    'verification_included',e.verification_included,
    'verification_required_to_activate',e.verification_required_to_activate,
    'business_timezone',s.business_timezone,
    'subscription_status',sub.status,
    'effective_status',eff,
    'subscription_live',private.subscription_is_live(eff),
    'current_period_end',sub.current_period_end,
    'grace_until',private.subscription_grace_until(sub.current_period_end,sub.grace_until)
  );
end $$;

revoke all on function public.my_store_entitlements() from public, anon;
grant execute on function public.my_store_entitlements() to authenticated;

-- seller_product_capabilities: plan features switch off when effectively expired/cancelled (grace keeps them).
create or replace function public.seller_product_capabilities(p_store text default null)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare s public.stores; e public.seller_plan_entitlements; plan_name text; eff text; live boolean;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  select * into s from public.stores where id=coalesce(p_store,(select id from public.stores where owner_id=auth.uid() order by created_at desc limit 1))
    and (owner_id=auth.uid() or public.is_admin());
  if not found then raise exception 'Store not found or access denied.'; end if;
  if public.is_admin() then
    return jsonb_build_object('store_id',s.id,'plan_id','admin_override','plan_name','Everneed Admin',
      'product_variants_enabled',true,'category_attributes_enabled',true,'bulk_tools_enabled',true,
      'csv_import_enabled',true,'csv_export_enabled',true,'analytics_level','advanced',
      'promotions_enabled',true,'inventory_alerts_enabled',true,'reports_export_enabled',true,'team_seats',null,
      'advanced_product_editor',true,'product_editor_mode','full','admin_override',true);
  end if;
  select ent.* into e from public.store_subscriptions ss join public.seller_plan_entitlements ent on ent.plan_id=ss.plan_id
    where ss.store_id=s.id;
  if not found then raise exception 'Seller plan is not configured.'; end if;
  eff := private.store_subscription_effective_status(s.id, now());
  live := private.subscription_is_live(eff);
  select name into plan_name from public.store_plans where id=e.plan_id;
  return jsonb_build_object('store_id',s.id,'plan_id',e.plan_id,'plan_name',plan_name,
    'product_variants_enabled',(live and e.product_variants_enabled),'category_attributes_enabled',(live and e.category_attributes_enabled),
    'bulk_tools_enabled',(live and e.bulk_tools_enabled),'csv_import_enabled',(live and e.csv_import_enabled),
    'csv_export_enabled',(live and e.csv_export_enabled),'analytics_level',case when live then e.analytics_level else 'none' end,
    'promotions_enabled',(live and e.promotions_enabled),'inventory_alerts_enabled',(live and e.inventory_alerts_enabled),
    'reports_export_enabled',(live and e.reports_export_enabled),'team_seats',e.team_seats,
    'advanced_product_editor',(live and e.advanced_product_editor),'product_editor_mode',case when live then e.product_editor_mode else 'guided' end,
    'effective_status',eff,'subscription_live',live,
    'admin_override',false);
end $$;

revoke all on function public.seller_product_capabilities(text) from public, anon;
grant execute on function public.seller_product_capabilities(text) to authenticated;

-- products_guard: quota logic unchanged, plus effective-expiry gate above.
create or replace function private.products_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare st text; trusted boolean; ent record; used integer; daily_used integer; day_start timestamptz; tz text; official boolean; eff text;
begin
  if new.store_id is null then new.store_id := (select id from public.stores where is_official limit 1); end if;
  if private.is_privileged() then return new; end if;
  select status,business_timezone,is_official into st,tz,official from public.stores where id=new.store_id for update;
  if not found then raise exception 'Store not found.'; end if;
  select e.*, ss.status as sub_status, ss.current_period_end as sub_period_end, ss.grace_until as sub_grace_until into ent from public.store_subscriptions ss
    join public.seller_plan_entitlements e on e.plan_id=ss.plan_id
    where ss.store_id=new.store_id;
  if not found then raise exception 'Your seller plan is not configured yet.'; end if;
  if not ent.active_products_unlimited and ent.active_product_limit is null then
    raise exception 'Your active-product limit has not been configured yet.';
  end if;
  if not ent.daily_new_products_unlimited and ent.daily_new_product_limit is null then
    raise exception 'Your daily listing limit has not been configured yet.';
  end if;
  eff := private.subscription_effective_status(ent.sub_status, ent.sub_period_end, ent.sub_grace_until, now());
  if not coalesce(official,false) and not private.subscription_is_live(eff) then
    -- Expired/cancelled: no new listings, no restore, no submit-for-review.
    -- Archiving and plain draft edits stay allowed so a seller can tidy up and prepare renewal.
    if tg_op='INSERT' then
      raise exception 'Your seller plan is not active. Renew your plan before adding products.';
    elsif (new.status='pending_review' and old.status is distinct from 'pending_review')
       or (old.status='published' and new.status='published'
           and (new.name is distinct from old.name or new.descr is distinct from old.descr
                or new.images is distinct from old.images or new.img is distinct from old.img)) then
      raise exception 'Your seller plan is not active. Renew your plan before submitting products for review.';
    elsif old.status='archived' and new.status<>'archived' then
      raise exception 'Your seller plan is not active. Renew your plan before restoring products.';
    end if;
  end if;
  if tg_op='INSERT' then
    if new.status not in ('draft','pending_review') then raise exception 'New products start as draft or pending review.'; end if;
    if not ent.active_products_unlimited then
      select count(*) into used from public.products where store_id=new.store_id and status<>'archived';
      if used>=ent.active_product_limit then
        raise exception 'Your plan allows % active products. Archive a product or upgrade your plan.',ent.active_product_limit;
      end if;
    end if;
    if not ent.daily_new_products_unlimited then
      day_start := date_trunc('day',now() at time zone tz) at time zone tz;
      select count(*) into daily_used from public.seller_product_listing_events
        where store_id=new.store_id and created_at>=day_start and created_at<day_start+interval '1 day';
      if daily_used>=ent.daily_new_product_limit then
        raise exception 'Your daily listing limit of % has been reached.',ent.daily_new_product_limit;
      end if;
    end if;
    insert into public.seller_product_listing_events(store_id,product_id) values(new.store_id,new.id);
  else
    if new.store_id is distinct from old.store_id then raise exception 'A product cannot move to another store.'; end if;
    if new.status='published' and old.status is distinct from 'published' then raise exception 'Only the EverNeed team publishes products.'; end if;
    if new.status='rejected' and old.status is distinct from 'rejected' then raise exception 'Only the EverNeed team rejects products.'; end if;
    if old.status='published' and new.status='published'
      and (new.name is distinct from old.name or new.descr is distinct from old.descr
        or new.images is distinct from old.images or new.img is distinct from old.img) then
      new.status:='pending_review';
    end if;
    if old.status='archived' and new.status<>'archived' and not ent.active_products_unlimited then
      select count(*) into used from public.products where store_id=new.store_id and status<>'archived';
      if used>=ent.active_product_limit then
        raise exception 'Your plan allows % active products. Archive a product or upgrade your plan.',ent.active_product_limit;
      end if;
    end if;
  end if;
  if new.status='pending_review' then
    if st is distinct from 'approved' then raise exception 'Your store must be approved before products go for review.'; end if;
    select sp.trusted into trusted from public.store_private sp where sp.store_id=new.store_id;
    if coalesce(trusted,false) and coalesce((select (data->>'auto_approve_trusted')::boolean from public.settings where id='policy'),false) then
      new.status:='published';
    end if;
  end if;
  return new;
end $$;

revoke all on function private.products_guard() from public, anon, authenticated;

-- product_variant_guard: archiving a variant stays allowed when expired; insert/edit/reactivate do not.
create or replace function private.product_variant_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent_store text;
  variants_enabled boolean;
  active_count integer;
  enforce_feature boolean := false;
  enforce_cap boolean := false;
begin
  select p.store_id into parent_store
    from public.products p
   where p.id = new.product_id
   for update;
  if not found then
    raise exception 'Product not found.';
  end if;

  if tg_op = 'INSERT' then
    new.store_id := parent_store;
  else
    if new.product_id is distinct from old.product_id then
      raise exception 'A variant cannot move to another product.';
    end if;
    new.store_id := old.store_id;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    if not private.owns_store(parent_store) then
      raise exception 'You cannot manage variants for this store.';
    end if;

    if tg_op = 'INSERT' then
      enforce_feature := true;
      enforce_cap := new.active;
    elsif tg_op = 'UPDATE' then
      -- A plan downgrade must stop edits/reactivation, but sellers may always
      -- archive an active variant so a plan change cannot strand live options.
      enforce_feature := not (old.active and not new.active);
      enforce_cap := not old.active and new.active;
    end if;

    if enforce_feature then
      if not coalesce((select s.is_official from public.stores s where s.id = parent_store), false)
         and not private.subscription_is_live(private.store_subscription_effective_status(parent_store, now())) then
        raise exception 'Your seller plan is not active. Renew your plan before changing product variants.';
      end if;
      select e.product_variants_enabled into variants_enabled
        from public.store_subscriptions ss
        join public.seller_plan_entitlements e on e.plan_id = ss.plan_id
       where ss.store_id = parent_store;

      if not found or not coalesce(variants_enabled, false) then
        raise exception 'Product variants are not enabled on your current plan.';
      end if;

      if enforce_cap then
        select count(*) into active_count
          from public.product_variants pv
         where pv.product_id = new.product_id
           and pv.active
           and (tg_op = 'INSERT' or pv.id <> new.id);

        if active_count >= 60 then
          raise exception 'A product can have at most 60 active variants. Archive a variant before adding or restoring another.';
        end if;
      end if;
    end if;
  end if;

  if new.stock < 0 and not new.allow_backorder then
    raise exception 'Stock cannot be negative unless backorders are enabled.';
  end if;
  new.updated_at := now();
  return new;
end
$$;

revoke all on function private.product_variant_guard() from public, anon, authenticated;

-- choose_plan: free plan switching only while the trial is effectively still running (not in grace/expired).
create or replace function public.choose_plan(p_plan text) returns void language plpgsql security definer set search_path = public as $$
declare st record; sub record;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  perform private.throttle('choose_plan', 20, 60);
  select * into st from public.stores where owner_id = auth.uid();
  if not found then raise exception 'You do not have a store yet.'; end if;
  if not exists (select 1 from public.store_plans where id = p_plan and active) then raise exception 'That plan is not available.'; end if;
  select * into sub from public.store_subscriptions where store_id = st.id for update;
  if not found then
    update public.store_applications set plan_id = p_plan where store_id = st.id and decision is null;
    return;
  end if;
  if private.subscription_effective_status(sub.status, sub.current_period_end, sub.grace_until, now()) <> 'trialing' then raise exception 'To change plan, pay for the new plan.'; end if;
  update public.store_subscriptions set plan_id = p_plan where id = sub.id;
  perform private.audit(auth.uid(), 'choose_plan', 'store', st.id, jsonb_build_object('plan', sub.plan_id), jsonb_build_object('plan', p_plan));
end $$;

revoke all on function public.choose_plan(text) from public, anon;
grant execute on function public.choose_plan(text) to authenticated;

-- support_tier: plan tier only while effectively live (grace included); expired falls back to 'none' SLA.
create or replace function public.support_tier(p_store text) returns text language sql stable security definer set search_path=public as $$
  select coalesce((select lower(pl.name) from public.store_subscriptions s join public.store_plans pl on pl.id=s.plan_id
    where s.store_id=p_store and private.subscription_is_live(private.subscription_effective_status(s.status, s.current_period_end, s.grace_until, now())) order by s.current_period_end desc nulls last limit 1),'none') $$;

revoke all on function public.support_tier(text) from public, anon, authenticated;

-- create_order: identical to 20261202015500 except the plan commission discount
-- now requires an effectively-live subscription (defence in depth; store_live
-- already blocks checkout for expired stores). Grace keeps the discount.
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
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Your cart is empty or too large.'; end if;
  if coalesce(p_k, 0) <= 0 or p_fee < 0 or p_discount_base < 0 then raise exception 'Invalid pricing.'; end if;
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
    select sp.commission_override into rate from public.store_private sp where sp.store_id = it->>'store_id';
    if (select is_official from public.stores where id = it->>'store_id') then rate := 0;
    else
      select data->'category_commission' into cat_rate from public.settings where id = 'policy';
      rate := coalesce(rate, nullif(cat_rate->>(it->>'col'), '')::numeric, private.pol('commission_pct', 10));
      select coalesce(max(pl.commission_discount), 0) into plan_disc from public.store_subscriptions ss join public.store_plans pl on pl.id = ss.plan_id where ss.store_id = it->>'store_id' and private.subscription_is_live(private.subscription_effective_status(ss.status, ss.current_period_end, ss.grace_until, now()));
      rate := greatest(rate - plan_disc, 0);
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

  select to_jsonb(o) into ord from public.orders o where o.id = oid;
  return ord;
end $$;

revoke all on function public.create_order(uuid, jsonb, text, text, jsonb, numeric, text, numeric, jsonb, numeric, text) from public, anon, authenticated;
grant execute on function public.create_order(uuid, jsonb, text, text, jsonb, numeric, text, numeric, jsonb, numeric, text) to service_role;

-- ---------- expire_rentals: materialise transitions, audit + notify ----------
-- Idempotent: only rows whose effective status differs from stored status move,
-- row-locked with SKIP LOCKED so overlapping runs cannot double-notify. A period
-- that ended more than 3 days ago goes straight to expired (no extra grace).
-- Official store and cancelled subscriptions are never touched; nothing is deleted.
create or replace function public.expire_rentals()
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n int := 0;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_kind text;
begin
  for r in
    with candidates as (
      select ss.id, ss.store_id, ss.status as old_status, ss.current_period_end,
             private.subscription_grace_until(ss.current_period_end, ss.grace_until) as grace_until,
             private.subscription_effective_status(ss.status, ss.current_period_end, ss.grace_until, v_now) as new_status,
             s.owner_id, s.business_timezone
        from public.store_subscriptions ss
        join public.stores s on s.id = ss.store_id
       where not s.is_official
         and ss.status in ('trialing', 'active', 'past_due')
         and private.subscription_effective_status(ss.status, ss.current_period_end, ss.grace_until, v_now) <> ss.status
       order by ss.current_period_end
       for update of ss skip locked
    ), updated as (
      update public.store_subscriptions ss
         set status = c.new_status, grace_until = c.grace_until
        from candidates c
       where ss.id = c.id and ss.status = c.old_status
      returning ss.store_id, c.old_status, ss.status as new_status,
                ss.current_period_end, ss.grace_until, c.owner_id, c.business_timezone
    )
    select * from updated
  loop
    n := n + 1;
    v_kind := case when r.new_status = 'past_due' then 'subscription_past_due' else 'subscription_expired' end;
    perform private.audit(null, v_kind, 'store', r.store_id,
      pg_catalog.jsonb_build_object('status', r.old_status, 'current_period_end', r.current_period_end),
      pg_catalog.jsonb_build_object('status', r.new_status, 'effective_status', r.new_status,
        'current_period_end', r.current_period_end, 'grace_until', r.grace_until, 'source', 'expire_rentals'));
    perform private.notify(r.owner_id, v_kind,
      case when r.new_status = 'past_due' then 'Your store plan period has ended' else 'Your store plan has expired' end,
      case when r.new_status = 'past_due'
        then 'Your store stays live during the 3-day grace period until '
             || pg_catalog.to_char(r.grace_until at time zone coalesce(r.business_timezone, 'UTC'), 'YYYY-MM-DD HH24:MI')
             || ' (' || coalesce(r.business_timezone, 'UTC') || '). Renew your plan before then to stay live.'
        else 'Your store is no longer live for shoppers. Renew your plan to reopen it. Your products and orders are kept.'
      end,
      pg_catalog.jsonb_build_object('store_id', r.store_id, 'effective_status', r.new_status,
        'current_period_end', r.current_period_end, 'grace_until', r.grace_until));
  end loop;
  return n;
end $$;

revoke all on function public.expire_rentals() from public, anon, authenticated;
grant execute on function public.expire_rentals() to service_role;

comment on function public.expire_rentals() is
  'Materialises trial/plan expiry: trialing/active past period end -> past_due (3-day grace) -> expired, with audit_log + seller notification per transition. Service-role/cron only; effective-status gates enforce expiry even between runs.';

-- ---------- hourly scheduler (pg_cron, idempotent, least privilege) ----------
-- Fixed literal command, no user input; the job runs as the migration owner and
-- expire_rentals() itself is service-role-only. No cron-schema grants are given
-- to anon/authenticated. If pg_cron is unavailable on the target (extension not
-- preloaded), the migration still applies and effective-status gates keep
-- enforcing expiry; ops must enable pg_cron and re-run this block so transitions
-- are materialised/notified hourly. Verify with:
--   select jobname, schedule, command, active from cron.job
--    where jobname = 'everneed-expire-rentals-hourly';
do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    begin
      execute 'create extension if not exists pg_cron with schema pg_catalog';
    exception when others then
      raise notice 'Slice C: pg_cron could not be created (%); enable pg_cron and re-run the scheduler block. Effective-status gates still enforce expiry.', sqlerrm;
    end;
  else
    raise notice 'Slice C: pg_cron is not available on this database; enable pg_cron and re-run the scheduler block. Effective-status gates still enforce expiry.';
  end if;
end $$;

do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron')
     and pg_catalog.to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname = 'everneed-expire-rentals-hourly';
    perform cron.schedule('everneed-expire-rentals-hourly', '7 * * * *', 'select public.expire_rentals()');
  else
    raise notice 'Slice C: pg_cron job not scheduled (extension absent); see scheduler comment above.';
  end if;
end $$;

commit;
