-- FIN-02A scoped-offer eligibility and explicit checkout-rounding regression.
-- All fixture rows and budget reservations roll back.
begin;
set local role postgres;
select set_config('request.jwt.claim.role','service_role',true);

do $$
declare
  v_uid uuid:=gen_random_uuid();
  v_store text:='everneed-official';
  v_offer text:=gen_random_uuid()::text;
  v_product_eligible text:=gen_random_uuid()::text;
  v_product_other text:=gen_random_uuid()::text;
  v_order text:=gen_random_uuid()::text;
  v_so text:=gen_random_uuid()::text;
  v_item_eligible text:=gen_random_uuid()::text;
  v_item_other text:=gen_random_uuid()::text;
  v_v1 jsonb;
  v_snapshot jsonb;
  v_eligible_discount bigint;
  v_other_discount bigint;
  v_round_product text:=gen_random_uuid()::text;
  v_round_order text:=gen_random_uuid()::text;
  v_round_so text:=gen_random_uuid()::text;
  v_round_item_a text:=gen_random_uuid()::text;
  v_round_item_b text:=gen_random_uuid()::text;
  v_positive_order text:=gen_random_uuid()::text;
  v_positive_so text:=gen_random_uuid()::text;
  v_positive_item_a text:=gen_random_uuid()::text;
  v_positive_item_b text:=gen_random_uuid()::text;
  v_positive_snapshot jsonb;
  v_negative_snapshot jsonb;
  v_definition text;
  v_attempt jsonb;
  v_attempt_id uuid;
  v_reference text;
  v_amount_minor bigint;
  v_result jsonb;
  v_journal_id uuid;
  v_debits numeric;
  v_credits numeric;
begin
  insert into auth.users(id,aud,role,email,encrypted_password,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values(v_uid,'authenticated','authenticated','fin02a-scoped-'||v_uid::text||'@example.test','',
    '{}'::jsonb,'{}'::jsonb,now(),now());

  insert into public.products(id,name,col,price,store_id,status,stock,track_stock)
  values
    (v_product_eligible,'Eligible collection item','eligible',100,v_store,'published',null,false),
    (v_product_other,'Outside collection item','other',100,v_store,'published',null,false),
    (v_round_product,'Fractional rounding item','other',1.01,v_store,'published',null,false);

  insert into public.offers(id,name,kind,value,scope,target,active)
  values(v_offer,'Scoped collection fixture','fixed',20,'collection','eligible',true);
  insert into private.offer_campaign_budgets(
    offer_id,currency,approved_budget_minor,approved_by,approval_note
  ) values(v_offer,'NGN',5000,v_uid,'Rollback-only scoped allocation fixture');

  v_v1:=jsonb_build_object(
    'schema_version',1,'order_id',v_order,'user_id',v_uid,'currency','NGN','currency_exponent',2,
    'pricing',jsonb_build_object('fx_rate',1,'fx_source','fixture','fx_fetched_at',now(),
      'markup_percent',0,'effective_rate',1,'pricing_policy_version','fixture-v1'),
    'amounts',jsonb_build_object('gross_merchandise_minor',20000,
      'recorded_order_discount_minor',2000,'allocated_discount_minor',2000,
      'rounding_adjustment_minor',0,'net_merchandise_minor',18000,
      'delivery_fee_minor',0,'total_minor',18000),
    'items',jsonb_build_array(
      jsonb_build_object('order_item_id',v_item_eligible,'product_id',v_product_eligible,'gross_minor',10000,'net_refundable_minor',9000),
      jsonb_build_object('order_item_id',v_item_other,'product_id',v_product_other,'gross_minor',10000,'net_refundable_minor',9000)
    )
  );
  insert into public.orders(
    id,user_id,items,total,country,pm,cust,status,payment_status,at,currency,
    discount,offer,delivery_fee,financial_offer_id,checkout_snapshot_version,
    checkout_snapshot,checkout_snapshot_hash
  ) values(
    v_order,v_uid,'[]'::jsonb,180,'NG','card','{}'::jsonb,
    'awaiting_payment','awaiting_payment',(extract(epoch from now())*1000)::bigint,'NGN',
    20,jsonb_build_object('name','Scoped collection fixture','kind','fixed','value',20),
    0,v_offer,1,v_v1,encode(extensions.digest(convert_to(v_v1::text,'UTF8'),'sha256'),'hex')
  );
  insert into private.order_financial_quote_context(order_id,quote_context)
  values(v_order,jsonb_build_object('schema_version',1,'quoted_at',now(),
    'offer',jsonb_build_object('id',v_offer,'scope','collection','target','eligible'),
    'items',jsonb_build_array(
      jsonb_build_object('product_id',v_product_eligible,'store_id',v_store,'category','eligible'),
      jsonb_build_object('product_id',v_product_other,'store_id',v_store,'category','other')
    ),'seller_consents','[]'::jsonb));
  insert into public.seller_orders(id,order_id,store_id,subtotal)
  values(v_so,v_order,v_store,200);
  insert into public.order_items(
    id,order_id,seller_order_id,product_id,store_id,name,size,unit_price,qty,line_total
  ) values
    (v_item_eligible,v_order,v_so,v_product_eligible,v_store,'Eligible collection item',null,100,1,100),
    (v_item_other,v_order,v_so,v_product_other,v_store,'Outside collection item',null,100,1,100);
  insert into public.order_item_fees(order_item_id,commission_rate,commission_amount)
  values(v_item_eligible,10,10),(v_item_other,10,10);

  v_snapshot:=private.build_order_financial_snapshot_v2(v_order);
  select (e->>'discount_minor')::bigint into v_eligible_discount
  from jsonb_array_elements(v_snapshot->'items') e
  where e->>'order_item_id'=v_item_eligible;
  select (e->>'discount_minor')::bigint into v_other_discount
  from jsonb_array_elements(v_snapshot->'items') e
  where e->>'order_item_id'=v_item_other;
  if v_eligible_discount<>2000 or v_other_discount<>0 then
    raise exception 'Collection offer leaked to an ineligible line: eligible %, ineligible %',
      v_eligible_discount,v_other_discount;
  end if;
  if (v_snapshot->'amounts'->>'discount_minor')::bigint<>2000
     or (v_snapshot->'amounts'->>'platform_funded_discount_minor')::bigint<>2000
     or (v_snapshot->'amounts'->>'rounding_adjustment_minor')::bigint<>0 then
    raise exception 'Scoped promotion totals or funding split do not reconcile: %',v_snapshot->'amounts';
  end if;

  -- Negative rounding: two lines round individually to 101 minor units (202 total),
  -- while the aggregate checkout quote rounds to 201. No offer exists.
  v_v1:=jsonb_build_object(
    'schema_version',1,'order_id',v_round_order,'user_id',v_uid,'currency','NGN','currency_exponent',2,
    'pricing',jsonb_build_object('fx_rate',1,'fx_source','fixture','fx_fetched_at',now(),
      'markup_percent',0,'effective_rate',1,'pricing_policy_version','fixture-v1'),
    'amounts',jsonb_build_object('gross_merchandise_minor',202,
      'recorded_order_discount_minor',0,'allocated_discount_minor',0,
      'rounding_adjustment_minor',0,'net_merchandise_minor',201,
      'delivery_fee_minor',0,'total_minor',201),
    'items',jsonb_build_array()
  );
  insert into public.orders(
    id,user_id,items,total,country,pm,cust,status,payment_status,at,currency,
    discount,offer,delivery_fee,checkout_snapshot_version,checkout_snapshot,checkout_snapshot_hash
  ) values(
    v_round_order,v_uid,'[]'::jsonb,2.01,'NG','card','{}'::jsonb,
    'awaiting_payment','awaiting_payment',(extract(epoch from now())*1000)::bigint,'NGN',
    0,null,0,1,v_v1,encode(extensions.digest(convert_to(v_v1::text,'UTF8'),'sha256'),'hex')
  );
  insert into private.order_financial_quote_context(order_id,quote_context)
  values(v_round_order,jsonb_build_object('schema_version',1,'quoted_at',now(),'offer',null,
    'items',jsonb_build_array(
      jsonb_build_object('product_id',v_round_product,'store_id',v_store,'category','other'),
      jsonb_build_object('product_id',v_round_product,'store_id',v_store,'category','other')
    ),'seller_consents','[]'::jsonb));
  insert into public.seller_orders(id,order_id,store_id,subtotal)
  values(v_round_so,v_round_order,v_store,2.012);
  insert into public.order_items(
    id,order_id,seller_order_id,product_id,store_id,name,size,unit_price,qty,line_total
  ) values
    (v_round_item_a,v_round_order,v_round_so,v_round_product,v_store,'Fractional line A',null,1.006,1,1.006),
    (v_round_item_b,v_round_order,v_round_so,v_round_product,v_store,'Fractional line B',null,1.006,1,1.006);
  insert into public.order_item_fees(order_item_id,commission_rate,commission_amount)
  values(v_round_item_a,10,0.10),(v_round_item_b,10,0.10);
  v_negative_snapshot:=private.build_order_financial_snapshot_v2(v_round_order);
  if (v_negative_snapshot->'amounts'->>'discount_minor')::bigint<>0
     or (v_negative_snapshot->'amounts'->>'rounding_adjustment_minor')::bigint<>-1
     or (v_negative_snapshot->'amounts'->>'net_merchandise_minor')::bigint<>201
     or (v_negative_snapshot->'amounts'->>'platform_funded_discount_minor')::bigint<>0 then
    raise exception 'Negative rounding was misclassified as an offer discount: %',v_negative_snapshot->'amounts';
  end if;

  v_attempt:=public.create_payment_attempt(v_round_order,v_uid,'fin02a-rounding-negative-'||gen_random_uuid()::text);
  v_attempt_id:=(v_attempt->>'attempt_id')::uuid;
  v_reference:=v_attempt->>'reference';
  v_amount_minor:=(v_attempt->>'amount_minor')::bigint;
  perform public.record_payment_attempt_initialization(v_attempt_id,true,'rounding fixture initialization',null);
  v_result:=public.settle_verified_payment_attempt(v_reference,'fin02a-rounding-negative-tx-'||gen_random_uuid()::text,v_amount_minor,'NGN');
  if v_result->>'result' not in ('paid','already','already_settled') then
    raise exception 'Negative-rounding settlement failed: %',v_result;
  end if;
  select id into v_journal_id from private.finance_journals
   where source_type='payment_settlement' and source_id=v_round_order and idempotency_key=v_reference;
  select coalesce(sum(case when direction='debit' then amount_minor else 0 end),0),
         coalesce(sum(case when direction='credit' then amount_minor else 0 end),0)
    into v_debits,v_credits from private.finance_journal_lines where journal_id=v_journal_id;
  if v_journal_id is null or v_debits<>202 or v_credits<>202
     or not exists(
       select 1 from private.finance_journal_lines l
       join private.finance_accounts a on a.id=l.account_id
       where l.journal_id=v_journal_id and a.account_code='expense.checkout_rounding'
         and l.direction='debit' and l.amount_minor=1
     ) then
    raise exception 'Negative rounding journal is not balanced or lacks the explicit expense line: debit %, credit %',v_debits,v_credits;
  end if;

  -- Positive rounding: line values total 200 minor units, aggregate quote is 201.
  v_v1:=jsonb_build_object(
    'schema_version',1,'order_id',v_positive_order,'user_id',v_uid,'currency','NGN','currency_exponent',2,
    'pricing',jsonb_build_object('fx_rate',1,'fx_source','fixture','fx_fetched_at',now(),
      'markup_percent',0,'effective_rate',1,'pricing_policy_version','fixture-v1'),
    'amounts',jsonb_build_object('gross_merchandise_minor',200,
      'recorded_order_discount_minor',0,'allocated_discount_minor',0,
      'rounding_adjustment_minor',0,'net_merchandise_minor',201,
      'delivery_fee_minor',0,'total_minor',201),
    'items',jsonb_build_array()
  );
  insert into public.orders(
    id,user_id,items,total,country,pm,cust,status,payment_status,at,currency,
    discount,offer,delivery_fee,checkout_snapshot_version,checkout_snapshot,checkout_snapshot_hash
  ) values(
    v_positive_order,v_uid,'[]'::jsonb,2.01,'NG','card','{}'::jsonb,
    'awaiting_payment','awaiting_payment',(extract(epoch from now())*1000)::bigint,'NGN',
    0,null,0,1,v_v1,encode(extensions.digest(convert_to(v_v1::text,'UTF8'),'sha256'),'hex')
  );
  insert into private.order_financial_quote_context(order_id,quote_context)
  values(v_positive_order,jsonb_build_object('schema_version',1,'quoted_at',now(),'offer',null,
    'items',jsonb_build_array(
      jsonb_build_object('product_id',v_round_product,'store_id',v_store,'category','other'),
      jsonb_build_object('product_id',v_round_product,'store_id',v_store,'category','other')
    ),'seller_consents','[]'::jsonb));
  insert into public.seller_orders(id,order_id,store_id,subtotal)
  values(v_positive_so,v_positive_order,v_store,2.008);
  insert into public.order_items(
    id,order_id,seller_order_id,product_id,store_id,name,size,unit_price,qty,line_total
  ) values
    (v_positive_item_a,v_positive_order,v_positive_so,v_round_product,v_store,'Fractional line C',null,1.004,1,1.004),
    (v_positive_item_b,v_positive_order,v_positive_so,v_round_product,v_store,'Fractional line D',null,1.004,1,1.004);
  insert into public.order_item_fees(order_item_id,commission_rate,commission_amount)
  values(v_positive_item_a,10,0.10),(v_positive_item_b,10,0.10);
  v_positive_snapshot:=private.build_order_financial_snapshot_v2(v_positive_order);
  if (v_positive_snapshot->'amounts'->>'discount_minor')::bigint<>0
     or (v_positive_snapshot->'amounts'->>'rounding_adjustment_minor')::bigint<>1
     or (v_positive_snapshot->'amounts'->>'net_merchandise_minor')::bigint<>201 then
    raise exception 'Positive rounding was misclassified as an offer discount: %',v_positive_snapshot->'amounts';
  end if;

  v_attempt:=public.create_payment_attempt(v_positive_order,v_uid,'fin02a-rounding-positive-'||gen_random_uuid()::text);
  v_attempt_id:=(v_attempt->>'attempt_id')::uuid;
  v_reference:=v_attempt->>'reference';
  v_amount_minor:=(v_attempt->>'amount_minor')::bigint;
  perform public.record_payment_attempt_initialization(v_attempt_id,true,'rounding fixture initialization',null);
  v_result:=public.settle_verified_payment_attempt(v_reference,'fin02a-rounding-positive-tx-'||gen_random_uuid()::text,v_amount_minor,'NGN');
  if v_result->>'result' not in ('paid','already','already_settled') then
    raise exception 'Positive-rounding settlement failed: %',v_result;
  end if;
  select id into v_journal_id from private.finance_journals
   where source_type='payment_settlement' and source_id=v_positive_order and idempotency_key=v_reference;
  select coalesce(sum(case when direction='debit' then amount_minor else 0 end),0),
         coalesce(sum(case when direction='credit' then amount_minor else 0 end),0)
    into v_debits,v_credits from private.finance_journal_lines where journal_id=v_journal_id;
  if v_journal_id is null or v_debits<>201 or v_credits<>201
     or not exists(
       select 1 from private.finance_journal_lines l
       join private.finance_accounts a on a.id=l.account_id
       where l.journal_id=v_journal_id and a.account_code='revenue.checkout_rounding'
         and l.direction='credit' and l.amount_minor=1
     ) then
    raise exception 'Positive rounding journal is not balanced or lacks the explicit revenue line: debit %, credit %',v_debits,v_credits;
  end if;

  select pg_get_functiondef('private.post_verified_order_payment_journal(text,uuid)'::regprocedure)
    into v_definition;
  if v_definition not like '%revenue.checkout_rounding%'
     or v_definition not like '%expense.checkout_rounding%'
     or v_definition not like '%rounding_adjustment%' then
    raise exception 'Settlement journal does not explicitly account for signed rounding.';
  end if;
end
$$;
rollback;
