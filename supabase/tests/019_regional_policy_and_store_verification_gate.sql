-- 019: regional policy and seller verification contract checks.
-- Read-only assertions; compatible with direct psql execution (no pgTAP dependency).
do $$
begin
  if to_regclass('public.policy_documents') is null then raise exception 'FAIL: regional policy catalogue missing'; end if;
  if to_regclass('public.policy_acceptances') is null then raise exception 'FAIL: immutable policy acceptance records missing'; end if;
  if to_regclass('public.seller_verification_rules') is null then raise exception 'FAIL: country-specific verification rules missing'; end if;
  if to_regclass('public.store_verification_checks') is null then raise exception 'FAIL: seller verification status records missing'; end if;
  if to_regprocedure('public.accept_policy(text,text)') is null then raise exception 'FAIL: accept_policy(text,text) missing'; end if;
  if to_regprocedure('public.request_store_activation(text)') is null then raise exception 'FAIL: request_store_activation(text) missing'; end if;
  if to_regprocedure('private.store_verification_complete(text)') is null then raise exception 'FAIL: private verification predicate missing'; end if;
  if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='stores' and column_name='activation_status') then
    raise exception 'FAIL: store activation status column missing';
  end if;
  if (select count(*) from public.seller_verification_rules where country='NG' and enabled and required)<>4 then
    raise exception 'FAIL: Nigeria must have four enabled required verification checks';
  end if;
  if has_table_privilege('authenticated','public.store_verification_checks','INSERT') then raise exception 'FAIL: seller can forge verification records'; end if;
  if has_table_privilege('authenticated','public.policy_acceptances','INSERT') then raise exception 'FAIL: policy acceptance table is directly writable'; end if;
  if has_column_privilege('authenticated','public.stores','activation_status','UPDATE') then raise exception 'FAIL: authenticated user can directly change activation status'; end if;
end $$;
