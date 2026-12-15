-- 022 seller submission must require the latest effective policy document.
begin;
do $$
declare definition text;
begin
  if to_regprocedure('public.submit_store(text)') is null then raise exception 'FAIL: submit_store(text) is missing'; end if;
  definition := pg_get_functiondef('public.submit_store(text)'::regprocedure);
  if position('order by d.effective_at desc,d.version desc' in definition)=0 then raise exception 'FAIL: submit_store does not resolve latest effective policy version'; end if;
  if position('pa.policy_document_id=current_doc.id' in definition)=0 then raise exception 'FAIL: submit_store does not require acceptance of current policy document id'; end if;
end $$;
rollback;
