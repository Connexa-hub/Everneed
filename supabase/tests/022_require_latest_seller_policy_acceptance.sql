-- 022: seller submission requires acceptance of the latest effective policy version.
-- Alias/whitespace-tolerant checks support both the original migration and later
-- function hardening that renamed the current-document alias.
do $$
declare v_def text;
begin
  select pg_get_functiondef('public.submit_store(text)'::regprocedure) into v_def;
  if v_def !~* $regex$order by[[:space:]]+(d[0-9]*|current_doc)[.]effective_at[[:space:]]+desc[[:space:]]*,[[:space:]]*(d[0-9]*|current_doc)[.]version[[:space:]]+desc$regex$ then
    raise exception 'FAIL: seller submission does not select the latest effective regional policy version';
  end if;
  if v_def !~* $regex$pa[.]policy_document_id[[:space:]]*=[[:space:]]*(d[.]id|current_doc[.]id)$regex$ then
    raise exception 'FAIL: seller submission does not require acceptance of the selected current document';
  end if;
end $$;
