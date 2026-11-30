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
  grantor_id uuid,
  actor_type text not null check (actor_type in ('user','system','unknown')),
  actor_source text not null,
  reason text not null,
  occurred_at timestamptz not null default now()
);

alter table public.access_role_assignment_audit enable row level security;
revoke all on public.access_role_assignment_audit from public, anon, authenticated, service_role;
-- UUID primary key: this table owns no sequence. Keep direct access closed even if
-- default privileges later change; SECURITY DEFINER trigger writes as its owner.

-- Transaction-scoped capability used only by the fixed SECURITY DEFINER provisioner.
-- Ordinary callers cannot create or forge a system actor context with custom GUCs.
create table if not exists private.access_role_audit_context (
  transaction_id bigint not null,
  backend_pid integer not null,
  actor_type text not null check (actor_type='system'),
  actor_source text not null,
  primary key (transaction_id,backend_pid)
);
revoke all on private.access_role_audit_context from public, anon, authenticated, service_role;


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
  v_row record;
  v_event text;
  v_actor_id uuid;
  v_actor_type text;
  v_actor_source text;
  v_system_source text;
begin
  if tg_op = 'DELETE' then
    v_row := old;
    v_event := 'revoked';
  else
    v_row := new;
    if tg_op = 'UPDATE' then
      if row(old.user_id,old.role_key,old.plane,old.scope_type,old.scope_id,old.granted_by,old.reason,old.starts_at,old.expires_at,old.revoked_at)
         is not distinct from
         row(new.user_id,new.role_key,new.plane,new.scope_type,new.scope_id,new.granted_by,new.reason,new.starts_at,new.expires_at,new.revoked_at) then
        return new;
      end if;
      if old.revoked_at is null and new.revoked_at is not null then
        v_event := 'revoked';
      else
        v_event := 'changed';
      end if;
    else
      v_event := 'granted';
    end if;
  end if;

  -- The only system attribution path is a transaction-local row inserted by the
  -- SECURITY DEFINER allowlist provisioner. Caller-settable custom GUCs are ignored.
  select c.actor_source into v_system_source
  from private.access_role_audit_context c
  where c.transaction_id=txid_current()
    and c.backend_pid=pg_backend_pid()
    and c.actor_type='system';

  v_actor_id := auth.uid();
  if v_system_source is not null then
    v_actor_type := 'system';
    v_actor_source := v_system_source;
    v_actor_id := null;
  elsif v_actor_id is not null then
    v_actor_type := 'user';
    v_actor_source := 'auth.uid()';
  else
    v_actor_type := 'unknown';
    v_actor_source := 'unattributed_database_session';
  end if;

  insert into public.access_role_assignment_audit(
    assignment_id,user_id,role_key,plane,scope_type,scope_id,event,
    actor_id,grantor_id,actor_type,actor_source,reason
  ) values (
    v_row.id,v_row.user_id,v_row.role_key,v_row.plane,v_row.scope_type,v_row.scope_id,v_event,
    v_actor_id,v_row.granted_by,v_actor_type,v_actor_source,coalesce(v_row.reason,'No reason supplied')
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.audit_access_role_assignment() from public, anon, authenticated, service_role;

create or replace function private.prevent_access_role_audit_mutation()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  raise exception 'ACCESS_ROLE_AUDIT_IMMUTABLE' using errcode='55000';
end;
$function$;
revoke all on function private.prevent_access_role_audit_mutation() from public, anon, authenticated, service_role;

drop trigger if exists access_role_assignment_audit_immutable on public.access_role_assignment_audit;
create trigger access_role_assignment_audit_immutable
before update or delete on public.access_role_assignment_audit
for each row execute function private.prevent_access_role_audit_mutation();

drop trigger if exists access_role_assignment_audit_log on public.access_role_assignments;
create trigger access_role_assignment_audit_log
after insert or update or delete on public.access_role_assignments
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
  insert into private.access_role_audit_context(transaction_id,backend_pid,actor_type,actor_source)
  values(txid_current(),pg_backend_pid(),'system','private.provision_staging_qa_access')
  on conflict (transaction_id,backend_pid) do update
    set actor_type='system',actor_source='private.provision_staging_qa_access';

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

  delete from private.access_role_audit_context
  where transaction_id=txid_current() and backend_pid=pg_backend_pid();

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
