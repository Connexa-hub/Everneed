-- 023: managed category catalogue checks.
do $$
begin
  if (select count(*) from public.collections)<20 then raise exception 'FAIL: fewer than twenty managed categories seeded'; end if;
  if (select count(*) from public.collections)<>(select count(distinct name) from public.collections) then raise exception 'FAIL: category names are not unique'; end if;
  if exists(select 1 from public.collections where name='' or icon is null or icon='') then raise exception 'FAIL: seeded category names/icons incomplete'; end if;
  raise notice 'PASS: managed category seed integrity checks';
end
$$;
