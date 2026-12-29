-- FIN-03 end-to-end regression: public refund approval and provider-confirmed processing.
-- All fixtures are transaction-scoped and rolled back; no provider API is contacted.
begin;
set local role postgres;

do $test$
declare
  v_admin uuid := gen_random_uuid();
  v_admin2 uuid := gen_random_uuid();
  v_buyer uuid := gen_random_uuid();
  v_other_buyer uuid := gen_random_uuid();
  v_other_seller uuid := gen_random_uuid();
  v_seller uuid := gen_random_uuid();
  v_other_store text := 'refund-ci-other-store-' || gen_random_uuid()::text;
  v_store text := 'refund-ci-store-' || gen_random_uuid()::text;
  v_order text := 'refund-ci-order-' || gen_random_uuid()::text;
  v_other_order text := 'refund-ci-other-order-' || gen_random_uuid()::text;
  v_seller_order text := 'refund-ci-seller-order-' || gen_random_uuid()::text;
  v_product text;
  v_attempt uuid := gen_random_uuid();
  v_other_attempt uuid := gen_random_uuid();
  v_snapshot jsonb;
  v_other_snapshot jsonb;
  v_snapshot_hash text;
  v_other_snapshot_hash text;
  v_refund text;
  v_insert_refund text := 'refund-ci-direct-insert-' || gen_random_uuid()::text;
  v_case text;
  v_amount_minor bigint;
  v_currency text;
  v_exponent smallint;
  v_status text;
  v_provider text;
  v_confirmed_at timestamptz;
  v_confirmed_at_first timestamptz;
  v_submitted_at timestamptz;
  v_provider_reference text;
  v_payment_attempt_id uuid;
  v_blocked boolean;
  v_before_ledger bigint;
  v_after_ledger bigint;
  v_before_refunds bigint;
  v_after_refunds bigint;
  v_before_ledger_rows jsonb;
  v_after_ledger_rows jsonb;
  v_before_inventory jsonb;
  v_after_inventory jsonb;
  v_before_notifications jsonb;
  v_after_notifications jsonb;
  v_before_seller_order jsonb;
  v_after_seller_order jsonb;
  v_before_order_items bigint;
  v_after_order_items bigint;
  v_legacy_refund text := 'refund-ci-legacy-unverified-' || gen_random_uuid()::text;
  v_audit_verified boolean;
  v_audit_reason text;
  v_audit_case record;
  v_audit_snapshot_order text := 'refund-ci-audit-invalid-snapshot-' || gen_random_uuid()::text;
  v_audit_missing_snapshot_order text := 'refund-ci-audit-missing-snapshot-' || gen_random_uuid()::text;
  v_audit_snapshot jsonb;
  v_audit_first jsonb;
  v_audit_second jsonb;
  v_audit_state_before jsonb;
  v_audit_state_after jsonb;
  v_acl_denied boolean;
  v_claim_id uuid;
  v_claim_attempt uuid;
  v_claim_key text;
  v_claim_amount bigint;
  v_claim_currency text;
  v_claim_exponent smallint;
  v_claim_status text;
  v_claim_replayed boolean;
  v_claim_first_id uuid;
  v_claim_first_key text;
  v_claim_corrupt_case text;
  v_start_id uuid;
  v_start_status text;
  v_start_submitted_at timestamptz;
  v_claim_foreign_attempt uuid := gen_random_uuid();
  v_claim_ambiguous_attempt uuid := gen_random_uuid();
  v_unapproved_refund text := 'refund-ci-unapproved-claim-' || gen_random_uuid()::text;
begin
  if not (select prosecdef from pg_proc where oid='private.audit_processed_refunds(text)'::regprocedure)
     or not (select coalesce(array_to_string(proconfig,','),'') like '%search_path=""%' from pg_proc where oid='private.audit_processed_refunds(text)'::regprocedure)
     or has_function_privilege('anon','private.audit_processed_refunds(text)','EXECUTE')
     or has_function_privilege('authenticated','private.audit_processed_refunds(text)','EXECUTE')
     or not has_function_privilege('service_role','private.audit_processed_refunds(text)','EXECUTE') then
    raise exception 'Historical refund audit must be SECURITY DEFINER, empty-search-path and service-role-only';
  end if;
  perform set_config('request.jwt.claims','{"role":"anon"}',true);
  execute 'set local role anon';
  v_acl_denied := false;
  begin
    perform a.verified from private.audit_processed_refunds(null) a;
  exception when insufficient_privilege then v_acl_denied := true;
  end;
  execute 'reset role';
  if not v_acl_denied then raise exception 'anon executed the historical refund audit'; end if;
  perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001"}',true);
  execute 'set local role authenticated';
  v_acl_denied := false;
  begin
    perform a.verified from private.audit_processed_refunds(null) a;
  exception when insufficient_privilege then v_acl_denied := true;
  end;
  execute 'reset role';
  if not v_acl_denied then raise exception 'authenticated executed the historical refund audit'; end if;
  -- Restore the elevated test harness JWT before fixture setup; SET ROLE reset
  -- does not itself clear request.jwt.claims.
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.role','service_role',true);
  insert into auth.users(
    id,aud,role,email,encrypted_password,email_confirmed_at,
    raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin
  ) values
    (v_admin,'authenticated','authenticated','refund-ci-admin-'||v_admin||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_admin2,'authenticated','authenticated','refund-ci-admin2-'||v_admin2||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_buyer,'authenticated','authenticated','refund-ci-buyer-'||v_buyer||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_other_buyer,'authenticated','authenticated','refund-ci-other-buyer-'||v_other_buyer||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_other_seller,'authenticated','authenticated','refund-ci-other-seller-'||v_other_seller||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
    (v_seller,'authenticated','authenticated','refund-ci-seller-'||v_seller||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);

  insert into public.profiles(id,name,email,role) values
    (v_admin,'Refund CI Admin','refund-ci-admin-'||v_admin||'@example.test','admin'),
    (v_admin2,'Refund CI Admin 2','refund-ci-admin2-'||v_admin2||'@example.test','admin'),
    (v_buyer,'Refund CI Buyer','refund-ci-buyer-'||v_buyer||'@example.test','customer'),
    (v_other_buyer,'Refund CI Other Buyer','refund-ci-other-buyer-'||v_other_buyer||'@example.test','customer'),
    (v_other_seller,'Refund CI Other Seller','refund-ci-other-seller-'||v_other_seller||'@example.test','merchant'),
    (v_seller,'Refund CI Owning Seller','refund-ci-seller-'||v_seller||'@example.test','merchant')
  on conflict(id) do update set name=excluded.name,email=excluded.email,role=excluded.role;

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(v_store,v_seller,'refund-ci-'||substr(v_store,1,18),'Refund CI Store','approved','live','NG','Africa/Lagos');

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(v_other_store,v_other_seller,'refund-ci-other-'||substr(v_other_store,1,18),'Refund CI Other Store','approved','live','NG','Africa/Lagos');

  v_snapshot := jsonb_build_object(
    'schema_version',1,'order_id',v_order,'user_id',v_buyer,'currency','NGN','currency_exponent',2,
    'pricing',jsonb_build_object('fx_rate',1,'fx_source','fixture','fx_fetched_at',now(),
      'markup_percent',0,'effective_rate',1,'pricing_policy_version','refund-ci-v1'),
    'amounts',jsonb_build_object('gross_merchandise_minor',10000,'recorded_order_discount_minor',0,
      'net_merchandise_minor',10000,'allocated_discount_minor',0,'delivery_fee_minor',0,'total_minor',10000),
    'items',jsonb_build_array()
  );
  v_snapshot_hash := encode(extensions.digest(convert_to(v_snapshot::text,'UTF8'),'sha256'),'hex');

  v_other_snapshot := jsonb_set(v_snapshot,'{order_id}',to_jsonb(v_other_order),false);
  v_other_snapshot_hash := encode(extensions.digest(convert_to(v_other_snapshot::text,'UTF8'),'sha256'),'hex');

  insert into public.orders(
    id,user_id,items,total,country,pm,cust,status,payment_status,at,currency,
    discount,offer,delivery_fee,checkout_snapshot_version,checkout_snapshot,checkout_snapshot_hash
  ) values
    (v_order,v_buyer,'[]'::jsonb,100,'NG','card',
      jsonb_build_object('name','Refund CI Buyer','phone','0000000000','street','Test Road','city','Test City','state','Test State'),
      'paid','paid',(extract(epoch from now())*1000)::bigint,'NGN',0,null,0,1,v_snapshot,v_snapshot_hash),
    (v_other_order,v_buyer,'[]'::jsonb,100,'NG','card','{}'::jsonb,
      'paid','paid',(extract(epoch from now())*1000)::bigint,'NGN',0,null,0,1,v_other_snapshot,v_other_snapshot_hash);

  insert into public.seller_orders(id,order_id,store_id,status,released,subtotal,commission,earning)
  values(v_seller_order,v_order,v_store,'accepted',true,100,0,100);

  -- A reserved order item gives the unauthorized cancellation check real inventory
  -- state to protect, rather than passing vacuously with an empty seller order.
  insert into public.products(name,col,price,stock,store_id,status)
  values('Refund CI Inventory Product','Test',100,4,v_store,'published')
  returning id into v_product;
  insert into public.order_items(
    order_id,seller_order_id,product_id,store_id,name,size,unit_price,qty,line_total,inventory_reserved
  ) values(v_order,v_seller_order,v_product,v_store,'Refund CI Inventory Product',null,100,1,100,true);

  insert into private.payment_attempts(
    id,order_id,user_id,provider,idempotency_key,provider_reference,provider_transaction_id,
    amount_minor,currency,currency_exponent,checkout_snapshot_version,checkout_snapshot_hash,
    status,verified_at,succeeded_at
  ) values
    (v_attempt,v_order,v_buyer,'paystack','refund-ci-charge-'||v_attempt,'refund-ci-ref-'||v_attempt,
      'refund-ci-tx-'||v_attempt,10000,'NGN',2,1,v_snapshot_hash,'succeeded',now(),now()),
    (v_other_attempt,v_other_order,v_buyer,'paystack','refund-ci-charge-'||v_other_attempt,'refund-ci-ref-'||v_other_attempt,
      'refund-ci-tx-'||v_other_attempt,10000,'NGN',2,1,v_other_snapshot_hash,'succeeded',now(),now());

  -- A forged successful attempt for the same order but a different buyer must
  -- never be selected by the refund submission claim.
  insert into private.payment_attempts(
    id,order_id,user_id,provider,idempotency_key,provider_reference,provider_transaction_id,
    amount_minor,currency,currency_exponent,checkout_snapshot_version,checkout_snapshot_hash,
    status,verified_at,succeeded_at
  ) values (
    v_claim_foreign_attempt,v_order,v_other_buyer,'paystack',
    'refund-ci-cross-user-attempt-'||v_claim_foreign_attempt,
    'refund-ci-cross-user-ref-'||v_claim_foreign_attempt,
    'refund-ci-cross-user-tx-'||v_claim_foreign_attempt,
    10000,'NGN',2,1,v_snapshot_hash,'succeeded',now(),now()
  );

  select count(*) into v_before_ledger from public.ledger_entries where order_id=v_order;
  select count(*) into v_before_refunds from public.refunds where order_id=v_order;

  -- Exercise the actual public admin RPC, not a hand-built approved refund row.
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  v_refund := public.refund(v_order,v_seller_order,10,'CI exact provider refund match');

  if not exists(select 1 from public.refunds where id=v_refund and order_id=v_order
                 and seller_order_id=v_seller_order and opened_by=v_admin
                 and amount=10 and status='approved') then
    raise exception 'public.refund did not create the expected approved refund';
  end if;
  if (select payment_status from public.orders where id=v_order) <> 'paid' then
    raise exception 'public.refund changed order payment status before provider confirmation';
  end if;
  select count(*) into v_after_ledger from public.ledger_entries where order_id=v_order;
  if v_after_ledger <> v_before_ledger then
    raise exception 'public.refund posted ledger entries before provider confirmation';
  end if;
  if exists(select 1 from public.notifications where user_id=v_buyer and kind='refund_processed'
             and data->>'refund_id'=v_refund) then
    raise exception 'public.refund announced provider completion before confirmation';
  end if;

  -- Provider submission is a service-only claim. It creates one durable
  -- idempotency row but does not call the provider or mark the refund processed.
  if has_function_privilege('anon','private.claim_provider_refund_submission(text)','EXECUTE')
     or has_function_privilege('authenticated','private.claim_provider_refund_submission(text)','EXECUTE')
     or not has_function_privilege('service_role','private.claim_provider_refund_submission(text)','EXECUTE')
     or not (select prosecdef from pg_proc where oid='private.claim_provider_refund_submission(text)'::regprocedure)
     or not (select coalesce(array_to_string(proconfig,','),'') like '%search_path=""%'
               from pg_proc where oid='private.claim_provider_refund_submission(text)'::regprocedure) then
    raise exception 'Refund submission claim must be SECURITY DEFINER, empty-search-path and service-role-only';
  end if;

  insert into public.refunds(id,order_id,seller_order_id,opened_by,reason,amount,status,resolution)
  values(v_unapproved_refund,v_order,v_seller_order,v_admin,'CI unapproved submission claim',1,
    'requested','Must not be claimable before approval');

  perform set_config('request.jwt.claims','{"role":"anon"}',true);
  execute 'set local role anon';
  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.claim_provider_refund_submission(v_refund) c;
  exception when insufficient_privilege then
    v_blocked := true;
  end;
  execute 'reset role';
  if not v_blocked then raise exception 'anon executed the refund submission claim'; end if;

  perform set_config('request.jwt.claims',
    json_build_object('sub',v_other_buyer,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.claim_provider_refund_submission(v_refund) c;
  exception when insufficient_privilege then
    v_blocked := true;
  end;
  execute 'reset role';
  if not v_blocked then raise exception 'authenticated user executed the refund submission claim'; end if;

  -- Two matching successful charge attempts are ambiguous and must not produce
  -- a provider submission claim. Remove the extra fixture after asserting denial.
  insert into private.payment_attempts(
    id,order_id,user_id,provider,idempotency_key,provider_reference,provider_transaction_id,
    amount_minor,currency,currency_exponent,checkout_snapshot_version,checkout_snapshot_hash,
    status,verified_at,succeeded_at
  ) values (
    v_claim_ambiguous_attempt,v_order,v_buyer,'paystack',
    'refund-ci-ambiguous-attempt-'||v_claim_ambiguous_attempt,
    'refund-ci-ambiguous-ref-'||v_claim_ambiguous_attempt,
    'refund-ci-ambiguous-tx-'||v_claim_ambiguous_attempt,
    10000,'NGN',2,1,v_snapshot_hash,'succeeded',now(),now()
  );

  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.role','service_role',true);
  execute 'set local role service_role';
  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.claim_provider_refund_submission(v_refund) c;
  exception when raise_exception then
    if sqlerrm = 'Refund submission requires exactly one matching successful Paystack charge attempt.' then
      v_blocked := true;
    else
      raise;
    end if;
  end;
  if not v_blocked then
    raise exception 'Ambiguous successful charge attempts were accepted for refund submission';
  end if;
  execute 'reset role';
  delete from private.payment_attempts where id=v_claim_ambiguous_attempt;

  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.role','service_role',true);
  execute 'set local role service_role';
  select c.provider_refund_id,c.payment_attempt_id,c.idempotency_key,c.amount_minor,
         c.currency,c.currency_exponent,c.status,c.replayed
    into v_claim_id,v_claim_attempt,v_claim_key,v_claim_amount,
         v_claim_currency,v_claim_exponent,v_claim_status,v_claim_replayed
    from private.claim_provider_refund_submission(v_refund) c;
  if v_claim_id is null
     or v_claim_attempt is distinct from v_attempt
     or v_claim_key is distinct from 'everneed-refund-v1:'||v_refund
     or v_claim_amount is distinct from 1000
     or v_claim_currency is distinct from 'NGN'
     or v_claim_exponent is distinct from 2
     or v_claim_status is distinct from 'submitting'
     or v_claim_replayed is distinct from false then
    raise exception 'Refund submission claim did not bind exact approved refund/charge facts or ignored the foreign-user attempt';
  end if;
  v_claim_first_id := v_claim_id;
  v_claim_first_key := v_claim_key;

  -- Replay returns the same claim and never creates a second provider row.
  select c.provider_refund_id,c.payment_attempt_id,c.idempotency_key,c.amount_minor,
         c.currency,c.currency_exponent,c.status,c.replayed
    into v_claim_id,v_claim_attempt,v_claim_key,v_claim_amount,
         v_claim_currency,v_claim_exponent,v_claim_status,v_claim_replayed
    from private.claim_provider_refund_submission(v_refund) c;
  if v_claim_id is distinct from v_claim_first_id
     or v_claim_attempt is distinct from v_attempt
     or v_claim_key is distinct from v_claim_first_key
     or v_claim_status is distinct from 'submitting'
     or v_claim_replayed is distinct from true then
    raise exception 'Refund submission claim replay changed its identity or did not report replay';
  end if;
  -- Adversarially corrupt persisted replay facts and prove every mismatch fails closed.
  foreach v_claim_corrupt_case in array array['attempt','amount','currency','exponent','status'] loop
    execute 'reset role';
    execute 'set local role postgres';
    alter table private.provider_refunds disable trigger provider_refunds_immutable_fields;
    update private.provider_refunds set
      payment_attempt_id=case when v_claim_corrupt_case='attempt' then v_other_attempt else v_attempt end,
      amount_minor=case when v_claim_corrupt_case='amount' then 999 else 1000 end,
      currency=case when v_claim_corrupt_case='currency' then 'USD' else 'NGN' end,
      currency_exponent=case when v_claim_corrupt_case='exponent' then 3 else 2 end,
      status=case when v_claim_corrupt_case='status' then 'eligible' else 'submitting' end
    where refund_id=v_refund;
    alter table private.provider_refunds enable trigger provider_refunds_immutable_fields;
    execute 'set local role service_role';
    v_blocked := false;
    begin
      perform c.provider_refund_id from private.claim_provider_refund_submission(v_refund) c;
    exception when raise_exception then
      if sqlerrm like 'Refund provider claim requires reconciliation:%' then v_blocked := true; else raise; end if;
    end;
    if not v_blocked then raise exception 'Corrupt provider refund replay invariant % was accepted',v_claim_corrupt_case; end if;
    execute 'reset role';
    execute 'set local role postgres';
    alter table private.provider_refunds disable trigger provider_refunds_immutable_fields;
    update private.provider_refunds set payment_attempt_id=v_attempt,amount_minor=1000,currency='NGN',
      currency_exponent=2,status='submitting' where refund_id=v_refund;
    alter table private.provider_refunds enable trigger provider_refunds_immutable_fields;
    execute 'set local role service_role';
  end loop;

  -- The service role intentionally has no direct table SELECT grant. Inspect
  -- the persisted row only after returning to the privileged rollback-test owner.
  execute 'reset role';
  if (select count(*) from private.provider_refunds where refund_id=v_refund) <> 1
     or exists(select 1 from private.provider_refunds
                where refund_id=v_refund and (submitted_at is not null or provider_refund_reference is not null)) then
    raise exception 'Submission claim duplicated a provider row or falsely recorded provider submission';
  end if;

  execute 'set local role service_role';
  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.claim_provider_refund_submission(v_unapproved_refund) c;
  exception when raise_exception then
    if sqlerrm = 'Refund must be approved before provider submission.' then
      v_blocked := true;
    else
      raise;
    end if;
  end;
  if not v_blocked then
    raise exception 'Unapproved refund was claimable for provider submission';
  end if;
  execute 'reset role';
  if exists(select 1 from private.provider_refunds where refund_id=v_unapproved_refund) then
    raise exception 'Rejected unapproved refund claim left provider execution state';
  end if;

  -- The distinct pre-network boundary stamps submitted_at only when the worker
  -- is ready to issue the provider POST. It is one-shot; retries must reconcile.
  execute 'set local role service_role';
  select s.provider_refund_id,s.status,s.submitted_at
    into v_start_id,v_start_status,v_start_submitted_at
    from private.start_provider_refund_submission(v_refund) s;
  if v_start_id is distinct from v_claim_first_id
     or v_start_status is distinct from 'pending_provider'
     or v_start_submitted_at is null
     or v_start_submitted_at < transaction_timestamp() - interval '1 minute' then
    raise exception 'Pre-network submission boundary did not server-stamp the expected claim';
  end if;
  v_blocked := false;
  begin
    perform s.provider_refund_id from private.start_provider_refund_submission(v_refund) s;
  exception when raise_exception then
    if sqlerrm like 'Refund submission already crossed its pre-network boundary%' then
      v_blocked := true;
    else raise;
    end if;
  end;
  if not v_blocked then raise exception 'Repeated submission-start boundary was accepted'; end if;
  execute 'reset role';

  -- This round tests only the claim boundary. Remove its staged intent so the
  -- existing confirmation-gate matrix below can build its independent fixtures.
  delete from private.provider_refunds where refund_id=v_refund;
  delete from public.refunds where id=v_unapproved_refund;
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_admin::text,true);

  -- Positive visibility: the buyer who owns the order and the seller who owns the
  -- target store must each see the approved refund through their intended RLS policy;
  -- admins are also intended readers under the explicit admin branch of the policy.
  perform set_config('request.jwt.claims',json_build_object('sub',v_buyer,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_buyer::text,true);
  execute 'set local role authenticated';
  if (select count(*) from public.refunds where id=v_refund) <> 1 then
    raise exception 'Legitimate buyer cannot read own refund through RLS';
  end if;
  execute 'reset role';

  perform set_config('request.jwt.claims',json_build_object('sub',v_seller,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_seller::text,true);
  execute 'set local role authenticated';
  if (select count(*) from public.refunds where id=v_refund) <> 1 then
    raise exception 'Owning seller cannot read refund for own seller order through RLS';
  end if;
  execute 'reset role';

  perform set_config('request.jwt.claims',json_build_object('sub',v_admin,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  execute 'set local role authenticated';
  if (select count(*) from public.refunds where id=v_refund) <> 1 then
    raise exception 'Admin cannot read refund under intended admin RLS policy';
  end if;
  execute 'reset role';

  -- A different buyer and an unrelated seller must not see this refund through RLS,
  -- and neither may mutate, approve, or process it. The test runs as the real
  -- authenticated database role; the transaction is rolled back below.
  perform set_config('request.jwt.claims',json_build_object('sub',v_other_buyer,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_other_buyer::text,true);
  execute 'set local role authenticated';
  if (select count(*) from public.refunds where id=v_refund) <> 0 then
    raise exception 'Cross-user buyer read another buyer refund through RLS';
  end if;
  v_blocked := false;
  begin
    update public.refunds set status='processed' where id=v_refund;
  exception when insufficient_privilege then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'Cross-user buyer mutated another buyer refund';
  end if;
  v_blocked := false;
  begin
    delete from public.refunds where id=v_refund;
  exception when insufficient_privilege then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'Cross-user buyer deleted another buyer refund';
  end if;
  v_blocked := false;
  begin
    perform public.refund(v_order,v_seller_order,1,'CI cross-user buyer approval attempt');
  exception when others then
    if sqlerrm = 'Only the EverNeed team can do that.' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then
    raise exception 'Cross-user buyer approved another buyer refund';
  end if;
  execute 'reset role';

  perform set_config('request.jwt.claims',json_build_object('sub',v_other_seller,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_other_seller::text,true);
  execute 'set local role authenticated';
  if (select count(*) from public.refunds where id=v_refund) <> 0 then
    raise exception 'Unrelated seller read another store refund through RLS';
  end if;

  -- Capture privileged before/after state outside the authenticated role so RLS
  -- cannot make the side-effect assertions vacuously empty.
  execute 'reset role';
  -- Snapshot every affected domain before exercising the actual seller RPC route.
  select coalesce(jsonb_agg(to_jsonb(le) order by le.id),'[]'::jsonb) into v_before_ledger_rows
    from public.ledger_entries le where le.order_id=v_order or le.store_id=v_store;
  select coalesce(jsonb_agg(to_jsonb(p) order by p.id),'[]'::jsonb) into v_before_inventory
    from public.products p where p.store_id=v_store;
  select count(*) into v_before_order_items from public.order_items where seller_order_id=v_seller_order;
  select coalesce(jsonb_agg(to_jsonb(n) order by n.id),'[]'::jsonb) into v_before_notifications
    from public.notifications n where n.user_id in (v_buyer,v_seller,v_other_seller,v_admin,v_admin2);
  select to_jsonb(so) into v_before_seller_order from public.seller_orders so where so.id=v_seller_order;

  -- Re-enter the actual caller role for the RPC; the JWT subject remains v_other_seller.
  execute 'set local role authenticated';
  -- This public RPC is the real authenticated entry point to private.cancel_so().
  -- An unrelated seller must be rejected before any cancellation/refund side effect.
  v_blocked := false;
  begin
    perform public.seller_transition(v_seller_order,'cancelled',
      jsonb_build_object('reason','CI unrelated seller cancellation attempt'));
  exception when others then
    if sqlerrm = 'That is not your order.' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then
    raise exception 'Unrelated seller invoked seller_transition cancellation against another seller order';
  end if;

  -- Inspect resulting state as the privileged test owner, not through the caller's RLS view.
  execute 'reset role';
  select count(*) into v_after_refunds from public.refunds where order_id=v_order;
  select coalesce(jsonb_agg(to_jsonb(le) order by le.id),'[]'::jsonb) into v_after_ledger_rows
    from public.ledger_entries le where le.order_id=v_order or le.store_id=v_store;
  select coalesce(jsonb_agg(to_jsonb(p) order by p.id),'[]'::jsonb) into v_after_inventory
    from public.products p where p.store_id=v_store;
  select count(*) into v_after_order_items from public.order_items where seller_order_id=v_seller_order;
  select coalesce(jsonb_agg(to_jsonb(n) order by n.id),'[]'::jsonb) into v_after_notifications
    from public.notifications n where n.user_id in (v_buyer,v_seller,v_other_seller,v_admin,v_admin2);
  select to_jsonb(so) into v_after_seller_order from public.seller_orders so where so.id=v_seller_order;
  if v_after_refunds <> v_before_refunds + 1
     or not exists(select 1 from public.refunds where id=v_refund and status='approved')
     or (select payment_status from public.orders where id=v_order) <> 'paid'
     or v_after_seller_order is distinct from v_before_seller_order
     or v_after_ledger_rows is distinct from v_before_ledger_rows
     or v_after_inventory is distinct from v_before_inventory
     or v_after_order_items <> v_before_order_items
     or v_after_notifications is distinct from v_before_notifications then
    raise exception 'Rejected seller_transition attempt changed refund, payment, seller order, ledger, inventory, or notifications';
  end if;

  -- Resume the unrelated seller's authenticated context for the remaining RLS/write-denial checks.
  execute 'set local role authenticated';
  v_blocked := false;
  begin
    update public.refunds set status='processed' where id=v_refund;
  exception when insufficient_privilege then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'Unrelated seller processed another store refund';
  end if;
  v_blocked := false;
  begin
    insert into public.refunds(id,order_id,seller_order_id,opened_by,reason,amount,status,resolution)
    values('refund-ci-cross-user-'||gen_random_uuid()::text,v_order,v_seller_order,v_other_seller,
      'CI cross-user seller insert',1,'approved','must be denied');
  exception when insufficient_privilege then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'Unrelated seller inserted a refund for another buyer order';
  end if;
  v_blocked := false;
  begin
    perform public.refund(v_order,v_seller_order,1,'CI cross-user seller approval attempt');
  exception when others then
    if sqlerrm = 'Only the EverNeed team can do that.' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then
    raise exception 'Unrelated seller approved another buyer refund';
  end if;
  execute 'reset role';

  if not exists(select 1 from public.refunds where id=v_refund and status='approved')
     or (select payment_status from public.orders where id=v_order) <> 'paid' then
    raise exception 'Cross-user refund access attempt changed refund or payment state';
  end if;

  -- Admin amount ceiling remains enforced; a second admin identity avoids the per-user throttle.
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin2,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_admin2::text,true);
  v_blocked := false;
  begin
    perform public.refund(v_order,v_seller_order,91,'CI over-ceiling refund');
  exception when others then
    if sqlerrm = 'That is more than the customer paid.' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'public.refund did not preserve its cumulative amount ceiling'; end if;
  select count(*) into v_after_refunds from public.refunds where order_id=v_order;
  if v_after_refunds <> v_before_refunds + 1 then
    raise exception 'Over-ceiling public.refund created an extra refund row';
  end if;

  perform set_config('request.jwt.claims',json_build_object('sub',v_buyer,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_buyer::text,true);
  v_blocked := false;
  begin
    perform public.refund(v_order,v_seller_order,1,'CI non-admin refund');
  exception when others then
    if sqlerrm = 'Only the EverNeed team can do that.' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'public.refund allowed a non-admin caller'; end if;

  -- The table CHECK normally prevents non-Paystack fixtures from being stored.
  -- Temporarily remove only that CHECK inside this rollback-only test transaction
  -- so the trigger itself (not merely the table constraint) is proven fail-closed.
  alter table private.provider_refunds drop constraint provider_refunds_provider_check;

  -- Prove the INSERT arm independently. With no provider row, a direct processed
  -- insert must be rejected by the BEFORE INSERT trigger before the row exists.
  v_blocked := false;
  begin
    insert into public.refunds(id,order_id,seller_order_id,opened_by,reason,amount,status,resolution)
    values(v_insert_refund,v_order,v_seller_order,v_admin,'CI direct processed insert without evidence',10,
      'processed','Direct insert must be blocked');
  exception when others then
    if sqlerrm = 'Refund requires exactly one provider confirmation record.' then
      v_blocked := true;
    else
      raise;
    end if;
  end;
  if not v_blocked then
    raise exception 'Direct INSERT accepted a processed refund without provider evidence';
  end if;
  if exists(select 1 from public.refunds where id=v_insert_refund) then
    raise exception 'Rejected direct INSERT without evidence left a refund row';
  end if;

  -- The production FK is immediate, so provider evidence cannot normally be
  -- staged before a new refunds row exists. Defer that FK only inside this
  -- rollback-only test transaction to exercise the INSERT guard with a distinct
  -- id and an actual failed provider row; restore the original FK immediately.
  alter table private.provider_refunds
    drop constraint provider_refunds_refund_id_fkey;
  alter table private.provider_refunds
    add constraint provider_refunds_refund_id_fkey
    foreign key (refund_id) references public.refunds(id)
    on update restrict on delete restrict deferrable initially deferred;

  insert into private.provider_refunds(
    refund_id,payment_attempt_id,provider,idempotency_key,provider_refund_reference,
    amount_minor,currency,currency_exponent,status,submitted_at,confirmed_at
  ) values (
    v_insert_refund,v_attempt,'paystack','refund-ci-direct-insert-failed-'||v_insert_refund,
    'paystack-ref-direct-insert-failed-'||v_insert_refund,1000::bigint,'NGN',2::smallint,'failed',now(),null
  );
  v_blocked := false;
  begin
    insert into public.refunds(id,order_id,seller_order_id,opened_by,reason,amount,status,resolution)
    values(v_insert_refund,v_order,v_seller_order,v_admin,'CI direct processed insert with failed evidence',10,
      'processed','Direct insert must be blocked');
  exception when others then
    if sqlerrm = 'Provider refund confirmation does not exactly match the approved refund.' then
      v_blocked := true;
    else
      raise;
    end if;
  end;
  if not v_blocked then
    raise exception 'Direct INSERT did not reject failed provider evidence in the INSERT trigger';
  end if;
  if exists(select 1 from public.refunds where id=v_insert_refund) then
    raise exception 'Rejected direct INSERT with failed evidence left a refund row';
  end if;
  delete from private.provider_refunds where refund_id=v_insert_refund;
  -- Flush deferred FK events before changing the constraint definition.
  set constraints private.provider_refunds_refund_id_fkey immediate;

  alter table private.provider_refunds
    drop constraint provider_refunds_refund_id_fkey;
  alter table private.provider_refunds
    add constraint provider_refunds_refund_id_fkey
    foreign key (refund_id) references public.refunds(id)
    on update restrict on delete restrict;

  -- Every invalid evidence shape must fail on the real UPDATE trigger path.
  foreach v_case in array array[
    'absent','smaller_amount','wrong_currency','wrong_exponent',
    'pending','failed','succeeded_unconfirmed','wrong_provider','wrong_charge_attempt',
    'missing_charge_attempt','missing_provider_reference','missing_submission'
  ] loop
    delete from private.provider_refunds where refund_id=v_refund;

    if v_case <> 'absent' then
      v_amount_minor := case when v_case='smaller_amount' then 999 else 1000 end;
      v_currency := case when v_case='wrong_currency' then 'USD' else 'NGN' end;
      v_exponent := case when v_case='wrong_exponent' then 3 else 2 end;
      v_status := case
        when v_case='pending' then 'pending_provider'
        when v_case='failed' then 'failed'
        else 'succeeded'
      end;
      v_provider := case when v_case='wrong_provider' then 'stripe' else 'paystack' end;
      v_confirmed_at := case when v_case='succeeded_unconfirmed' or v_case='pending' then null else now() end;
      v_submitted_at := case when v_case='missing_submission' then null else now() end;
      v_provider_reference := case when v_case='missing_provider_reference' then null else 'paystack-ref-'||v_case end;
      v_payment_attempt_id := case
        when v_case='wrong_charge_attempt' then v_other_attempt
        when v_case='missing_charge_attempt' then null
        else v_attempt
      end;

      alter table private.provider_refunds disable trigger provider_refunds_immutable_fields;
      insert into private.provider_refunds(
        refund_id,payment_attempt_id,provider,idempotency_key,provider_refund_reference,
        amount_minor,currency,currency_exponent,status,submitted_at,confirmed_at
      ) values (
        v_refund,v_payment_attempt_id,v_provider,'refund-ci-'||v_case,v_provider_reference,
        v_amount_minor,v_currency,v_exponent,v_status,v_submitted_at,v_confirmed_at
      );
      alter table private.provider_refunds enable trigger provider_refunds_immutable_fields;
    end if;

    v_blocked := false;
    begin
      update public.refunds set status='processed' where id=v_refund;
    exception when others then
      if sqlerrm like 'Refund %' or sqlerrm like 'Provider refund confirmation %'
         or sqlerrm like 'Approved refund amount %' then
        v_blocked := true;
      else
        raise;
      end if;
    end;

    if not v_blocked then
      raise exception 'Invalid provider evidence case % was allowed to process refund %',v_case,v_refund;
    end if;
    if not exists(select 1 from public.refunds where id=v_refund and status='approved') then
      raise exception 'Rejected evidence case % changed refund status',v_case;
    end if;
  end loop;

  -- Restore the production provider allowlist before continuing; the enclosing
  -- transaction rolls the temporary DDL back even if this test aborts.
  alter table private.provider_refunds
    add constraint provider_refunds_provider_check check (provider in ('paystack'));

  -- Exact amount/currency/exponent + exact successful charge identity is accepted.
  delete from private.provider_refunds where refund_id=v_refund;
  insert into private.provider_refunds(
    refund_id,payment_attempt_id,provider,idempotency_key,provider_refund_reference,
    amount_minor,currency,currency_exponent,status,submitted_at,confirmed_at
  ) values (
    v_refund,v_attempt,'paystack','everneed-refund-v1:'||v_refund,'paystack-ref-exact-'||v_refund,
    1000::bigint,'NGN',2::smallint,'submitting','2000-01-01 00:00:00+00','2000-01-01 00:00:00+00'
  );
  -- This replacement fixture has a new row identity; track that row rather than
  -- the earlier claim deleted above before asserting the service RPC return ID.
  select id into v_claim_first_id
    from private.provider_refunds where refund_id=v_refund;
  if (select submitted_at from private.provider_refunds where refund_id=v_refund) is not null
     or (select confirmed_at from private.provider_refunds where refund_id=v_refund) is not null then
    raise exception 'Caller-supplied provider timestamps survived the insert boundary.';
  end if;
  execute 'set local role service_role';
  select s.provider_refund_id,s.status,s.submitted_at
    into v_start_id,v_start_status,v_start_submitted_at
    from private.start_provider_refund_submission(v_refund) s;
  execute 'reset role';
  if v_start_status <> 'pending_provider' or v_start_submitted_at is null then
    raise exception 'Pre-network boundary did not stamp submitted_at for the confirmation fixture';
  end if;
  if (select submitted_at from private.provider_refunds where refund_id=v_refund) <= '2020-01-01'::timestamptz
     or (select confirmed_at from private.provider_refunds where refund_id=v_refund) is not null then
    raise exception 'Caller-supplied provider timestamps were not replaced by the submission boundary.';
  end if;
  v_blocked := false;
  begin
    update private.provider_refunds set submitted_at='2001-01-01'::timestamptz where refund_id=v_refund;
  exception when others then
    if sqlerrm like 'Provider refund submitted_at%' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'Caller mutated server-authored submitted_at'; end if;
  v_blocked := false;
  begin
    update private.provider_refunds set confirmed_at='2001-01-01'::timestamptz where refund_id=v_refund;
  exception when others then
    if sqlerrm like 'Provider refund confirmed_at%' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'Caller mutated server-authored confirmed_at'; end if;
  v_blocked := false;
  begin
    update private.provider_refunds
       set status='succeeded',confirmed_at='2001-01-01'::timestamptz
     where refund_id=v_refund;
  exception when others then
    if sqlerrm like 'Provider refund confirmed_at may only be authored%' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'Caller spoofed a provider succeeded transition'; end if;

  -- Seed a fully otherwise-valid succeeded row with only chronology inverted.
  -- This bypass is confined to the rollback fixture so the real refunds BEFORE
  -- UPDATE guard, rather than the provider timestamp trigger, must reject it.
  alter table private.provider_refunds disable trigger provider_refunds_immutable_fields;
  update private.provider_refunds
     set status='succeeded',confirmed_at=submitted_at-interval '1 second'
   where refund_id=v_refund;
  alter table private.provider_refunds enable trigger provider_refunds_immutable_fields;
  v_blocked := false;
  begin
    update public.refunds set status='processed' where id=v_refund;
  exception when others then
    if sqlerrm like 'Provider refund confirmation%' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'Processed transition accepted confirmation before submission'; end if;
  -- Restore the pending state, then prove the trusted confirmation transition
  -- server-authors a fresh timestamp and the real processed transition succeeds.
  alter table private.provider_refunds disable trigger provider_refunds_immutable_fields;
  update private.provider_refunds
     set status='pending_provider',provider_refund_reference=null,confirmed_at=null
   where refund_id=v_refund;
  alter table private.provider_refunds enable trigger provider_refunds_immutable_fields;

  -- A service-role worker calls the trusted RPC; callers cannot supply time.
  perform set_config('request.jwt.claim.role','service_role',true);
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  execute 'set local role service_role';
  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.confirm_provider_refund_submission(
        v_refund,
        'paystack-confirmed-'||v_refund,999::bigint,'NGN',2::smallint
      ) c;
  exception when raise_exception then
    if sqlerrm like 'Provider refund confirmation requires reconciliation:%' then
      v_blocked := true;
    else raise;
    end if;
  end;
  if not v_blocked then raise exception 'Trusted confirmation RPC accepted a mismatched amount'; end if;

  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.confirm_provider_refund_submission(
        v_refund,'paystack-confirmed-'||v_refund,1000::bigint,'USD',2::smallint
      ) c;
  exception when raise_exception then
    if sqlerrm like 'Provider refund confirmation requires reconciliation:%' then
      v_blocked := true;
    else raise;
    end if;
  end;
  if not v_blocked then raise exception 'Trusted confirmation RPC accepted a mismatched currency'; end if;

  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.confirm_provider_refund_submission(
        v_refund,'paystack-confirmed-'||v_refund,1000::bigint,'NGN',3::smallint
      ) c;
  exception when raise_exception then
    if sqlerrm like 'Provider refund confirmation requires reconciliation:%' then
      v_blocked := true;
    else raise;
    end if;
  end;
  if not v_blocked then raise exception 'Trusted confirmation RPC accepted a mismatched currency exponent'; end if;

  select c.provider_refund_id,c.confirmed_at into v_start_id,v_confirmed_at
    from private.confirm_provider_refund_submission(
      v_refund,
      'paystack-confirmed-'||v_refund,1000::bigint,'NGN',2::smallint
    ) c;
  if v_start_id is distinct from v_claim_first_id or v_confirmed_at is null
     or v_confirmed_at < v_start_submitted_at
     or v_confirmed_at <= '2020-01-01'::timestamptz then
    raise exception 'Service-role confirmation RPC did not database-stamp valid confirmation time';
  end if;
  v_confirmed_at_first := v_confirmed_at;

  -- Exact duplicate provider evidence is idempotent and preserves first DB time.
  select c.confirmed_at into v_confirmed_at
    from private.confirm_provider_refund_submission(
      v_refund,
      'paystack-confirmed-'||v_refund,1000::bigint,'NGN',2::smallint
    ) c;
  if v_confirmed_at is distinct from v_confirmed_at_first then
    raise exception 'Exact confirmation replay changed the original confirmed_at';
  end if;

  v_blocked := false;
  begin
    perform c.provider_refund_id
      from private.confirm_provider_refund_submission(
        v_refund,
        'different-provider-reference',1000::bigint,'NGN',2::smallint
      ) c;
  exception when raise_exception then
    if sqlerrm like 'Provider refund confirmation requires reconciliation:%' then
      v_blocked := true;
    else raise;
    end if;
  end;
  if not v_blocked then raise exception 'Confirmation replay accepted a different provider reference'; end if;
  execute 'reset role';

  update public.refunds set status='processed' where id=v_refund;
  if not exists(select 1 from public.refunds where id=v_refund and status='processed') then
    raise exception 'Exact matching provider confirmation did not process the refund';
  end if;

  -- Exact legacy evidence is reported verified without changing financial state.
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.role','service_role',true);
  execute 'set local role service_role';
  select a.verified,a.reason into v_audit_verified,v_audit_reason from private.audit_processed_refunds(v_refund) a;
  if v_audit_verified is distinct from true or v_audit_reason<>'provider_confirmation_matches_immutable_order' then
    raise exception 'Historical audit did not verify exact provider-confirmed refund: %',v_audit_reason;
  end if;
  execute 'reset role';

  -- Independent legacy processed rows exercise every audit failure branch.
  create temporary table _refund_audit_expected (
    refund_id text primary key default ('refund-ci-audit-' || gen_random_uuid()::text),
    case_name text not null,
    order_id text not null,
    expected_reason text not null,
    evidence_kind text not null
  ) on commit drop;
  grant select on _refund_audit_expected to service_role;

  v_audit_snapshot := jsonb_set(v_snapshot,'{order_id}',to_jsonb(v_audit_snapshot_order),false);
  insert into public.orders(
    id,user_id,items,total,country,pm,cust,status,payment_status,at,currency,
    discount,offer,delivery_fee,checkout_snapshot_version,checkout_snapshot,checkout_snapshot_hash
  ) values
    (v_audit_snapshot_order,v_buyer,'[]'::jsonb,100,'NG','card','{}'::jsonb,
      'paid','paid',(extract(epoch from now())*1000)::bigint,'NGN',0,null,0,1,v_audit_snapshot,'invalid-hash'),
    (v_audit_missing_snapshot_order,v_buyer,'[]'::jsonb,100,'NG','card','{}'::jsonb,
      'paid','paid',(extract(epoch from now())*1000)::bigint,'NGN',0,null,0,null,null,null);

  insert into _refund_audit_expected(case_name,order_id,expected_reason,evidence_kind) values
    ('amount_mismatch',v_order,'refund_amount_mismatch','amount'),
    ('currency_mismatch',v_order,'refund_currency_mismatch','currency'),
    ('missing_provider_evidence',v_order,'provider_evidence_missing','missing'),
    ('invalid_order_snapshot',v_audit_snapshot_order,'immutable_order_snapshot_invalid','snapshot'),
    ('missing_order_snapshot',v_audit_missing_snapshot_order,'immutable_order_snapshot_invalid','snapshot'),
    ('confirmation_after_processing',v_order,'provider_confirmation_after_processing','future'),
    ('confirmation_before_submission',v_order,'provider_confirmation_before_submission','before_submission'),
    ('missing_processed_timestamp',v_order,'refund_processed_timestamp_missing','missing_processed'),
    ('missing_confirmation_timestamp',v_order,'provider_confirmation_timestamp_missing','missing_confirmed'),
    ('missing_submission_timestamp',v_order,'provider_submission_timestamp_missing','missing_submitted'),
    ('caller_timestamp_spoof',v_order,'provider_confirmation_matches_immutable_order','spoof_transition');

  -- These rows model legacy persisted provider evidence. Bypass the new
  -- INSERT timestamp-authoring trigger only while seeding these rollback fixtures.
  alter table private.provider_refunds disable trigger provider_refunds_immutable_fields;
  for v_audit_case in select * from _refund_audit_expected order by case_name loop
    insert into public.refunds(id,order_id,seller_order_id,opened_by,reason,amount,processed_at,status,resolution)
    values(v_audit_case.refund_id,v_audit_case.order_id,null,v_admin,
      'Historical audit '||v_audit_case.case_name,10,'2000-01-01 00:00:00+00'::timestamptz,
      'approved','Legacy audit fixture');
    if v_audit_case.evidence_kind <> 'missing' then
      insert into private.provider_refunds(
        refund_id,payment_attempt_id,provider,idempotency_key,provider_refund_reference,
        amount_minor,currency,currency_exponent,status,submitted_at,confirmed_at
      ) values (
        v_audit_case.refund_id,
        case when v_audit_case.evidence_kind='snapshot' then null else v_attempt end,
        'paystack','refund-ci-audit-'||v_audit_case.case_name||'-'||v_audit_case.refund_id,
        'paystack-audit-'||v_audit_case.case_name||'-'||v_audit_case.refund_id,
        case when v_audit_case.evidence_kind='amount' then 999 else 1000 end,
        case when v_audit_case.evidence_kind='currency' then 'USD' else 'NGN' end,
        2,'succeeded',
        case when v_audit_case.evidence_kind='missing_submitted' then null else now()-interval '2 hours' end,
        case when v_audit_case.evidence_kind='future' then now()+interval '1 hour'
             when v_audit_case.evidence_kind='before_submission' then now()-interval '3 hours'
             when v_audit_case.evidence_kind='missing_confirmed' then null
             else now()-interval '1 hour' end
      );
    end if;
  end loop;
  alter table private.provider_refunds enable trigger provider_refunds_immutable_fields;

  if exists (
    select 1 from public.refunds r
    join _refund_audit_expected e on e.refund_id=r.id
    where r.processed_at is not null
  ) then
    raise exception 'Caller-supplied processed_at on INSERT was not discarded';
  end if;

  alter table public.refunds disable trigger refunds_require_provider_confirmation;
  update public.refunds r
     set status='processed',
         processed_at = case when e.evidence_kind='spoof_transition'
           then '2000-01-01 00:00:00+00'::timestamptz else r.processed_at end
    from _refund_audit_expected e
   where r.id=e.refund_id;
  alter table public.refunds enable trigger refunds_require_provider_confirmation;

  -- The transition timestamp is server-authored even when a caller supplies
  -- an ancient value. Once processed, attempts to change it are rejected.
  if (select processed_at from public.refunds
       where id=(select refund_id from _refund_audit_expected where evidence_kind='spoof_transition'))
       <= '2020-01-01 00:00:00+00'::timestamptz then
    raise exception 'Caller-supplied processed_at spoof was accepted on transition';
  end if;
  v_blocked := false;
  begin
    update public.refunds
       set processed_at='2001-01-01 00:00:00+00'::timestamptz
     where id=(select refund_id from _refund_audit_expected where evidence_kind='spoof_transition');
  exception when check_violation then
    v_blocked := true;
  end;
  if not v_blocked then raise exception 'Mutation of processed_at after processing was accepted'; end if;

  -- These direct edits model pre-existing legacy rows, not application writes.
  alter table public.refunds disable trigger refunds_stamp_processed_at;
  update public.refunds r
     set processed_at = case
       when e.evidence_kind='missing_processed' then null
       when e.evidence_kind='future' then now()
       else now()-interval '30 minutes'
     end
    from _refund_audit_expected e
   where r.id=e.refund_id;
  alter table public.refunds enable trigger refunds_stamp_processed_at;

  select coalesce(jsonb_agg(jsonb_build_object(
      'refund',to_jsonb(r),
      'provider',coalesce((select jsonb_agg(to_jsonb(pr) order by pr.id)
                            from private.provider_refunds pr where pr.refund_id=r.id),'[]'::jsonb),
      'payment_status',o.payment_status,
      'ledger',coalesce((select jsonb_agg(to_jsonb(le) order by le.id)
                          from public.ledger_entries le where le.order_id=o.id),'[]'::jsonb),
      'notifications',coalesce((select jsonb_agg(to_jsonb(n) order by n.id)
                                 from public.notifications n where n.data->>'refund_id'=r.id),'[]'::jsonb)
    ) order by r.id),'[]'::jsonb)
    into v_audit_state_before
    from _refund_audit_expected e
    join public.refunds r on r.id=e.refund_id
    join public.orders o on o.id=r.order_id;

  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.role','service_role',true);
  execute 'set local role service_role';
  for v_audit_case in
    select * from _refund_audit_expected
     where evidence_kind <> 'spoof_transition'
     order by case_name
  loop
    select a.verified,a.reason into v_audit_verified,v_audit_reason
      from private.audit_processed_refunds(v_audit_case.refund_id) a;
    if v_audit_verified is distinct from false
       or v_audit_reason is distinct from v_audit_case.expected_reason then
      raise exception 'Historical audit case % expected %, got verified=% reason=%',
        v_audit_case.case_name,v_audit_case.expected_reason,v_audit_verified,v_audit_reason;
    end if;
  end loop;

  select a.verified,a.reason into v_audit_verified,v_audit_reason
    from private.audit_processed_refunds(
      (select refund_id from _refund_audit_expected where evidence_kind='spoof_transition')
    ) a;
  if v_audit_verified is distinct from true
     or v_audit_reason <> 'provider_confirmation_matches_immutable_order' then
    raise exception 'Server-authored timestamp spoof fixture did not remain verifiable: %',v_audit_reason;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('refund_id',a.refund_id,'verified',a.verified,'reason',a.reason)
                            order by a.refund_id),'[]'::jsonb)
    into v_audit_first
    from private.audit_processed_refunds(null) a
   where a.refund_id in (select refund_id from _refund_audit_expected);
  select coalesce(jsonb_agg(jsonb_build_object('refund_id',a.refund_id,'verified',a.verified,'reason',a.reason)
                            order by a.refund_id),'[]'::jsonb)
    into v_audit_second
    from private.audit_processed_refunds(null) a
   where a.refund_id in (select refund_id from _refund_audit_expected);
  if v_audit_first is distinct from v_audit_second then
    raise exception 'Historical refund audit replay returned different classifications';
  end if;
  execute 'reset role';
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_admin::text,true);

  select coalesce(jsonb_agg(jsonb_build_object(
      'refund',to_jsonb(r),
      'provider',coalesce((select jsonb_agg(to_jsonb(pr) order by pr.id)
                            from private.provider_refunds pr where pr.refund_id=r.id),'[]'::jsonb),
      'payment_status',o.payment_status,
      'ledger',coalesce((select jsonb_agg(to_jsonb(le) order by le.id)
                          from public.ledger_entries le where le.order_id=o.id),'[]'::jsonb),
      'notifications',coalesce((select jsonb_agg(to_jsonb(n) order by n.id)
                                 from public.notifications n where n.data->>'refund_id'=r.id),'[]'::jsonb)
    ) order by r.id),'[]'::jsonb)
    into v_audit_state_after
    from _refund_audit_expected e
    join public.refunds r on r.id=e.refund_id
    join public.orders o on o.id=r.order_id;
  if v_audit_state_after is distinct from v_audit_state_before then
    raise exception 'Historical refund audit replay mutated fixture financial state';
  end if;

  -- Model a legacy processed row with failed provider evidence, bypassing only the
  -- current transition guard. The report must flag it and must remain read-only.
  insert into public.refunds(id,order_id,seller_order_id,opened_by,reason,amount,status,resolution)
  values(v_legacy_refund,v_order,v_seller_order,v_admin,'Legacy audit negative fixture',10,'approved','Legacy fixture');
  alter table private.provider_refunds disable trigger provider_refunds_immutable_fields;
  insert into private.provider_refunds(refund_id,payment_attempt_id,provider,idempotency_key,provider_refund_reference,
    amount_minor,currency,currency_exponent,status,submitted_at,confirmed_at)
  values(v_legacy_refund,v_attempt,'paystack','refund-ci-legacy-failed-'||v_legacy_refund,
    'paystack-ref-legacy-failed-'||v_legacy_refund,1000::bigint,'NGN',2::smallint,'failed',now(),now());
  alter table private.provider_refunds enable trigger provider_refunds_immutable_fields;
  alter table public.refunds disable trigger refunds_require_provider_confirmation;
  update public.refunds set status='processed' where id=v_legacy_refund;
  alter table public.refunds enable trigger refunds_require_provider_confirmation;

  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.role','service_role',true);
  execute 'set local role service_role';
  select a.verified,a.reason into v_audit_verified,v_audit_reason from private.audit_processed_refunds(v_legacy_refund) a;
  if v_audit_verified is distinct from false or v_audit_reason<>'provider_confirmation_incomplete' then
    raise exception 'Historical audit did not flag failed provider evidence: %',v_audit_reason;
  end if;
  execute 'reset role';
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  if (select status from public.refunds where id=v_legacy_refund)<>'processed'
     or (select payment_status from public.orders where id=v_order)<>'paid' then
    raise exception 'Read-only historical audit changed refund or order payment state';
  end if;

  -- Replay the same processed transition: it remains idempotent and creates no
  -- second provider record, ledger entry, payment-status mutation or completion notice.
  update public.refunds set status='processed' where id=v_refund;
  select count(*) into v_after_ledger from public.ledger_entries where order_id=v_order;
  if v_after_ledger <> v_before_ledger
     or (select payment_status from public.orders where id=v_order) <> 'paid'
     or (select count(*) from private.provider_refunds where refund_id=v_refund) <> 1
     or exists(select 1 from public.notifications where user_id=v_buyer and kind='refund_processed'
                and data->>'refund_id'=v_refund) then
    raise exception 'Refund processing replay produced duplicate or premature side effects';
  end if;

  -- The provider's idempotency key cannot be replayed into a second record.
  v_blocked := false;
  begin
    insert into private.provider_refunds(
      refund_id,payment_attempt_id,provider,idempotency_key,provider_refund_reference,
      amount_minor,currency,currency_exponent,status,submitted_at,confirmed_at
    ) values (
      v_refund,v_attempt,'paystack','everneed-refund-v1:'||v_refund,'paystack-ref-duplicate-'||v_refund,
      1000::bigint,'NGN',2::smallint,'succeeded',now(),now()
    );
  exception when unique_violation then
    v_blocked := true;
  end;
  if not v_blocked then raise exception 'Provider refund idempotency key replay was not rejected'; end if;
end
$test$;

rollback;
