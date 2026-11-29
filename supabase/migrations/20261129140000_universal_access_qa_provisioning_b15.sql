-- Everneed Universal Access B1.5 — audited, service-role-only staging QA provisioning.
-- This does not grant access on migration replay. It exposes one fixed allowlist operation
-- for the eight disposable QA identities created by .qa/create-staging-qa-users.sh.
-- Never use this as a production staff-provisioning workflow.

create table if not exists public.access_role_assignment_audit (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  user_id uuid not null,
  role_key text not null,
  plane text not null,
  scope_type text not null,
  scope_id text,
  event text not null check (event in ('granted','revoked','changed')),
  actor_id uuid,
  reason text not null,
  occurred_at timestamptz not null default now()
);

alter table public.access_role_assignment_audit enable row level security;
revoke all on public.access_role_assignment_audit from public, anon, authenticated;

create unique index if not exists access_role_assignments_one_live_role_scope
  on public.access_role_assignments(user_id, role_key, plane, scope_type, coalesce(scope_id,''))
  where revoked_at is null;

create or replace function private.audit_access_role_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_event text;
begin
  if tg_op = 'INSERT' then
    v_event := 'granted';
  elsif old.revoked_at is null and new.revoked_at is not null then
    v_event := 'revoked';
  else
    v_event := 'changed';
  end if;

  insert into public.access_role_assignment_audit(
    assignment_id,user_id,role_key,plane,scope_type,scope_id,event,actor_id,reason
  ) values (
    new.id,new.user_id,new.role_key,new.plane,new.scope_type,new.scope_id,
    v_event,new.granted_by,coalesce(new.reason,'No reason supplied')
  );
  return new;
end;
$function$;

revoke all on function private.audit_access_role_assignment() from public, anon, authenticated;
drop trigger if exists access_role_assignment_audit_log on public.access_role_assignments;
create trigger access_role_assignment_audit_log
after insert or update on public.access_role_assignments
for each row execute function private.audit_access_role_assignment();

-- Fixed QA-only allowlist. The function accepts no caller-supplied user IDs, roles or scopes.
-- Store sellers receive store-owner context only when they create/own a real test store;
-- store ownership is derived from stores.owner_id by my_access(), not self-assigned here.
create or replace function private.provision_staging_qa_access()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin uuid;
  v_support uuid;
  v_dispatch uuid;
  v_logistics uuid;
  v_count integer := 0;
  v_identity_count integer := 0;
  v_expires timestamptz := timestamptz '2027-01-01 00:00:00+00';
begin
  select id into v_admin from auth.users where lower(email)='qa.admin01@everneed.test';
  select id into v_support from auth.users where lower(email)='qa.support01@everneed.test';
  select id into v_dispatch from auth.users where lower(email)='qa.dispatch01@everneed.test';
  select id into v_logistics from auth.users where lower(email)='qa.logistics01@everneed.test';

  select count(*) into v_identity_count from auth.users
  where lower(email) in ('qa.admin01@everneed.test','qa.support01@everneed.test','qa.dispatch01@everneed.test','qa.logistics01@everneed.test');
  if v_identity_count <> 4 then
    raise exception 'QA_ACCESS_IDENTITY_SET_INCOMPLETE' using errcode='P0001';
  end if;

  if v_admin is not null then
    insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason,expires_at)
    values
      (v_admin,'platform_operations','platform','platform',null,null,'Owner-approved disposable staging QA admin access; expires 2027-01-01 UTC',v_expires),
      (v_admin,'platform_reviewer','platform','platform',null,null,'Owner-approved disposable staging QA reviewer access; expires 2027-01-01 UTC',v_expires)
    on conflict do nothing;
    get diagnostics v_count = row_count;
  end if;

  if v_support is not null then
    insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason,expires_at)
    values(v_support,'platform_support','platform','platform',null,null,'Owner-approved disposable staging QA support access; expires 2027-01-01 UTC',v_expires)
    on conflict do nothing;
    v_count := v_count + case when found then 1 else 0 end;
  end if;

  if v_dispatch is not null then
    insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason,expires_at)
    values(v_dispatch,'platform_dispatcher','platform','platform',null,null,'Owner-approved disposable staging QA dispatch access; expires 2027-01-01 UTC',v_expires)
    on conflict do nothing;
    v_count := v_count + case when found then 1 else 0 end;
  end if;

  if v_logistics is not null then
    insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason,expires_at)
    values(v_logistics,'platform_logistics_supervisor','platform','platform',null,null,'Owner-approved disposable staging QA logistics access; expires 2027-01-01 UTC',v_expires)
    on conflict do nothing;
    v_count := v_count + case when found then 1 else 0 end;
  end if;

  return jsonb_build_object(
    'status','ok',
    'newly_provisioned',v_count,
    'expires_at',v_expires,
    'note','Buyer accounts remain customers; seller accounts receive store context only through actual store ownership.'
  );
end;
$function$;

revoke all on function private.provision_staging_qa_access() from public, anon, authenticated;
grant execute on function private.provision_staging_qa_access() to service_role;

comment on function private.provision_staging_qa_access() is
  'One-time idempotent provisioning for fixed Everneed staging QA identities only. Service-role only; not a production staff provisioning API.';
