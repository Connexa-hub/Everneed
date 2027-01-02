-- B1.5 QA provisioning boundary and behavioral audit regression checks.
-- Entire fixture and all assertions are rolled back; no staging writes are performed.
begin;

do $$
declare
  v_fn oid;
  v_def text;
  v_user uuid := gen_random_uuid();
  v_grantor uuid := gen_random_uuid();
  v_assignment uuid;
  v_audit_count integer;
  v_before integer;
  v_after integer;
  v_failed boolean := false;
  v_first_count integer;
  v_second_count integer;
  v_qa_assignments integer;
  v_qa_audit_events integer;
  v_result jsonb;
  v_cross_def text;
  v_err text;
begin
  if to_regclass('public.access_role_assignment_audit') is null then
    raise exception 'FAIL: assignment audit table missing';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.access_role_assignment_audit'::regclass) then
    raise exception 'FAIL: assignment audit RLS is disabled';
  end if;

  if has_table_privilege('anon','public.access_role_assignment_audit','select')
    or has_table_privilege('authenticated','public.access_role_assignment_audit','select')
    or has_table_privilege('authenticated','public.access_role_assignment_audit','insert')
    or has_table_privilege('service_role','public.access_role_assignment_audit','select')
    or has_table_privilege('service_role','public.access_role_assignment_audit','insert')
    or has_table_privilege('service_role','public.access_role_assignment_audit','update')
    or has_table_privilege('service_role','public.access_role_assignment_audit','delete')
    or has_table_privilege('service_role','public.access_role_assignment_audit','truncate') then
    raise exception 'FAIL: audit table has an unauthorized direct table privilege';
  end if;
  if has_table_privilege('service_role','private.access_role_audit_context','select')
    or has_table_privilege('service_role','private.access_role_audit_context','insert')
    or has_table_privilege('service_role','private.access_role_audit_context','update')
    or has_table_privilege('service_role','private.access_role_audit_context','delete') then
    raise exception 'FAIL: service_role can forge/read the private system-actor capability';
  end if;

  if not exists (
    select 1
    from pg_proc p
    where p.oid=to_regprocedure('private.audit_access_role_assignment()')
      and p.prosecdef
      and has_table_privilege(p.proowner,'public.access_role_assignment_audit','insert')
      and (select rolname from pg_roles where oid=p.proowner) <> 'service_role'
  ) then
    raise exception 'FAIL: SECURITY DEFINER audit trigger owner cannot write audit rows independently of service_role';
  end if;

  if exists (
    select 1
    from pg_class s
    join pg_depend d on d.objid=s.oid and d.refobjid='public.access_role_assignment_audit'::regclass
    where s.relkind='S'
      and (has_sequence_privilege('service_role',s.oid,'usage')
        or has_sequence_privilege('service_role',s.oid,'select')
        or has_sequence_privilege('service_role',s.oid,'update'))
  ) then
    raise exception 'FAIL: service_role has privileges on an audit-owned sequence';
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
  if position('QA_ACCESS_EXPIRED' in v_def)=0 then
    raise exception 'FAIL: QA provisioner has no fail-closed expiry guard';
  end if;
  -- The guard must read call time, not transaction-start time: now() would let
  -- a transaction begun before expiry provision after expiry.
  if position('clock_timestamp() >= v_expires' in v_def)=0
    or position('now() >= v_expires' in v_def)>0 then
    raise exception 'FAIL: QA expiry guard does not use clock_timestamp()';
  end if;
  -- Crossing regression: copy the real function body into pg_temp with expiry
  -- 1ms after this transaction started, sleep past it, then call. now() is
  -- still before that expiry, so only a clock_timestamp() guard fails closed.
  if position('timestamptz ''2027-01-01 00:00:00+00''' in v_def)=0 then
    raise exception 'FAIL: QA expiry literal not found for crossing regression';
  end if;
  v_cross_def := replace(v_def,
    'private.provision_staging_qa_access()',
    'pg_temp.provision_staging_qa_access_crossing()');
  v_cross_def := replace(v_cross_def,
    'timestamptz ''2027-01-01 00:00:00+00''',
    '(now() + interval ''1 millisecond'')');
  if position('pg_temp.provision_staging_qa_access_crossing()' in v_cross_def)=0
    or position('1 millisecond' in v_cross_def)=0 then
    raise exception 'FAIL: crossing regression copy was not built';
  end if;
  execute v_cross_def;
  perform pg_sleep(0.05);
  v_failed := false;
  v_err := '';
  begin
    perform pg_temp.provision_staging_qa_access_crossing();
  exception when others then
    v_failed := true;
    v_err := sqlerrm;
  end;
  drop function pg_temp.provision_staging_qa_access_crossing();
  if not v_failed or v_err not like 'QA_ACCESS_EXPIRED%' then
    raise exception 'FAIL: transaction crossing QA expiry did not fail closed (%)', v_err;
  end if;
  select count(*) into v_qa_assignments
  from public.access_role_assignments
  where reason like 'Owner-approved disposable staging QA%';
  if v_qa_assignments <> 0 then
    raise exception 'FAIL: crossing QA provisioner created assignments';
  end if;
  if not exists(select 1 from pg_trigger where tgname='access_role_assignment_audit_log' and not tgisinternal) then
    raise exception 'FAIL: assignment audit trigger missing';
  end if;
  if not exists(select 1 from pg_trigger where tgname='access_role_assignment_audit_immutable' and not tgisinternal) then
    raise exception 'FAIL: audit immutability trigger missing';
  end if;

  -- Create a transaction-local Auth fixture; the enclosing ROLLBACK removes it.
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_user,'authenticated','authenticated','b15-audit-test-'||v_user||'@everneed.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()),
    (v_grantor,'authenticated','authenticated','b15-audit-grantor-'||v_grantor||'@everneed.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  -- These caller-controlled GUCs must never create trusted system attribution.
  perform set_config('everneed.audit_actor_type','system',true);
  perform set_config('everneed.audit_actor_source','forged.by.caller',true);

  -- Fixed QA allowlist fixture proves the real provisioner is attributed as a system action.
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (gen_random_uuid(),'authenticated','authenticated','qa.admin01@everneed.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()),
    (gen_random_uuid(),'authenticated','authenticated','qa.support01@everneed.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()),
    (gen_random_uuid(),'authenticated','authenticated','qa.dispatch01@everneed.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()),
    (gen_random_uuid(),'authenticated','authenticated','qa.logistics01@everneed.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  if clock_timestamp() >= timestamptz '2027-01-01 00:00:00+00' then
    -- QA grant window lapsed: the provisioner must fail closed with a clear
    -- error and create no assignments (no silent extension past expiry).
    v_failed := false;
    begin
      perform private.provision_staging_qa_access();
    exception when sqlstate 'P0001' then
      v_failed := true;
    end;
    if not v_failed then raise exception 'FAIL: expired QA provisioner did not fail closed'; end if;
    select count(*) into v_qa_assignments
    from public.access_role_assignments
    where reason like 'Owner-approved disposable staging QA%';
    if v_qa_assignments <> 0 then raise exception 'FAIL: expired QA provisioner created assignments'; end if;
  else
  v_result := private.provision_staging_qa_access();
  v_first_count := (v_result->>'newly_provisioned')::integer;
  if v_first_count <> 5 then
    raise exception 'FAIL: first fixed QA provisioning did not create five assignments';
  end if;
  select count(*) into v_qa_assignments
  from public.access_role_assignments
  where reason like 'Owner-approved disposable staging QA%'
    and expires_at = timestamptz '2027-01-01 00:00:00+00';
  if v_qa_assignments <> 5 then raise exception 'FAIL: QA provisioner assignment set incomplete'; end if;

  select count(*) into v_qa_audit_events
  from public.access_role_assignment_audit a
  join public.access_role_assignments r on r.id=a.assignment_id
  where r.reason like 'Owner-approved disposable staging QA%'
    and a.event='granted'
    and a.actor_id is null
    and a.actor_type='system'
    and a.actor_source='private.provision_staging_qa_access';
  if v_qa_audit_events <> 5 then
    raise exception 'FAIL: QA grants lack explicit system actor attribution';
  end if;

  v_result := private.provision_staging_qa_access();
  v_second_count := (v_result->>'newly_provisioned')::integer;
  if v_second_count <> 0 then raise exception 'FAIL: second provisioning run was not idempotent'; end if;
  select count(*) into v_qa_assignments
  from public.access_role_assignments
  where reason like 'Owner-approved disposable staging QA%'
    and expires_at = timestamptz '2027-01-01 00:00:00+00';
  if v_qa_assignments <> 5 then raise exception 'FAIL: idempotent rerun duplicated QA assignments'; end if;
  select count(*) into v_qa_audit_events
  from public.access_role_assignment_audit a
  join public.access_role_assignments r on r.id=a.assignment_id
  where r.reason like 'Owner-approved disposable staging QA%'
    and a.event='granted';
  if v_qa_audit_events <> 5 then raise exception 'FAIL: idempotent rerun duplicated grant audit events'; end if;

  end if;

  -- Remove one disposable identity to force the all-or-nothing precondition to fail.
  delete from auth.users where email='qa.logistics01@everneed.test';

  -- Simulate a verified authenticated request identity using the same claim settings
  -- used by the repository's authenticated SQL regression tests.
  perform set_config('request.jwt.claims', json_build_object('sub',v_user,'role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_user::text, true);
  if auth.uid() is distinct from v_user or auth.uid() is not distinct from v_grantor then
    raise exception 'FAIL: authenticated actor fixture is missing or not distinct from original grantor';
  end if;

  insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason)
  values(v_user,'platform_support','platform','platform',null,v_grantor,'B1.5 behavioral fixture')
  returning id into v_assignment;

  select count(*) into v_audit_count
  from public.access_role_assignment_audit
  where assignment_id=v_assignment and event='granted'
    and actor_type='user' and actor_source='auth.uid()'
    and actor_id=auth.uid() and auth.uid() is distinct from grantor_id and grantor_id=v_grantor
    and reason='B1.5 behavioral fixture';
  if v_audit_count <> 1 then raise exception 'FAIL: grant audit event did not separate authenticated actor from grantor'; end if;

  update public.access_role_assignments set reason=reason where id=v_assignment;
  select count(*) into v_audit_count
  from public.access_role_assignment_audit where assignment_id=v_assignment;
  if v_audit_count <> 1 then raise exception 'FAIL: no-op update generated audit noise'; end if;

  update public.access_role_assignments set reason='B1.5 changed fixture'
  where id=v_assignment;
  if not exists(select 1 from public.access_role_assignment_audit
    where assignment_id=v_assignment and event='changed' and reason='B1.5 changed fixture'
      and actor_type='user' and actor_source='auth.uid()'
      and actor_id=auth.uid() and auth.uid() is distinct from grantor_id and grantor_id=v_grantor) then
    raise exception 'FAIL: update audit event/actor attribution missing'; end if;

  update public.access_role_assignments set revoked_at=now()
  where id=v_assignment;
  if not exists(select 1 from public.access_role_assignment_audit
    where assignment_id=v_assignment and event='revoked'
      and actor_type='user' and actor_source='auth.uid()'
      and actor_id=auth.uid() and auth.uid() is distinct from grantor_id and grantor_id=v_grantor) then
    raise exception 'FAIL: revoke audit event has incorrect revoker/grantor attribution'; end if;

  delete from public.access_role_assignments where id=v_assignment;
  if not exists(select 1 from public.access_role_assignment_audit
    where assignment_id=v_assignment and event='revoked'
      and actor_type='user' and actor_source='auth.uid()'
      and actor_id=auth.uid() and auth.uid() is distinct from grantor_id and grantor_id=v_grantor
      and reason='B1.5 changed fixture') then
    raise exception 'FAIL: DELETE audit event actor/grantor attribution missing'; end if;

  -- A privileged owner still cannot rewrite or delete recorded audit rows.
  begin
    update public.access_role_assignment_audit
      set reason='tampered'
      where assignment_id=v_assignment;
    raise exception 'FAIL: audit UPDATE unexpectedly succeeded';
  exception when sqlstate '55000' then
    null;
  end;
  begin
    delete from public.access_role_assignment_audit where assignment_id=v_assignment;
    raise exception 'FAIL: audit DELETE unexpectedly succeeded';
  exception when sqlstate '55000' then
    null;
  end;

  -- Independently verify the unattributed-session fallback; never substitute the
  -- original grantor for an absent authenticated actor.
  perform set_config('request.jwt.claims', '{"role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '', true);
  if auth.uid() is not null then
    raise exception 'FAIL: unknown-actor fixture still has an authenticated subject';
  end if;
  insert into public.access_role_assignments(user_id,role_key,plane,scope_type,scope_id,granted_by,reason)
  values(v_user,'platform_support','platform','platform',null,v_grantor,'B1.5 unknown actor fixture')
  returning id into v_assignment;
  if not exists(select 1 from public.access_role_assignment_audit
    where assignment_id=v_assignment and event='granted'
      and actor_type='unknown' and actor_source='unattributed_database_session'
      and actor_id is null and grantor_id=v_grantor
      and reason='B1.5 unknown actor fixture') then
    raise exception 'FAIL: unknown actor fallback misattributes the grantor';
  end if;

  -- Provisioner must fail closed when one allowlisted identity is missing and leave
  -- the remaining assignments unchanged (no partial grant set).
  select count(*) into v_before from public.access_role_assignments;
  v_failed := false;
  begin
    perform private.provision_staging_qa_access();
  exception when sqlstate 'P0001' then
    v_failed := true;
  end;
  if not v_failed then raise exception 'FAIL: provisioner did not fail closed for missing QA identities'; end if;
  select count(*) into v_after from public.access_role_assignments;
  if v_after <> v_before then raise exception 'FAIL: failed provisioning left partial assignments'; end if;

  raise notice 'PASS: B1.5 ACL, grant/change/revoke/delete audit, immutable history and fail-closed rollback';
end $$;

rollback;
