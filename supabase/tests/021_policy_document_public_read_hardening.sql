-- 021: public and signed-in policy reads remain separate and least-privileged.
do $$
begin
  if (select count(*) from pg_policies where schemaname='public' and tablename='policy_documents'
      and policyname in ('policy documents public read','policy documents signed-in read'))<>2 then
    raise exception 'FAIL: public and authenticated policy reads must be separate';
  end if;
  if has_function_privilege('anon','public.is_admin()','EXECUTE') then
    raise exception 'FAIL: anonymous policy reads must not require/call the admin RPC';
  end if;
  if not has_function_privilege('authenticated','public.is_admin()','EXECUTE') then
    raise exception 'FAIL: signed-in policy read lost admin-check execution privilege';
  end if;
end $$;
