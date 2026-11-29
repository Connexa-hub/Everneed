-- 022 policy version freshness checks.
-- Match the semantic SQL fragments without depending on a specific local alias or whitespace.
begin;
select ok(
  (select pg_get_functiondef('public.submit_store(text)'::regprocedure)
    ~* 'order by[[:space:]]+d[0-9]*[.]effective_at[[:space:]]+desc[[:space:]]*,[[:space:]]*d[0-9]*[.]version[[:space:]]+desc'),
  'seller submission resolves the latest effective regional policy version'
);
select ok(
  (select pg_get_functiondef('public.submit_store(text)'::regprocedure)
    ~* 'pa[.]policy_document_id[[:space:]]*=[[:space:]]*d[.]id'),
  'seller submission requires acceptance of the selected current document id'
);
rollback;
