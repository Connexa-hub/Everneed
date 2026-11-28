-- Moderation lifecycle regression checks (structural, read-only).
do $$
declare
  v_suspend text;
  v_reinstate text;
  v_review text;
begin
  if not exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='store_private' and column_name='suspended_from_status') then
    raise exception 'FAIL: suspension prior-state field missing';
  end if;
  if not exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='store_private' and column_name='suspended_at') then
    raise exception 'FAIL: suspension timestamp missing';
  end if;
  if to_regprocedure('public.reinstate_store(text,text)') is null then
    raise exception 'FAIL: reinstate_store(text,text) missing';
  end if;

  select pg_get_functiondef('public.suspend_store(text,text)'::regprocedure) into v_suspend;
  if position('length(btrim(p_reason)) < 3' in v_suspend)=0
    or position('suspended_from_status' in v_suspend)=0
    or position('private.notify' in v_suspend)=0
    or position('private.audit' in v_suspend)=0 then
    raise exception 'FAIL: suspend_store must require a reason, preserve prior state, notify and audit';
  end if;

  select pg_get_functiondef('public.reinstate_store(text,text)'::regprocedure) into v_reinstate;
  if position('s.status <> ''suspended''' in v_reinstate)=0
    or position('suspended_from_status' in v_reinstate)=0
    or position('private.notify' in v_reinstate)=0
    or position('private.audit' in v_reinstate)=0 then
    raise exception 'FAIL: reinstate_store must require suspended state, restore, notify and audit';
  end if;

  select pg_get_functiondef('public.review_product(text,text,text)'::regprocedure) into v_review;
  if position('p.status <> ''pending_review''' in v_review)=0
    or position('s.status <> ''approved''' in v_review)=0
    or position('private.store_live' in v_review)=0
    or position('length(btrim(p_note))<3' in v_review)=0
    or position('private.notify' in v_review)=0
    or position('private.audit' in v_review)=0 then
    raise exception 'FAIL: review_product must enforce product/store state, reason, notify and audit';
  end if;

  if has_function_privilege('anon','public.reinstate_store(text,text)','EXECUTE')
    or has_function_privilege('anon','public.suspend_store(text,text)','EXECUTE')
    or has_function_privilege('anon','public.review_product(text,text,text)','EXECUTE') then
    raise exception 'FAIL: anonymous role can execute admin moderation functions';
  end if;
  if not has_function_privilege('authenticated','public.reinstate_store(text,text)','EXECUTE')
    or not has_function_privilege('authenticated','public.suspend_store(text,text)','EXECUTE')
    or not has_function_privilege('authenticated','public.review_product(text,text,text)','EXECUTE') then
    raise exception 'FAIL: authenticated RPC execute grants missing';
  end if;
end
$$;
