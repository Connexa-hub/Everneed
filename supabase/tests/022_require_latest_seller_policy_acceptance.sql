-- 022: seller submission requires acceptance of the latest effective policy version.
-- Alias/whitespace-tolerant source assertions; read-only and independent of pgTAP.
do $$
declare v_def text;
begin
  select pg_get_functiondef('public.submit_store(text)'::regprocedure) into v_def;
  if v_def !~* 'order by[[:space:]]+d[0-9]*[.]effective_at[[:space:]]+desc[[:space:]]*,[[:space:]]*d[0-9]*[.]version[[:space:]]+desc' then
    raise exception 'FAIL: seller submission does not select the latest effective regional policy version';
  end if;
  if v_def !~* 'pa[.]policy_document_id[[:space:]]*=[[:space:]]*d[.]id' then
    raise exception 'FAIL: seller submission does not require acceptance of the selected current document';
  end if;
end $$;
