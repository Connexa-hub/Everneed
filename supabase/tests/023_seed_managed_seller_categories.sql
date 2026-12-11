-- 023 managed seller category catalogue regression.
begin;
do $$
declare n integer; total integer;
begin
  select count(*) into total from public.collections;
  if total < 20 then raise exception 'FAIL: expected at least 20 managed categories, found %',total; end if;
  select count(*) into n from (select name from public.collections group by name having count(*)>1) duplicates;
  if n <> 0 then raise exception 'FAIL: % duplicate category names found',n; end if;
  select count(*) into n from public.collections where name='' or icon is null or icon='';
  if n <> 0 then raise exception 'FAIL: % categories have missing names or icons',n; end if;
end $$;
rollback;
