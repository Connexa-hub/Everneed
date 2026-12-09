-- V2: one active variant per product and option combination.
-- JSONB equality is structural (object key order is not significant), so this
-- closes duplicate-option races that a client-side preflight cannot prevent.
begin;

do $$
declare duplicate_row record;
begin
  select product_id, option_values, count(*) as duplicate_count
    into duplicate_row
    from public.product_variants
   where active
   group by product_id, option_values
  having count(*) > 1
   order by product_id
   limit 1;
  if found then
    raise exception 'Cannot enforce active variant option uniqueness: product % has % active variants with option values %.',
      duplicate_row.product_id, duplicate_row.duplicate_count, duplicate_row.option_values;
  end if;
end
$$;

create unique index if not exists product_variants_active_product_options_key
  on public.product_variants(product_id, option_values)
  where active;

comment on index public.product_variants_active_product_options_key is
  'Allows only one active variant for each product_id and JSONB option_values combination; archived variants may retain historical combinations.';

commit;
