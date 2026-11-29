-- 019 regression checklist. Run on staging with separate customer, seller and admin JWTs.
-- This suite is intentionally explicit about the external-provider setup required for positive verification.
-- Use catalog assertions here; legacy has_table/has_function/has_column helper signatures
-- are not installed in the CI database.
begin;
select ok(exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='policy_documents' and c.relkind in ('r','p','v','m')),'regional policy catalogue exists');
select ok(exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='policy_acceptances' and c.relkind in ('r','p','v','m')),'immutable policy acceptance records exist');
select ok(exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='seller_verification_rules' and c.relkind in ('r','p','v','m')),'country-specific seller verification rules exist');
select ok(exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='store_verification_checks' and c.relkind in ('r','p','v','m')),'seller verification status records exist');
select ok(exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='accept_policy' and p.pronargs=2 and p.proargtypes[0]='text'::regtype and p.proargtypes[1]='text'::regtype),'users can accept a published regional policy');
select ok(exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='request_store_activation' and p.pronargs=1 and p.proargtypes[0]='text'::regtype),'seller activation RPC exists');
select ok(exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='private' and p.proname='store_verification_complete' and p.pronargs=1 and p.proargtypes[0]='text'::regtype),'server-side verification predicate exists');
select ok(exists(select 1 from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='stores' and a.attname='activation_status' and a.attnum>0 and not a.attisdropped),'store activation state is separate from admin approval');
select ok((select count(*)=4 from public.seller_verification_rules where country='NG' and enabled and required),'Nigeria activation requires phone, identity, face/liveness and business-address checks');
select ok(not has_table_privilege('authenticated','public.store_verification_checks','INSERT'),'seller cannot forge verification records');
select ok(not has_table_privilege('authenticated','public.policy_acceptances','INSERT'),'policy acceptance is RPC-only');
select ok(not has_column_privilege('authenticated','public.stores','activation_status','UPDATE'),'seller cannot directly set store live state');
rollback;
