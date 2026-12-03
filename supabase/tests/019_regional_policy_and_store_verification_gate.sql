-- 019 regression checklist. Run on staging with separate customer, seller and admin JWTs.
-- This suite is intentionally explicit about the external-provider setup required for positive verification.
-- Use native catalog assertions: CI does not install pgTAP or legacy custom assertion helpers.
do $$
begin
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='policy_documents' and c.relkind in ('r','p','v','m')) then raise exception 'FAIL: regional policy catalogue missing'; end if;
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='policy_acceptances' and c.relkind in ('r','p','v','m')) then raise exception 'FAIL: policy acceptance records missing'; end if;
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='seller_verification_rules' and c.relkind in ('r','p','v','m')) then raise exception 'FAIL: seller verification rules missing'; end if;
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='store_verification_checks' and c.relkind in ('r','p','v','m')) then raise exception 'FAIL: store verification checks missing'; end if;
  if not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='accept_policy' and p.pronargs=2 and p.proargtypes[0]='text'::regtype and p.proargtypes[1]='text'::regtype) then raise exception 'FAIL: accept_policy(text,text) missing'; end if;
  if not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='request_store_activation' and p.pronargs=1 and p.proargtypes[0]='text'::regtype) then raise exception 'FAIL: request_store_activation(text) missing'; end if;
  if not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='private' and p.proname='store_verification_complete' and p.pronargs=1 and p.proargtypes[0]='text'::regtype) then raise exception 'FAIL: private verification predicate missing'; end if;
  if not exists(select 1 from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='stores' and a.attname='activation_status' and a.attnum>0 and not a.attisdropped) then raise exception 'FAIL: stores.activation_status missing'; end if;
  if (select count(*) from public.seller_verification_rules where country='NG' and enabled and required)<>4 then raise exception 'FAIL: Nigeria required verification checklist must contain four enabled requirements'; end if;
  if has_table_privilege('authenticated','public.store_verification_checks','INSERT') then raise exception 'FAIL: authenticated may forge verification records'; end if;
  if has_table_privilege('authenticated','public.policy_acceptances','INSERT') then raise exception 'FAIL: authenticated may directly insert policy acceptances'; end if;
  if has_column_privilege('authenticated','public.stores','activation_status','UPDATE') then raise exception 'FAIL: authenticated may directly set store activation'; end if;
  raise notice 'PASS: regional policy and verification-gate assertions';
end
$$;
