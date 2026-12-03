-- 021: public policy reads are separated from authenticated/admin reads.
do $$
begin
  if (select count(*) from pg_policies where schemaname='public' and tablename='policy_documents' and policyname in ('policy documents public read','policy documents signed-in read'))<>2 then raise exception 'FAIL: public and authenticated policy reads are not separated'; end if;
  if has_function_privilege('anon','public.is_admin()','EXECUTE') then raise exception 'FAIL: anonymous can execute admin RPC'; end if;
  if not has_function_privilege('authenticated','public.is_admin()','EXECUTE') then raise exception 'FAIL: authenticated admin check execute privilege missing'; end if;
  raise notice 'PASS: policy public-read ACL checks';
end
$$;
