-- Forward-only correction for the fixed disposable staging QA grant expiry.
-- This changes only the expiry literal and matching reason text in the existing
-- service-role-only fixed-allowlist provisioner. It does not provision on replay.
-- Applied to staging: NO. Not part of the B1/B1.5 exact batch.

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
  v_expires timestamptz := timestamptz '2027-04-01 00:00:00+00';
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
      (v_admin,'platform_operations','platform','platform',null,null,'Owner-approved disposable staging QA admin access; expires 2027-04-01 UTC',v_expires),
      (v_admin,'platform_reviewer','platform','platform',null,null,'Owner-approved disposable staging QA reviewer access; expires 2027-04-01 UTC',v_expires)
    on conflict do nothing;
    get diagnostics v_count = row_count;
  end if;

  if v_support is not null then
    insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason,expires_at)
    values(v_support,'platform_support','platform','platform',null,null,'Owner-approved disposable staging QA support access; expires 2027-04-01 UTC',v_expires)
    on conflict do nothing;
    v_count := v_count + case when found then 1 else 0 end;
  end if;

  if v_dispatch is not null then
    insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason,expires_at)
    values(v_dispatch,'platform_dispatcher','platform','platform',null,null,'Owner-approved disposable staging QA dispatch access; expires 2027-04-01 UTC',v_expires)
    on conflict do nothing;
    v_count := v_count + case when found then 1 else 0 end;
  end if;

  if v_logistics is not null then
    insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason,expires_at)
    values(v_logistics,'platform_logistics_supervisor','platform','platform',null,null,'Owner-approved disposable staging QA logistics access; expires 2027-04-01 UTC',v_expires)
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
