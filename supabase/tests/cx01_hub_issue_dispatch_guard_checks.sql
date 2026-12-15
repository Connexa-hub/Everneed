-- CX-01 regression: hub receive and dispatch retain authorization and state guards.
begin;
do $$
declare
  hub_def text;
  dispatch_def text;
  hub_config text[];
  dispatch_config text[];
begin
  hub_def := pg_get_functiondef('public.hub_receive(text,jsonb)'::regprocedure);
  dispatch_def := pg_get_functiondef('public.dispatch(text,jsonb)'::regprocedure);

  if hub_def not ilike '%private.need_admin()%'
     or hub_def not ilike '%private.throttle%'
     or hub_def not ilike '%waiting at the hub%'
     or hub_def not ilike '%exactly one check result per item%' then
    raise exception 'hub_receive lost its admin, throttle, or item-state validation guard.';
  end if;

  if dispatch_def not ilike '%private.need_admin()%'
     or dispatch_def not ilike '%private.throttle%'
     or dispatch_def not ilike '%ready_for_delivery%'
     or dispatch_def not ilike '%Consolidate the parcel first%' then
    raise exception 'dispatch lost its admin, throttle, or hub-state validation guard.';
  end if;

  select p.proconfig into hub_config
  from pg_proc p where p.oid='public.hub_receive(text,jsonb)'::regprocedure;
  select p.proconfig into dispatch_config
  from pg_proc p where p.oid='public.dispatch(text,jsonb)'::regprocedure;

  if not coalesce(hub_config, array[]::text[]) @> array['search_path=""'] then
    raise exception 'hub_receive must use an empty search_path.';
  end if;
  if not coalesce(dispatch_config, array[]::text[]) @> array['search_path=""'] then
    raise exception 'dispatch must use an empty search_path.';
  end if;
end $$;
rollback;
