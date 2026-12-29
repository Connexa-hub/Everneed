#!/usr/bin/env bash
set -euo pipefail
DB_URL="${1:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
SELLER="$(cat /proc/sys/kernel/random/uuid)"
BUYER="$(cat /proc/sys/kernel/random/uuid)"
STORE="$(cat /proc/sys/kernel/random/uuid)"
ORDER="$(cat /proc/sys/kernel/random/uuid)"
SO="$(cat /proc/sys/kernel/random/uuid)"
TMP="$(mktemp -d)"
A_PID=""
B_PID=""
cleanup() {
  if [[ -n "$A_PID" ]]; then kill "$A_PID" 2>/dev/null || true; wait "$A_PID" 2>/dev/null || true; fi
  if [[ -n "$B_PID" ]]; then kill "$B_PID" 2>/dev/null || true; wait "$B_PID" 2>/dev/null || true; fi
  psql "$DB_URL" -v ON_ERROR_STOP=1 -v seller="$SELLER" -v buyer="$BUYER" -v store="$STORE" -v order_id="$ORDER" -v so="$SO" <<'SQL' >/dev/null 2>&1 || true
delete from public.notifications where user_id in (:'seller'::uuid, :'buyer'::uuid);
delete from public.audit_log where target_id=:'so';
delete from public.seller_orders where id=:'so';
delete from public.orders where id=:'order_id';
delete from public.stores where id=:'store';
delete from public.profiles where id in (:'seller'::uuid, :'buyer'::uuid);
delete from auth.users where id in (:'seller'::uuid, :'buyer'::uuid);
SQL
  rm -rf "$TMP"
}
trap cleanup EXIT
psql "$DB_URL" -v ON_ERROR_STOP=1 -v seller="$SELLER" -v buyer="$BUYER" -v store="$STORE" -v order_id="$ORDER" -v so="$SO" <<'SQL' >/dev/null
-- The auth.users insert trigger creates the corresponding public.profiles rows.
-- Do not insert profiles again here: that would collide on profiles_pkey.
insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
values
  (:'seller','authenticated','authenticated','deadline-lock-seller-'||:'seller'||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false),
  (:'buyer','authenticated','authenticated','deadline-lock-buyer-'||:'buyer'||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);
insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
values(:'store',:'seller','deadline-lock-'||:'seller','Deadline Lock Store','approved','live','NG','Africa/Lagos');
insert into public.orders(id,user_id,items,total,country,pm,cust,status,at,route,payment_status)
values(:'order_id',:'buyer','[]'::jsonb,0,'NG','test','{}'::jsonb,'paid',extract(epoch from now())::bigint,'hub','paid');
insert into public.seller_orders(id,order_id,store_id,status,released,subtotal,commission,earning,accept_by)
values(:'so',:'order_id',:'store','pending',true,0,0,0,clock_timestamp()+interval '2 seconds');
SQL
PGAPPNAME=accept-deadline-lock-holder psql "$DB_URL" -v ON_ERROR_STOP=1 -c "
begin;
select id from public.seller_orders where id='$SO' for update;
select pg_sleep(5);
commit;" >"$TMP/holder.log" 2>&1 &
A_PID=$!
A_HOLDING=0
for _ in $(seq 1 100); do
  if psql "$DB_URL" -Atc "select 1 from pg_stat_activity where application_name='accept-deadline-lock-holder' and wait_event='PgSleep'" | grep -q '^1$'; then A_HOLDING=1; break; fi
  sleep 0.1
done
if [[ "$A_HOLDING" -ne 1 ]]; then echo "FAIL: session A never reached its lock-holding sleep"; cat "$TMP/holder.log"; exit 1; fi
PGAPPNAME=accept-deadline-lock-contender psql "$DB_URL" -v ON_ERROR_STOP=1 -c "
begin;
select set_config('request.jwt.claims', json_build_object('sub','$SELLER','role','authenticated')::text, true);
select set_config('request.jwt.claim.sub','$SELLER',true);
set local role authenticated;
select public.seller_transition('$SO','accepted','{}'::jsonb);
commit;" >"$TMP/contender.log" 2>&1 &
B_PID=$!
B_WAITING=0
for _ in $(seq 1 100); do
  if psql "$DB_URL" -Atc "select 1 from pg_stat_activity where application_name='accept-deadline-lock-contender' and wait_event_type='Lock' and query ilike '%seller_transition%'" | grep -q '^1$'; then B_WAITING=1; break; fi
  sleep 0.1
done
if [[ "$B_WAITING" -ne 1 ]]; then echo "FAIL: session B was not observed waiting on session A's seller-order row lock"; cat "$TMP/holder.log" "$TMP/contender.log"; exit 1; fi
set +e
wait "$A_PID"; A_RC=$?; A_PID=""
wait "$B_PID"; B_RC=$?; B_PID=""
set -e
if [[ "$A_RC" -ne 0 || "$B_RC" -ne 0 ]]; then echo "FAIL: lock holder/contender session failed"; cat "$TMP/holder.log" "$TMP/contender.log"; exit 1; fi
STATE="$(psql "$DB_URL" -Atc "select so.status||':'||o.payment_status from public.seller_orders so join public.orders o on o.id=so.order_id where so.id='$SO'")"
if [[ "$STATE" != "cancelled:paid" ]]; then echo "FAIL: late lock-waiting acceptance should cancel fulfilment but retain paid status pending provider refund; observed $STATE"; cat "$TMP/holder.log" "$TMP/contender.log"; exit 1; fi
echo "PASS: two independent PostgreSQL sessions; contender observed waiting on row lock; deadline elapsed before lock acquisition; fulfilment cancelled while captured payment remains paid pending provider confirmation ($STATE)."
