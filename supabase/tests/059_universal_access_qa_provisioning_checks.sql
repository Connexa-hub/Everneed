-- B1.5 QA provisioning boundary and audit regression checks.
begin;
do $$
declare
  v_fn oid;
  v_def text;
begin
  if to_regclass('public.access_role_assignment_audit') is null then
    raise exception 'FAIL: assignment audit table missing';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.access_role_assignment_audit'::regclass) then
    raise exception 'FAIL: assignment audit RLS is disabled';
  end if;
  if has_table_privilege('anon','public.access_role_assignment_audit','select')
    or has_table_privilege('authenticated','public.access_role_assignment_audit','select')
    or has_table_privilege('authenticated','public.access_role_assignment_audit','insert') then
    raise exception 'FAIL: assignment audit table exposed to client roles';
  end if;

  v_fn := to_regprocedure('private.provision_staging_qa_access()');
  if v_fn is null then raise exception 'FAIL: QA provisioning function missing'; end if;
  if not has_function_privilege('service_role',v_fn,'execute')
    or has_function_privilege('anon',v_fn,'execute')
    or has_function_privilege('authenticated',v_fn,'execute')
    or has_function_privilege('public',v_fn,'execute') then
    raise exception 'FAIL: QA provisioning function ACL is not service-role-only';
  end if;
  select pg_get_functiondef(v_fn) into v_def;
  if position('qa.admin01@everneed.test' in v_def)=0
    or position('qa.support01@everneed.test' in v_def)=0
    or position('qa.dispatch01@everneed.test' in v_def)=0
    or position('qa.logistics01@everneed.test' in v_def)=0 then
    raise exception 'FAIL: fixed QA allowlist incomplete';
  end if;
  if position('p_user_id' in v_def)>0 or position('p_role' in v_def)>0 then
    raise exception 'FAIL: provisioning function accepts caller-selected identity or role';
  end if;
  if position('2027-01-01' in v_def)=0 then
    raise exception 'FAIL: QA access expiry missing';
  end if;
  if not exists(select 1 from pg_trigger where tgname='access_role_assignment_audit_log' and not tgisinternal) then
    raise exception 'FAIL: assignment audit trigger missing';
  end if;
  raise notice 'PASS: B1.5 fixed QA allowlist, expiry, audit and service-role-only boundary';
end $$;
rollback;
