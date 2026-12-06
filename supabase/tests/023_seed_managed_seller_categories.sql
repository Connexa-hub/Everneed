-- 023: managed seller category catalogue integrity checks.
do $$
begin
  if (select count(*) from public.collections)<20 then raise exception 'FAIL: fewer than twenty managed categories'; end if;
  if (select count(*) from public.collections)<>(select count(distinct name) from public.collections) then
    raise exception 'FAIL: category names are not unique';
  end if;
  if exists(select 1 from public.collections where name='' or icon is null or icon='') then
    raise exception 'FAIL: category names/icons must be populated';
  end if;
end $$;
