-- FIN-02A end-to-end atomic card checkout wrapper fixture. Everything rolls back.
begin;
set local role postgres;
select set_config('request.jwt.claim.role','service_role',true);

do $$
declare
  v_uid uuid;
  v_offer text:=gen_random_uuid()::text;
  v_product text:=gen_random_uuid()::text;
  v_order jsonb;
  v_order_id text;
  v_snapshot jsonb;
  v_reservation bigint;
  v_rate numeric;
  v_commission bigint;
  v_payable bigint;
  v_attempt jsonb;
  v_attempt_id uuid;
  v_reference text;
  v_amount_minor bigint;
  v_txid text:=gen_random_uuid()::text;
  v_settlement jsonb;
  v_journal uuid;
  v_debits numeric;
  v_credits numeric;
begin
  v_uid:=gen_random_uuid();
  insert into auth.users(id,aud,role,email,encrypted_password,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values(v_uid,'authenticated','authenticated','fin02a-fixture-'||v_uid::text||'@example.test','',
    '{}'::jsonb,'{}'::jsonb,now(),now());

  insert into public.offers(id,name,kind,value,scope,active)
  values(v_offer,'Atomic wrapper fixture','fixed',20,'all',true);
  insert into private.offer_campaign_budgets(offer_id,currency,approved_budget_minor,approved_by,approval_note)
  values(v_offer,'NGN',3000,gen_random_uuid(),'Approved rollback fixture budget');

  insert into public.products(id,name,col,price,store_id,status,stock,track_stock)
  values(v_product,'FIN02A Atomic Test Product','other',100,'everneed-official','published',null,false);

  -- Official-store checkout is commission-exempt but still requires an explicit route tariff.
  insert into private.commercial_fee_policies(
    policy_kind,policy_version,country,currency,route,currency_exponent,
    delivery_fee_minor,effective_from,approved_by,approved_at,approval_reference
  ) values
    ('delivery','FIN02A-NG-HUB-CI','NG','NGN','hub',2,0,now()-interval '1 day',v_uid,now()-interval '1 minute','fin02a-ci-zero-hub'),
    ('delivery','FIN02A-NG-DIRECT-CI','NG','NGN','direct',2,0,now()-interval '1 day',v_uid,now()-interval '1 minute','fin02a-ci-zero-direct');

  v_order := public.create_order_with_financial_snapshot_v2(
    v_uid,
    jsonb_build_array(jsonb_build_object('id',v_product,'size','','qty',1)),
    'NG','card',
    jsonb_build_object('name','Test Buyer','phone','0000000000','street','Test Road','city','Test City','state','Test State'),
    1,'NGN',20,
    jsonb_build_object('id',v_offer,'code',null,'name','Atomic wrapper fixture','kind','fixed','value',20),
    0,null,
    jsonb_build_object('fx_rate',1,'fx_source','test fixture','fx_fetched_at',now(),'markup_percent',0,'currency_exponent',2,'pricing_policy_version','test-pricing-v1')
  );
  v_order_id:=v_order->>'id';
  v_snapshot:=v_order->'financial_snapshot_v2';
  if v_order_id is null or v_snapshot->>'schema_version'<>'2' then
    raise exception 'Atomic wrapper did not return the v2 snapshot.';
  end if;
  select commission_rate into v_rate from public.order_item_fees f
    join public.order_items i on i.id=f.order_item_id where i.order_id=v_order_id;
  v_commission:=(v_snapshot->'amounts'->>'commission_minor')::bigint;
  v_payable:=(v_snapshot->'amounts'->>'seller_payable_minor')::bigint;
  if (v_snapshot->'amounts'->>'gross_merchandise_minor')::bigint<>10000
     or (v_snapshot->'amounts'->>'net_merchandise_minor')::bigint<>8000
     or (v_snapshot->'amounts'->>'platform_funded_discount_minor')::bigint<>2000
     or v_commission<>round(10000*v_rate/100)::bigint
     or v_payable<>10000-v_commission then
    raise exception 'Atomic wrapper allocation values do not reconcile with persisted commission policy.';
  end if;
  if not exists(select 1 from private.order_financial_snapshots_v2 where order_id=v_order_id)
     or not exists(select 1 from public.orders where id=v_order_id and financial_offer_id=v_offer and checkout_snapshot_version=1) then
    raise exception 'Order quote, promotion identity or immutable v2 snapshot not persisted.';
  end if;
  select amount_minor into v_reservation from private.offer_budget_reservations where order_id=v_order_id;
  if v_reservation<>2000 then raise exception 'Platform campaign budget hold is not exact.'; end if;

  -- Exercise the exact payment-attempt and verified settlement path using the
  -- snapshot produced by the atomic card checkout wrapper above.
  v_attempt:=public.create_payment_attempt(v_order_id,v_uid,'fin02a-atomic-'||gen_random_uuid()::text);
  v_attempt_id:=(v_attempt->>'attempt_id')::uuid;
  v_reference:=v_attempt->>'reference';
  v_amount_minor:=(v_attempt->>'amount_minor')::bigint;
  if v_amount_minor<>(v_snapshot->'amounts'->>'total_minor')::bigint then
    raise exception 'Payment attempt amount does not match the wrapper-created v2 snapshot.';
  end if;
  perform public.record_payment_attempt_initialization(v_attempt_id,true,'atomic checkout fixture initialization',null);
  v_settlement:=public.settle_verified_payment_attempt(v_reference,v_txid,v_amount_minor,'NGN');
  if v_settlement->>'result'<>'paid' then
    raise exception 'Verified settlement could not consume wrapper-created v2 snapshot: %',v_settlement;
  end if;
  if not exists(select 1 from public.orders where id=v_order_id and payment_status='paid')
     or not exists(select 1 from private.payment_attempts where id=v_attempt_id and status='succeeded') then
    raise exception 'Wrapper-created order/payment attempt did not reach the verified paid state.';
  end if;
  select id into v_journal from private.finance_journals
   where source_type='payment_settlement' and source_id=v_order_id and idempotency_key=v_reference;
  if v_journal is null then
    raise exception 'Verified settlement did not journal the wrapper-created card order.';
  end if;
  select coalesce(sum(case when direction='debit' then amount_minor else 0 end),0),
         coalesce(sum(case when direction='credit' then amount_minor else 0 end),0)
    into v_debits,v_credits from private.finance_journal_lines where journal_id=v_journal;
  if v_debits<>v_amount_minor+2000 or v_credits<>v_payable+v_commission then
    raise exception 'Wrapper-created settlement journal does not reconcile: debit %, credit %.',v_debits,v_credits;
  end if;
end
$$;
rollback;
