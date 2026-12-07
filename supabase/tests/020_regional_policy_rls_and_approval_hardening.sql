-- 020 regional policy RLS and approval/activation regression.
begin;
do $$
declare n integer; definition text;
begin
  select count(*) into n from pg_policies where schemaname='public' and tablename='policy_documents' and policyname='policy documents read';
  if n <> 1 then raise exception 'FAIL: expected one policy catalogue read policy, found %',n; end if;
  select count(*) into n from pg_policies where schemaname='public' and tablename='seller_verification_rules' and policyname='seller verification rules read';
  if n <> 1 then raise exception 'FAIL: expected one seller verification rules read policy, found %',n; end if;
  if has_column_privilege('authenticated','public.stores','activation_status','UPDATE') then raise exception 'FAIL: authenticated can directly update activation_status'; end if;
  if to_regprocedure('public.approve_store(text,text)') is null then raise exception 'FAIL: approve_store(text,text) is missing'; end if;
  definition := pg_get_functiondef('public.approve_store(text,text)'::regprocedure);
  if position('verification_required' in definition)=0 then raise exception 'FAIL: approve_store does not reset activation to verification_required'; end if;
  if position('Complete the required seller verification' in definition)=0 then raise exception 'FAIL: approval notification omits the verification gate'; end if;
end $$;
rollback;
