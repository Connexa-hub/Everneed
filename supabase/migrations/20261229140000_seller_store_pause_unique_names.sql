-- Seller store pause/resume and normalized global store-name uniqueness.
-- This is the pause/name slice only: no CX-01 or CX-04 privilege changes.
-- Existing owner_id uniqueness (one store per owner) is intentionally preserved.
begin;

alter table public.stores
  add column if not exists paused_until timestamptz;

create or replace function private.normalize_store_name()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.name := pg_catalog.btrim(
    pg_catalog.regexp_replace(new.name, '[[:space:]]+', ' ', 'g')
  );
  return new;
end
$function$;

drop trigger if exists stores_normalize_name_before_write on public.stores;
create trigger stores_normalize_name_before_write
before insert or update of name on public.stores
for each row execute function private.normalize_store_name();

revoke all on function private.normalize_store_name() from public, anon, authenticated;

-- The index uses the same trim/collapse normalization as the write trigger.
-- Existing collisions fail migration replay closed; no names are silently changed.
create unique index if not exists stores_normalized_name_unique
  on public.stores (
    pg_catalog.lower(
      pg_catalog.btrim(
        pg_catalog.regexp_replace(name, '[[:space:]]+', ' ', 'g')
      )
    )
  );

create index if not exists stores_paused_until_idx
  on public.stores (paused_until)
  where paused_until is not null;

-- Preserve the existing stores guard while preventing app callers from writing
-- paused_until directly. The SECURITY DEFINER pause RPC executes as its owner.
create or replace function private.stores_guard()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  base text;
  n integer := 0;
begin
  if tg_op = 'INSERT' then
    base := private.slugify(coalesce(new.slug, new.name));
    new.slug := base;
    while exists (select 1 from public.stores s where s.slug = new.slug) loop
      n := n + 1;
      new.slug := base || '-' || n;
    end loop;
    if not private.is_privileged() then
      if new.status not in ('draft', 'pending') then
        raise exception 'A new store starts as draft or pending.';
      end if;
      new.is_official := false;
      new.is_demo := false;
      new.approved_at := null;
      new.paused_until := null;
    end if;
    return new;
  end if;

  if not private.is_privileged() then
    if new.owner_id is distinct from old.owner_id
       or new.is_official is distinct from old.is_official
       or new.is_demo is distinct from old.is_demo
       or new.approved_at is distinct from old.approved_at
       or new.slug is distinct from old.slug
       or (new.paused_until is distinct from old.paused_until and current_user <> 'postgres') then
      raise exception 'That store field cannot be changed from the app.';
    end if;
    if new.status is distinct from old.status
       and not (old.status in ('draft', 'rejected') and new.status = 'pending') then
      raise exception 'Store status is changed by the EverNeed team.';
    end if;
  end if;
  return new;
end
$function$;

revoke all on function private.stores_guard() from public, anon, authenticated;

create or replace function public.seller_set_pause(p_paused_until timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_store_id text;
  v_timezone text;
  v_before jsonb;
  v_after jsonb;
  v_store_status text;
  v_is_official boolean;
  v_now timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Please sign in.';
  end if;

  -- owner_id is UNIQUE on public.stores: the authenticated owner can target
  -- only their own single store. Lock it before validating and changing pause.
  select s.id, s.business_timezone, s.status, s.is_official,
         pg_catalog.jsonb_build_object('paused_until', s.paused_until)
    into v_store_id, v_timezone, v_store_status, v_is_official, v_before
  from public.stores s
  where s.owner_id = auth.uid()
  for update;

  if not found then
    raise exception 'No seller store is associated with this account.';
  end if;

  if v_store_status is distinct from 'approved' or v_is_official is distinct from false then
    raise exception 'Only an approved non-official store can be paused.';
  end if;

  v_now := pg_catalog.clock_timestamp();
  if p_paused_until is not null
     and (p_paused_until <= v_now or p_paused_until > v_now + interval '90 days') then
    raise exception 'Pause expiry must be in the future and no more than 90 days away.';
  end if;

  update public.stores s
  set paused_until = p_paused_until
  where s.id = v_store_id
    and s.owner_id = auth.uid()
    and not s.is_official
  returning s.business_timezone into v_timezone;

  if not found then
    raise exception 'Store pause permission denied.';
  end if;

  v_after := pg_catalog.jsonb_build_object(
    'paused_until', p_paused_until,
    'is_paused', p_paused_until is not null and p_paused_until > v_now
  );

  perform private.audit(
    auth.uid(),
    case when p_paused_until is null then 'seller_store_resume' else 'seller_store_pause' end,
    'store',
    v_store_id,
    v_before,
    v_after
  );

  return pg_catalog.jsonb_build_object(
    'store_id', v_store_id,
    'paused_until', p_paused_until,
    'business_timezone', v_timezone,
    'is_paused', p_paused_until is not null and p_paused_until > v_now
  );
end
$function$;

revoke all on function public.seller_set_pause(timestamptz) from public, anon;
grant execute on function public.seller_set_pause(timestamptz) to authenticated;

-- Preserve the existing approved/official/subscription/verification gate, adding
-- pause expiry as an independent condition. create_order and public read policies
-- already call this function; no existing order is rewritten.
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
            and (
              (ss.status in ('trialing', 'active') and ss.current_period_end > pg_catalog.now())
              or (ss.status = 'past_due' and ss.grace_until > pg_catalog.now())
            )
        )
      )
  )
$function$;

-- Record seller-visible store-name changes without introducing an approval gate.
create or replace function private.audit_store_name_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.name is distinct from old.name then
    perform private.audit(
      auth.uid(),
      'store_name_rename',
      'store',
      new.id,
      pg_catalog.jsonb_build_object('name', old.name),
      pg_catalog.jsonb_build_object('name', new.name)
    );
  end if;
  return new;
end
$function$;

revoke all on function private.audit_store_name_change() from public, anon, authenticated;
drop trigger if exists stores_name_audit_after_update on public.stores;
create trigger stores_name_audit_after_update
after update of name on public.stores
for each row execute function private.audit_store_name_change();

comment on column public.stores.paused_until is
  'Owner-controlled pause expiry. NULL means unpaused; business_timezone is used for display/input.';
comment on function public.seller_set_pause(timestamptz) is
  'Owner-only pause/resume. NULL resumes; expiry must be within 90 days. Hides store and blocks new checkout without changing existing orders.';

commit;
