-- Seller acceptance deadline regression.
-- Covers late and in-window decisions; true cross-session lock waiting is tested by
-- 039_seller_order_accept_deadline_lock_wait.sh.
-- A paid seller cancellation may create an approved refund request, but must not
-- mark the captured parent payment refunded before provider confirmation.
begin;

do $test$
declare
  seller uuid := gen_random_uuid();
  buyer uuid := gen_random_uuid();
  store_id text := gen_random_uuid()::text;
  late_order text := gen_random_uuid()::text;
  live_order text := gen_random_uuid()::text;
  late_so text := gen_random_uuid()::text;
  live_so text := gen_random_uuid()::text;
  v_refund_id text;
  refund_count bigint;
  def text;
begin
  select pg_get_functiondef('public.seller_transition(text,text,jsonb)'::regprocedure) into def;
  if position('accept_by' in def)=0
     or position('private.cancel_so' in def)=0
     or position('clock_timestamp()' in def)=0
     or position('for update' in lower(def))=0
     or position('for update' in lower(def)) > position('clock_timestamp()' in lower(def)) then
    raise exception 'FAIL: seller_transition must lock the seller order before checking accept_by with clock_timestamp() and cancelling through private.cancel_so';
  end if;

  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
  values
    (seller,'authenticated','authenticated','order-deadline-seller-'||seller||'@example.test','',now(),'{}'::jsonb,jsonb_build_object('name','Deadline Seller'),now(),now(),false),
    (buyer,'authenticated','authenticated','order-deadline-buyer-'||buyer||'@example.test','',now(),'{}'::jsonb,jsonb_build_object('name','Deadline Buyer'),now(),now(),false);
  insert into public.profiles(id,name,email,role) values
    (seller,'Deadline Seller','order-deadline-seller-'||seller||'@example.test','merchant'),
    (buyer,'Deadline Buyer','order-deadline-buyer-'||buyer||'@example.test','customer')
  on conflict(id) do update set name=excluded.name,email=excluded.email,role=excluded.role;
  insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
  values(store_id,seller,'deadline-'||seller,'Deadline Test Store','approved','live','NG','Africa/Lagos');

  insert into public.orders(id,user_id,items,total,country,pm,cust,status,at,route,payment_status,delivery_fee)
  values
    (late_order,buyer,'[]'::jsonb,100,'NG','test','{}'::jsonb,'paid',extract(epoch from now())::bigint,'hub','paid',0),
    (live_order,buyer,'[]'::jsonb,0,'NG','test','{}'::jsonb,'paid',extract(epoch from now())::bigint,'hub','paid',0);
  insert into public.seller_orders(id,order_id,store_id,status,released,subtotal,commission,earning,accept_by)
  values
    (late_so,late_order,store_id,'pending',true,100,0,100,clock_timestamp()-interval '1 minute'),
    (live_so,live_order,store_id,'pending',true,0,0,0,clock_timestamp()+interval '10 minutes');

  insert into public.order_items(order_id,seller_order_id,product_id,store_id,name,size,unit_price,qty,line_total)
  values(late_order,late_so,null,store_id,'Refund regression item',null,100,1,100);
  insert into public.ledger_entries(store_id,order_id,seller_order_id,kind,amount,currency,status,note)
  values(store_id,late_order,late_so,'sale',100,'NGN','available','Refund cancellation regression');

  perform set_config('request.jwt.claims',json_build_object('sub',seller,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',seller::text,true);
  execute 'set local role authenticated';
  perform public.seller_transition(late_so,'accepted','{}'::jsonb);
  perform public.seller_transition(live_so,'accepted','{}'::jsonb);
  execute 'reset role';

  if (select status from public.seller_orders where id=late_so) <> 'cancelled' then
    raise exception 'FAIL: expired seller acceptance did not cancel the seller order';
  end if;
  if (select status from public.orders where id=late_order) <> 'cancelled' then
    raise exception 'FAIL: fully cancelled seller fulfilment did not close the parent order';
  end if;
  if (select payment_status from public.orders where id=late_order) <> 'paid' then
    raise exception 'FAIL: seller cancellation marked captured payment refunded before provider confirmation';
  end if;

  select id into v_refund_id
    from public.refunds
   where order_id=late_order and seller_order_id=late_so and status='approved';
  if v_refund_id is null
     or (select amount from public.refunds where id=v_refund_id) <> 100 then
    raise exception 'FAIL: seller cancellation did not create the exact approved refund request';
  end if;
  if exists(select 1 from private.provider_refunds pr where pr.refund_id=v_refund_id) then
    raise exception 'FAIL: cancellation fabricated provider refund confirmation';
  end if;
  if exists(select 1 from public.notifications
             where user_id=buyer and kind='refund_processed'
               and data->>'refund_id'=v_refund_id) then
    raise exception 'FAIL: seller cancellation announced a provider-processed refund';
  end if;
  if (select status from public.ledger_entries
       where order_id=late_order and seller_order_id=late_so and kind='sale') <> 'reversed' then
    raise exception 'FAIL: cancelled seller accrual remained available for payout';
  end if;

  -- Replaying cancellation is a no-op: no duplicate approved request or ledger effect.
  perform private.cancel_so(late_so,'replayed cancellation',seller,'cancelled');
  select count(*) into refund_count
    from public.refunds
   where order_id=late_order and seller_order_id=late_so;
  if refund_count <> 1
     or (select payment_status from public.orders where id=late_order) <> 'paid' then
    raise exception 'FAIL: cancellation replay duplicated refund request or changed payment state';
  end if;

  if (select status from public.seller_orders where id=live_so) <> 'accepted' then
    raise exception 'FAIL: valid acceptance window was rejected';
  end if;
  if (select accepted_at from public.seller_orders where id=live_so) is null then
    raise exception 'FAIL: valid acceptance did not set accepted_at';
  end if;
end
$test$;

rollback;
