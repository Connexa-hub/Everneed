-- 020 regional policy RLS and approval/activation regression.
-- Assert the final post-021 policy state: 021 intentionally replaces the
-- temporary 020 combined read policy with separate public/signed-in read policies.
begin;
do $$
declare n integer; definition text;
begin
  select count(*) into n from pg_policies
   where schemaname='public' and tablename='policy_documents'
     and policyname in ('policy documents admin insert','policy documents admin update','policy documents admin delete');
  if n <> 3 then raise exception 'FAIL: expected three split policy-document admin policies, found %',n; end if;

  select count(*) into n from pg_policies
   where schemaname='public' and tablename='seller_verification_rules'
     and policyname='seller verification rules read';
  if n <> 1 then raise exception 'FAIL: expected one seller verification rules read policy, found %',n; end if;

  if exists (select 1 from pg_policies where schemaname='public' and tablename='policy_documents' and policyname='policy documents read') then
    raise exception 'FAIL: superseded combined policy-documents read policy remains after migration 021';
  end if;
  if has_column_privilege('authenticated','public.stores','activation_status','UPDATE') then raise exception 'FAIL: authenticated can directly update activation_status'; end if;
  if to_regprocedure('public.approve_store(text,text)') is null then raise exception 'FAIL: approve_store(text,text) is missing'; end if;
  definition := pg_get_functiondef('public.approve_store(text,text)'::regprocedure);
  if position('verification_required' in definition)=0 then raise exception 'FAIL: approve_store does not reset activation to verification_required'; end if;
  if position('private.notify' in definition)=0 or position('store_approved' in definition)=0 then
    raise exception 'FAIL: approve_store no longer emits the store_approved owner notification';
  end if;
  if position('verification_required' in definition)=0 then
    raise exception 'FAIL: approval notification/function does not retain the verification-required state';
  end if;
end $$;
rollback;
