-- Server-side commercial fee policy and quote regression checks.
-- Every fixture, approval and acceptance is transaction-local and rolled back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_seller uuid := gen_random_uuid();
  v_other uuid := gen_random_uuid();
  v_store text := gen_random_uuid()::text;
  v_plan_id text := 'plan-starter';
  v_commission_policy uuid := gen_random_uuid();
  v_delivery_hub_policy uuid := gen_random_uuid();
  v_delivery_direct_policy uuid := gen_random_uuid();
  v_duplicate_policy uuid := gen_random_uuid();
  v_offer text := gen_random_uuid()::text;
  v_unconfigured_offer text := gen_random_uuid()::text;
  v_cap_policy uuid := gen_random_uuid();
  v_cap_overlap uuid := gen_random_uuid();
  v_cap_evidence jsonb;
  v_quote jsonb;
  v_policy_view jsonb;
  v_failed boolean;
  v_fn oid;
  v_def text;
begin
  if to_regclass('private.commercial_fee_policies') is null
     or to_regclass('private.commercial_fee_policy_revocations') is null
     or to_regclass('private.seller_fee_policy_acceptances') is null
     or to_regclass('private.offer_campaign_cap_policies') is null
     or to_regclass('private.offer_campaign_cap_revocations') is null then
    raise exception 'FAIL: commercial fee policy tables are missing';
  end if;

  if not (select relrowsecurity from pg_class where oid='private.commercial_fee_policies'::regclass)
     or not (select relrowsecurity from pg_class where oid='private.commercial_fee_policy_revocations'::regclass)
     or not (select relrowsecurity from pg_class where oid='private.seller_fee_policy_acceptances'::regclass)
     or not (select relrowsecurity from pg_class where oid='private.offer_campaign_cap_policies'::regclass)
     or not (select relrowsecurity from pg_class where oid='private.offer_campaign_cap_revocations'::regclass) then
    raise exception 'FAIL: private commercial policy tables must have RLS enabled';
  end if;

  if has_table_privilege('anon','private.commercial_fee_policies','select')
     or has_table_privilege('authenticated','private.commercial_fee_policies','insert')
     or has_table_privilege('service_role','private.commercial_fee_policies','select')
     or has_table_privilege('anon','private.commercial_fee_policy_revocations','insert')
     or has_table_privilege('authenticated','private.seller_fee_policy_acceptances','insert')
     or has_table_privilege('service_role','private.seller_fee_policy_acceptances','select')
     or has_table_privilege('anon','private.offer_campaign_cap_policies','select')
     or has_table_privilege('authenticated','private.offer_campaign_cap_policies','insert')
     or has_table_privilege('service_role','private.offer_campaign_cap_revocations','select') then
    raise exception 'FAIL: API roles have direct access to private fee policy evidence';
  end if;

  v_fn := to_regprocedure('public.accept_seller_fee_policy(text,uuid)');
  if v_fn is null
     or not has_function_privilege('authenticated',v_fn,'execute')
     or has_function_privilege('anon',v_fn,'execute')
     or has_function_privilege('service_role',v_fn,'execute') then
    raise exception 'FAIL: seller fee acceptance RPC ACL is not authenticated-only';
  end if;

  v_fn := to_regprocedure('public.get_current_seller_fee_policy(text,text,text)');
  if v_fn is null
     or not has_function_privilege('authenticated',v_fn,'execute')
     or has_function_privilege('anon',v_fn,'execute')
     or has_function_privilege('service_role',v_fn,'execute') then
    raise exception 'FAIL: seller fee policy read RPC ACL is not authenticated-only';
  end if;

  foreach v_def in array array[
    'private.commercial_expected_currency_exponent(text)',
    'private.commercial_commission_minor(bigint,numeric)',
    'private.resolve_commercial_fee_policy(text,text,text,text,text,timestamp with time zone)',
    'private.build_commercial_fee_quote(text,text,text,jsonb,timestamp with time zone,text,bigint,bigint,bigint,bigint)',
    'private.resolve_offer_campaign_cap_policy(text,text,timestamp with time zone)',
    'private.assert_offer_campaign_caps(text,text,bigint,bigint,bigint,bigint,timestamp with time zone)',
    'private.extend_offer_campaign_reservation_for_subsidy(uuid,bigint)'
  ] loop
    v_fn := to_regprocedure(v_def);
    if v_fn is null
       or has_function_privilege('anon',v_fn,'execute')
       or has_function_privilege('authenticated',v_fn,'execute')
       or has_function_privilege('service_role',v_fn,'execute')
       or not exists(select 1 from pg_proc p where p.oid=v_fn and p.prosecdef and 'search_path=""'=any(p.proconfig)) then
      raise exception 'FAIL: private quote helper ACL or SECURITY DEFINER search_path is unsafe: %',v_def;
    end if;
  end loop;

  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_admin,'authenticated','authenticated','fee-ci-admin-'||v_admin||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()),
    (v_seller,'authenticated','authenticated','fee-ci-seller-'||v_seller||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()),
    (v_other,'authenticated','authenticated','fee-ci-other-'||v_other||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  insert into public.profiles(id,name,email,role)
  values
    (v_admin,'Fee CI Admin','fee-ci-admin-'||v_admin||'@example.test','admin'),
    (v_seller,'Fee CI Seller','fee-ci-seller-'||v_seller||'@example.test','merchant'),
    (v_other,'Fee CI Other','fee-ci-other-'||v_other||'@example.test','merchant')
  on conflict(id) do update
    set name=excluded.name,email=excluded.email,role=excluded.role;

  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(v_store,v_seller,'fee-ci-'||v_store,'Fee CI Store','approved','live','NG','Africa/Lagos');

  insert into public.offers(id,name,kind,value,scope,active)
  values(v_offer,'Commercial cap fixture','fixed',1,'all',true),
        (v_unconfigured_offer,'Unconfigured cap fixture','fixed',1,'all',true);
  insert into private.offer_campaign_cap_policies(
    id,offer_id,currency,policy_version,max_discount_minor,max_discount_bps,
    max_delivery_subsidy_minor,max_delivery_subsidy_bps,effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_cap_policy,v_offer,'NGN','CAP-TEST-01',2500,2500,500,5000,
    now()-interval '1 day',v_admin,now()-interval '1 hour','owner-approved-test-fixture'
  );

  insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
  values(v_store,v_plan_id,'active',now()-interval '1 day',now()+interval '30 days');

  -- No policy is not a free quote: the server helper must fail closed.
  v_failed := false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','hub',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
      now()
    );
  exception when sqlstate 'P0001' then
    v_failed := position('No unique approved delivery fee policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: missing delivery policy did not fail closed'; end if;

  insert into private.commercial_fee_policies(
    id,policy_kind,policy_version,country,currency,route,currency_exponent,
    delivery_fee_minor,minimum_delivery_basket_minor,small_order_fee_minor,effective_from,approved_by,approved_at,approval_reference
  ) values
    (v_delivery_hub_policy,'delivery','NG-HUB-2026-01','NG','NGN','hub',2,350,300000,30000,now()-interval '2 days',v_admin,now()-interval '1 day','owner-approval-fixture-hub'),
    (v_delivery_direct_policy,'delivery','NG-DIRECT-2026-01','NG','NGN','direct',2,0,300000,30000,now()-interval '2 days',v_admin,now()-interval '1 day','owner-approval-fixture-direct');

  v_failed := false;
  begin
    perform private.resolve_commercial_fee_policy(
      'delivery','NG','NGN','hub',null,now()-interval '36 hours'
    );
  exception when sqlstate 'P0001' then
    v_failed := position('No unique approved delivery fee policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: policy approval was applied retroactively to a pre-approval quote'; end if;

  -- A delivery tariff alone is insufficient; seller commission must also be approved.
  v_failed := false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','hub',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
      now()
    );
  exception when sqlstate 'P0001' then
    v_failed := position('No unique approved commission fee policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: missing commission policy did not fail closed'; end if;

  insert into private.commercial_fee_policies(
    id,policy_kind,policy_version,country,currency,route,currency_exponent,
    seller_plan_id,commission_rate_pct,minimum_commission_minor,seller_terms_version,effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_commission_policy,'commission','NG-COMMISSION-2026-01','NG','NGN','any',2,
    v_plan_id,10.25,30000,'seller-fees-v1',now()-interval '2 days',v_admin,now()-interval '1 day','owner-approval-fixture-commission'
  );

  perform set_config('request.jwt.claim.sub',v_seller::text,true);
  v_policy_view:=public.get_current_seller_fee_policy(v_store,'NG','NGN');
  if v_policy_view->>'policy_id'<>v_commission_policy::text
     or v_policy_view->>'seller_plan_id'<>v_plan_id
     or (v_policy_view->>'commission_rate_pct')::numeric<>10.25
     or (v_policy_view->>'minimum_commission_minor')::bigint<>30000
     or v_policy_view->>'seller_terms_version'<>'seller-fees-v1' then
    raise exception 'FAIL: current seller could not read the exact approved commission policy';
  end if;

  perform set_config('request.jwt.claim.sub',v_other::text,true);
  v_failed:=false;
  begin
    perform public.get_current_seller_fee_policy(v_store,'NG','NGN');
  exception when sqlstate 'P0001' then
    v_failed:=position('Only the current store owner' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: non-owner could read the store commission policy'; end if;

  -- A commission schedule is not chargeable until this exact store owner accepts it.
  v_failed := false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','hub',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
      now()
    );
  exception when sqlstate 'P0001' then
    v_failed := position('has not accepted' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: unaccepted seller commission policy was used'; end if;

  perform set_config('request.jwt.claim.sub',v_other::text,true);
  v_failed := false;
  begin
    perform public.accept_seller_fee_policy(v_store,v_commission_policy);
  exception when sqlstate 'P0001' then
    v_failed := position('Only the current store owner' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: a non-owner accepted the store commission policy'; end if;

  perform set_config('request.jwt.claim.sub',v_seller::text,true);
  perform public.accept_seller_fee_policy(v_store,v_commission_policy);

  -- A seller plan change must not keep charging the previously accepted plan policy.
  update public.store_subscriptions set plan_id='plan-growth' where store_id=v_store;
  v_failed:=false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','hub',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
      now()
    );
  exception when sqlstate 'P0001' then
    v_failed:=position('No unique approved commission fee policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: commission quote did not resolve against the seller current plan'; end if;
  update public.store_subscriptions set plan_id=v_plan_id where store_id=v_store;

  v_failed := false;
  begin
    perform private.resolve_commercial_fee_policy(
      'commission','NG','NGN','any',v_store,now()-interval '1 hour'
    );
  exception when sqlstate 'P0001' then
    v_failed := position('has not accepted' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: seller acceptance was applied retroactively to a pre-acceptance quote'; end if;

  v_quote := private.build_commercial_fee_quote(
    'NG','NGN','hub',
    jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
    now()
  );
  if (v_quote->'delivery'->>'amount_minor')::bigint <> 30350
     or (v_quote->'delivery'->>'small_order_fee_minor')::bigint <> 30000
     or (v_quote->'sellers'->0->>'commission_minor')::bigint <> 30000
     or v_quote->'sellers'->0->>'seller_plan_id' <> v_plan_id
     or v_quote->'sellers'->0->>'commission_policy_version' <> 'NG-COMMISSION-2026-01'
     or (v_quote->'totals'->>'commission_minor')::bigint <> 30000
     or v_quote->>'currency_exponent' <> '2' then
    raise exception 'FAIL: approved route delivery and commission quote/rounding is incorrect: %',v_quote;
  end if;

  v_quote := private.build_commercial_fee_quote(
    'NG','NGN','direct',
    jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(300000))),
    now()
  );
  if (v_quote->'delivery'->>'amount_minor')::bigint <> 0
     or (v_quote->'delivery'->>'small_order_fee_minor')::bigint <> 0 then
    raise exception 'FAIL: explicitly approved zero-fee route was not preserved at the minimum basket boundary';
  end if;

  v_quote := private.build_commercial_fee_quote(
    'NG','NGN','hub',
    jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(300000))),
    now()
  );
  if (v_quote->'delivery'->>'amount_minor')::bigint <> 350
     or (v_quote->'delivery'->>'small_order_fee_minor')::bigint <> 0 then
    raise exception 'FAIL: hub small-order fee remained applied at the minimum basket boundary';
  end if;

  -- The quote and v2 allocator both round each item before seller aggregation.
  v_quote := private.build_commercial_fee_quote(
    'NG','NGN','direct',
    jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(5,5,5))),
    now()
  );
  if (v_quote->'sellers'->0->>'commission_percentage_minor')::bigint <> 3
     or (v_quote->'sellers'->0->>'commission_minor')::bigint <> 30000 then
    raise exception 'FAIL: per-item rounding or the currency-specific minimum commission was not preserved';
  end if;

  -- Approved policy rows cannot be rewritten; revocation is a separate append-only record.
  v_failed := false;
  begin
    update private.commercial_fee_policies set commission_rate_pct=11 where id=v_commission_policy;
  exception when sqlstate '55000' then
    v_failed := true;
  end;
  if not v_failed then raise exception 'FAIL: approved commission policy was mutable'; end if;

  insert into private.commercial_fee_policy_revocations(policy_id,revoked_by,reason,approval_reference)
  values(v_delivery_hub_policy,v_admin,'Emergency test revocation','owner-revocation-fixture');

  v_failed := false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','hub',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
      now()
    );
  exception when sqlstate 'P0001' then
    v_failed := position('No unique approved delivery fee policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: revoked delivery policy remained quoteable'; end if;

  insert into private.commercial_fee_policies(
    id,policy_kind,policy_version,country,currency,route,currency_exponent,
    delivery_fee_minor,minimum_delivery_basket_minor,small_order_fee_minor,effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_duplicate_policy,'delivery','NG-DIRECT-2026-02','NG','NGN','direct',2,
    25,300000,30000,now()-interval '1 day',v_admin,now(),'owner-approval-fixture-duplicate'
  );

  v_failed := false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','direct',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
      now()
    );
  exception when sqlstate 'P0001' then
    v_failed := position('No unique approved delivery fee policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: overlapping active fee policies did not fail closed'; end if;

  -- Keep the overlap regression above, then append-only revoke the duplicate fixture
  -- so later quote-cap assertions exercise cap enforcement rather than ambiguity.
  insert into private.commercial_fee_policy_revocations(
    policy_id,revoked_by,reason,approval_reference
  ) values(
    v_duplicate_policy,v_admin,
    'Remove duplicate fixture after overlap fail-closed assertion',
    'test-060-duplicate-policy-cleanup'
  );

  -- Confirm the fixture cleanup restored exactly one active DIRECT delivery policy.
  v_quote:=private.build_commercial_fee_quote(
    'NG','NGN','direct',
    jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10001))),
    now()
  );
  if v_quote->'delivery'->>'policy_version'<>'NG-DIRECT-2026-01' then
    raise exception 'FAIL: duplicate policy fixture revocation did not restore the original direct policy.';
  end if;

  -- Cap boundaries: both amount and percentage ceilings apply, with no invented production defaults.
  v_cap_evidence:=private.assert_offer_campaign_caps(v_offer,'NGN',10000,2500,1000,500,now());
  if v_cap_evidence->>'policy_id'<>v_cap_policy::text
     or (v_cap_evidence->>'discount_minor')::bigint<>2500
     or (v_cap_evidence->>'delivery_subsidy_minor')::bigint<>500 then
    raise exception 'FAIL: exact discount and delivery-subsidy cap boundaries were not evidenced.';
  end if;

  if v_cap_evidence->>'approved_by'<>v_admin::text
     or v_cap_evidence->>'approval_reference'<>'owner-approved-test-fixture' then
    raise exception 'FAIL: resolved cap evidence omitted the exact approver identity or approval reference.';
  end if;

  -- The quote builder enforces the same caps before a shopper quote can be returned.
  v_quote:=private.build_commercial_fee_quote(
    'NG','NGN','direct',
    jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10000))),
    now(),v_offer,10000,2500,1000,500
  );
  if v_quote->'offer_campaign_caps'->>'approved_by'<>v_admin::text
     or (v_quote->'offer_campaign_caps'->>'discount_minor')::bigint<>2500
     or (v_quote->'offer_campaign_caps'->>'delivery_subsidy_minor')::bigint<>500 then
    raise exception 'FAIL: quote builder did not return immutable cap evidence with the exact approver.';
  end if;

  v_failed:=false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','direct',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10000))),
      now(),v_offer,10000,2501,1000,0
    );
  exception when sqlstate 'P0001' then
    v_failed:=position('cap' in lower(sqlerrm))>0;
  end;
  if not v_failed then raise exception 'FAIL: quote builder returned a discount above the approved campaign cap.'; end if;

  v_failed:=false;
  begin
    perform private.build_commercial_fee_quote(
      'NG','NGN','direct',
      jsonb_build_array(jsonb_build_object('store_id',v_store,'commission_basis_items',jsonb_build_array(10000))),
      now(),v_unconfigured_offer,10000,1,1000,0
    );
  exception when sqlstate 'P0001' then
    v_failed:=position('No unique approved offer campaign cap policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: quote builder allowed a positive discount without an approved cap policy.'; end if;

  v_failed:=false;
  begin
    perform private.assert_offer_campaign_caps(v_offer,'NGN',10000,2501,1000,0,now());
  exception when sqlstate 'P0001' then
    v_failed:=position('amount cap' in sqlerrm)>0 or position('percentage cap' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: discount amount/percentage cap overrun was accepted.'; end if;

  v_failed:=false;
  begin
    perform private.assert_offer_campaign_caps(v_offer,'NGN',10000,0,1000,501,now());
  exception when sqlstate 'P0001' then
    v_failed:=position('amount cap' in sqlerrm)>0 or position('percentage cap' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: delivery-subsidy amount/percentage cap overrun was accepted.'; end if;

  v_failed:=false;
  begin
    perform private.assert_offer_campaign_caps(v_unconfigured_offer,'NGN',10000,1,1000,0,now());
  exception when sqlstate 'P0001' then
    v_failed:=position('No unique approved offer campaign cap policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: a positive discount without an approved cap policy did not fail closed.'; end if;

  insert into private.offer_campaign_cap_policies(
    id,offer_id,currency,policy_version,max_delivery_subsidy_minor,max_delivery_subsidy_bps,
    effective_from,approved_by,approved_at,approval_reference
  ) values(
    v_cap_overlap,v_offer,'NGN','CAP-TEST-02',500,5000,
    now()-interval '1 day',v_admin,now(),'owner-approved-overlap-fixture'
  );
  v_failed:=false;
  begin
    perform private.assert_offer_campaign_caps(v_offer,'NGN',10000,2500,1000,500,now());
  exception when sqlstate 'P0001' then
    v_failed:=position('No unique approved offer campaign cap policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: overlapping approved cap policies did not fail closed.'; end if;

  v_failed:=false;
  begin
    update private.offer_campaign_cap_policies set max_discount_minor=999999 where id=v_cap_policy;
  exception when sqlstate '55000' then v_failed:=true;
  end;
  if not v_failed then raise exception 'FAIL: approved offer campaign cap policy was mutable.'; end if;

  insert into private.offer_campaign_cap_revocations(policy_id,revoked_by,reason,approval_reference)
  values
    (v_cap_policy,v_admin,'Test cap policy revocation','owner-cap-revocation-fixture'),
    (v_cap_overlap,v_admin,'Test overlapping cap policy revocation','owner-cap-overlap-revocation-fixture');
  v_failed:=false;
  begin
    perform private.assert_offer_campaign_caps(v_offer,'NGN',10000,2500,1000,500,now());
  exception when sqlstate 'P0001' then
    v_failed:=position('No unique approved offer campaign cap policy' in sqlerrm)>0;
  end;
  if not v_failed then raise exception 'FAIL: revoked cap policy remained quoteable.'; end if;

  select pg_get_functiondef('private.guard_snapshot_v2_store_totals()'::regprocedure) into v_def;
  if v_def is null or v_def not like '%assert_offer_campaign_caps%'
     or v_def not like '%delivery_subsidy_minor%'
     or v_def not like '%extend_offer_campaign_reservation_for_subsidy%' then
    raise exception 'FAIL: immutable snapshot insert guard does not enforce and retain approved offer cap evidence.';
  end if;

  raise notice 'PASS: commercial fee policy and per-offer discount/delivery-subsidy cap approval, boundaries, immutability and fail-closed controls';
end
$$;

rollback;
