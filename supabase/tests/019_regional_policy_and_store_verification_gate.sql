-- 019 regional policy and seller verification gate regression.
-- Native PostgreSQL assertions keep this test independent of optional pgTAP search_path setup.
begin;
do $$
declare n integer;
begin
  if to_regclass('public.policy_documents') is null then raise exception 'FAIL: policy_documents is missing'; end if;
  if to_regclass('public.policy_acceptances') is null then raise exception 'FAIL: policy_acceptances is missing'; end if;
  if to_regclass('public.seller_verification_rules') is null then raise exception 'FAIL: seller_verification_rules is missing'; end if;
  if to_regclass('public.store_verification_checks') is null then raise exception 'FAIL: store_verification_checks is missing'; end if;
  if to_regprocedure('public.accept_policy(text,text)') is null then raise exception 'FAIL: accept_policy(text,text) is missing'; end if;
  if to_regprocedure('public.request_store_activation(text)') is null then raise exception 'FAIL: request_store_activation(text) is missing'; end if;
  if to_regprocedure('private.store_verification_complete(text)') is null then raise exception 'FAIL: private.store_verification_complete(text) is missing'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='stores' and column_name='activation_status') then raise exception 'FAIL: stores.activation_status is missing'; end if;
  select count(*) into n from public.seller_verification_rules where country='NG' and enabled and required;
  if n <> 4 then raise exception 'FAIL: expected four enabled required Nigeria checks, found %',n; end if;
  if has_table_privilege('authenticated','public.store_verification_checks','INSERT') then raise exception 'FAIL: authenticated can insert verification outcomes'; end if;
  if has_table_privilege('authenticated','public.policy_acceptances','INSERT') then raise exception 'FAIL: authenticated can insert policy acceptances directly'; end if;
  if has_column_privilege('authenticated','public.stores','activation_status','UPDATE') then raise exception 'FAIL: authenticated can update stores.activation_status directly'; end if;
end $$;
rollback;
