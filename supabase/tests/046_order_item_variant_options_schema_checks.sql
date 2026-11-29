-- Regression check: hub-board item variant data is part of the canonical schema.
begin;
do $$
declare
  v_type text;
  v_nullable text;
  v_default text;
begin
  select data_type, is_nullable, column_default
    into v_type, v_nullable, v_default
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'order_items'
    and column_name = 'variant_options';

  if not found then
    raise exception 'FAIL: public.order_items.variant_options is missing';
  end if;
  if v_type <> 'jsonb' then
    raise exception 'FAIL: variant_options must be jsonb; got %', v_type;
  end if;
  if v_nullable <> 'NO' then
    raise exception 'FAIL: variant_options must be NOT NULL';
  end if;
  if v_default is null or v_default not like '%{}%' then
    raise exception 'FAIL: variant_options must default to an empty JSON object; got %', v_default;
  end if;
  if exists (
    select 1 from public.order_items
    where jsonb_typeof(variant_options) is distinct from 'object'
  ) then
    raise exception 'FAIL: variant_options must contain JSON objects';
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.order_items'::regclass
      and conname = 'order_items_variant_options_check'
      and pg_get_constraintdef(oid) ilike '%jsonb_typeof(variant_options)%object%'
  ) then
    raise exception 'FAIL: variant_options JSON object constraint is missing';
  end if;
  raise notice 'PASS: order_items.variant_options is jsonb NOT NULL DEFAULT {}, object-valued';
end
$$;
rollback;
