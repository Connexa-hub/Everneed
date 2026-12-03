-- 020: RLS and approval/activation regression checks.
do $$
begin
  if (select count(*) from pg_policies where schemaname='public' and tablename='policy_documents' and policyname in ('policy documents public read','policy documents signed-in read'))<>2 then raise exception 'FAIL: final policy catalogue read policies not present'; end if;
  if (select count(*) from pg_policies where schemaname='public' and tablename='seller_verification_rules' and policyname='seller verification rules read')<>1 then raise exception 'FAIL: verification rules read policy missing'; end if;
  if has_column_privilege('authenticated','public.stores','activation_status','UPDATE') then raise exception 'FAIL: authenticated may set activation state'; end if;
  if position('verification_required' in pg_get_functiondef('public.approve_store(text,text)'::regprocedure))=0 then raise exception 'FAIL: admin approval does not reset activation gate'; end if;
  if position('Complete the required seller verification' in pg_get_functiondef('public.approve_store(text,text)'::regprocedure))=0 then raise exception 'FAIL: approval notice does not explain verification gate'; end if;
  raise notice 'PASS: policy RLS and approval hardening checks';
end
$$;
