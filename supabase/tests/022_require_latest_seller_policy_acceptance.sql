-- 022: seller submission requires the latest effective regional policy version.
do $$
declare v_def text;
begin
  v_def:=pg_get_functiondef('public.submit_store(text)'::regprocedure);
  if position('order by d.effective_at desc,d.version desc' in v_def)=0 then raise exception 'FAIL: latest effective policy version not selected'; end if;
  if position('pa.policy_document_id=current_doc.id' in v_def)=0 then raise exception 'FAIL: acceptance is not bound to current policy document ID'; end if;
  raise notice 'PASS: latest seller policy acceptance checks';
end
$$;
