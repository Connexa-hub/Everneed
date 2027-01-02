-- 021 policy document public/authenticated read boundary regression.
begin;
do $$
declare n integer;
begin
  select count(*) into n from pg_policies where schemaname='public' and tablename='policy_documents'
    and policyname in ('policy documents public read','policy documents signed-in read');
  if n <> 2 then raise exception 'FAIL: expected separate public and signed-in policy read policies, found %',n; end if;
  if has_function_privilege('anon','public.is_admin()','EXECUTE') then raise exception 'FAIL: anon can execute is_admin'; end if;
  if not has_function_privilege('authenticated','public.is_admin()','EXECUTE') then raise exception 'FAIL: authenticated cannot execute is_admin for policy read'; end if;
end $$;
rollback;
