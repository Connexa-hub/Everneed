-- Everneed QA provisioning expiry guard (Claude B, PR #215 review 6580160704).
-- private.provision_staging_qa_access() hard-codes expires_at 2027-01-01 00:00 UTC.
-- After that instant every grant would violate access_role_assignments_check1
-- (expires_at > starts_at), which turned Database tests red on web-portal itself.
-- Safer route: the provisioner fails closed with a clear QA_ACCESS_EXPIRED error
-- and creates nothing. No silent extension, no weakening: extending disposable QA
-- access still needs a new owner-approved migration with a new expiry.
-- Function body is otherwise identical to 20261129140000 (B1.5). No staging write
-- is performed by this migration; it only replaces the function definition.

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
  -- Fail closed once the owner-approved QA window has lapsed: never create
  -- grants that expire at or before they start, and never silently extend.
  -- Extending QA access needs a new owner-approved migration with a new expiry.
  -- clock_timestamp(), not now(): now() is the transaction-start timestamp, so
  -- a transaction begun before expiry could call this after expiry and pass.
  if clock_timestamp() >= v_expires then
    raise exception 'QA_ACCESS_EXPIRED: disposable staging QA access expired 2027-01-01 UTC; owner-approved extension required' using errcode='P0001';
  end if;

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
  'One-time idempotent provisioning for fixed Everneed staging QA identities only. Service-role only; not a production staff provisioning API. Fails closed with QA_ACCESS_EXPIRED once the 2027-01-01 UTC expiry has passed.';
