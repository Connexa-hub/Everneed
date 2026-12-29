#!/usr/bin/env bash
set -euo pipefail
DB_URL="$1"
SELLER="$(cat /proc/sys/kernel/random/uuid)"; STORE="$(cat /proc/sys/kernel/random/uuid)"; PRODUCT="$(cat /proc/sys/kernel/random/uuid)"
TMP="$(mktemp -d)"; A_PID=""; B_PID=""
ORIGINAL_FLAG="$(psql "$DB_URL" -v ON_ERROR_STOP=1 -Atc "select product_variants_enabled::text from public.seller_plan_entitlements where plan_id='plan-free'")"
cleanup() {
  if [ -n "$A_PID" ]; then kill "$A_PID" 2>/dev/null || true; wait "$A_PID" 2>/dev/null || true; fi
  if [ -n "$B_PID" ]; then kill "$B_PID" 2>/dev/null || true; wait "$B_PID" 2>/dev/null || true; fi
  psql "$DB_URL" -v ON_ERROR_STOP=1 -v seller="$SELLER" -v store="$STORE" -v product="$PRODUCT" -v flag="$ORIGINAL_FLAG" <<'SQL' >/dev/null 2>&1 || true
delete from public.product_variants where product_id=:'product';
delete from public.products where id=:'product';
delete from public.store_subscriptions where store_id=:'store';
delete from public.stores where id=:'store';
delete from public.profiles where id=:'seller';
delete from auth.users where id=:'seller';
update public.seller_plan_entitlements set product_variants_enabled=(:'flag')::boolean where plan_id='plan-free';
SQL
  rm -rf "$TMP"
}
trap cleanup EXIT
psql "$DB_URL" -v ON_ERROR_STOP=1 -v seller="$SELLER" -v store="$STORE" -v product="$PRODUCT" <<'SQL' >/dev/null
insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_super_admin)
values(:'seller','authenticated','authenticated','variant-race-'||:'seller'||'@example.test','',now(),'{}'::jsonb,'{}'::jsonb,now(),now(),false);
insert into public.profiles(id,name,email,role) values(:'seller','Variant Race Seller','variant-race-'||:'seller'||'@example.test','merchant')
on conflict(id) do update set role=excluded.role,name=excluded.name,email=excluded.email;
insert into public.stores(id,owner_id,slug,name,status,activation_status,country,business_timezone)
values(:'store',:'seller','variant-race-'||:'seller','Variant Race Store','approved','live','NG','Africa/Lagos');
insert into public.store_subscriptions(store_id,plan_id,status,current_period_start,current_period_end)
values(:'store','plan-free','trialing',now(),now()+interval '30 days');
update public.seller_plan_entitlements set product_variants_enabled=true where plan_id='plan-free';
select set_config('request.jwt.claim.sub',:'seller',false);
insert into public.products(id,name,col,price,store_id,status,slug,stock)
select :'product','Variant race product',id,1000,:'store','draft',:'product',10 from public.collections order by id limit 1;
-- Start at 59 active rows plus two distinct, pre-existing inactive rows.
insert into public.product_variants(product_id,sku,option_values,price,active)
select :'product','V3-RACE-SEED-'||g,jsonb_build_object('Option',g::text),1000,true from generate_series(1,59) g;
insert into public.product_variants(product_id,sku,option_values,price,active)
values
  (:'product','V3-RACE-REACTIVATE-A','{"Option":"race-reactivate-a"}'::jsonb,1000,false),
  (:'product','V3-RACE-REACTIVATE-B','{"Option":"race-reactivate-b"}'::jsonb,1000,false);
SQL
# Session A serializes on the parent product, reactivates one existing row, and
# holds the transaction open so session B's different-row reactivation overlaps.
PGAPPNAME=variant-cap-race-a psql "$DB_URL" -v ON_ERROR_STOP=1 -c "
begin;
select set_config('request.jwt.claim.sub','$SELLER',false);
select id from public.products where id='$PRODUCT' for update;
update public.product_variants set active=true where product_id='$PRODUCT' and sku='V3-RACE-REACTIVATE-A';
select pg_sleep(8);
commit;" >"$TMP/a.log" 2>&1 &
A_PID=$!
A_LOCKED=0
for _ in $(seq 1 80); do
  if psql "$DB_URL" -Atc "select 1 from pg_stat_activity where application_name='variant-cap-race-a' and wait_event='PgSleep'" | grep -q 1; then A_LOCKED=1; break; fi
  sleep 0.1
done
if [ "$A_LOCKED" -ne 1 ]; then echo "FAIL: session A did not reach lock hold"; cat "$TMP/a.log"; exit 1; fi
# Session B reactivates a different, already-existing inactive row concurrently.
PGAPPNAME=variant-cap-race-b psql "$DB_URL" -v ON_ERROR_STOP=1 -c "
begin;
select set_config('request.jwt.claim.sub','$SELLER',false);
update public.product_variants set active=true where product_id='$PRODUCT' and sku='V3-RACE-REACTIVATE-B';
commit;" >"$TMP/b.log" 2>&1 &
B_PID=$!
B_BLOCKED=0
for _ in $(seq 1 80); do
  if psql "$DB_URL" -Atc "select 1 from pg_stat_activity where application_name='variant-cap-race-b' and wait_event_type='Lock' and query ilike '%V3-RACE-REACTIVATE-B%'" | grep -q 1; then B_BLOCKED=1; break; fi
  sleep 0.1
done
if [ "$B_BLOCKED" -ne 1 ]; then echo "FAIL: session B was not observed waiting on A's product-row lock"; cat "$TMP/a.log" "$TMP/b.log"; exit 1; fi
echo "INFO: two independent sessions concurrently reactivated distinct inactive rows; B observed waiting on PostgreSQL lock."
set +e
wait "$A_PID"; RC_A=$?; A_PID=""
wait "$B_PID"; RC_B=$?; B_PID=""
set -e
if [ "$RC_A" -ne 0 ]; then echo "FAIL: session A reactivation should win"; cat "$TMP/a.log" "$TMP/b.log"; exit 1; fi
if [ "$RC_B" -eq 0 ] || ! grep -qi "at most 60 active variants" "$TMP/b.log"; then echo "FAIL: session B reactivation must be rejected by the 60-active cap"; cat "$TMP/a.log" "$TMP/b.log"; exit 1; fi
STATE="$(psql "$DB_URL" -Atc "select count(*)||':'||(select count(*) from public.product_variants where product_id='$PRODUCT' and active) from public.product_variants where product_id='$PRODUCT' and active")"
if [ "$STATE" != "60:60" ]; then echo "FAIL: expected final active count 60, got $STATE"; exit 1; fi
echo "PASS: genuine two-session inactive-to-active reactivation race; A accepted, B rejected specifically by 60-active cap after lock wait, final active count=60."
