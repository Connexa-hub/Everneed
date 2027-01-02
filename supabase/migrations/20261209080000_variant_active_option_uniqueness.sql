-- V2: one active variant per product and canonical option combination.
-- Canonicalization mirrors the seller editor: option names and values are trimmed
-- and compared case-insensitively; JSONB key order is immaterial.
begin;

create or replace function public.normalize_variant_option_values(p_options jsonb)
returns jsonb
language plpgsql
immutable
strict
set search_path = ''
as $$
declare normalized jsonb;
begin
  if pg_catalog.jsonb_typeof(p_options) <> 'object' then
    raise exception 'Variant options must be a JSON object.';
  end if;
  if exists (
    select 1 from pg_catalog.jsonb_each_text(p_options) as e(option_name, option_value)
    group by pg_catalog.lower(pg_catalog.btrim(e.option_name))
    having pg_catalog.count(*) > 1
  ) then
    raise exception 'Variant option names must be unique ignoring case and whitespace.';
  end if;
  select pg_catalog.jsonb_object_agg(
           pg_catalog.lower(pg_catalog.btrim(e.option_name)),
           pg_catalog.lower(pg_catalog.btrim(e.option_value))
           order by pg_catalog.lower(pg_catalog.btrim(e.option_name))
         )
    into normalized
    from pg_catalog.jsonb_each_text(p_options) as e(option_name, option_value);
  return coalesce(normalized, '{}'::jsonb);
end
$$;

revoke all on function public.normalize_variant_option_values(jsonb) from public, anon;
grant execute on function public.normalize_variant_option_values(jsonb) to authenticated, service_role;
comment on function public.normalize_variant_option_values(jsonb) is
  'Canonicalizes variant option names/values using the seller editor contract: trim whitespace and compare case-insensitively.';

do $$
declare duplicate_row record;
begin
  select product_id, public.normalize_variant_option_values(option_values) as option_key, count(*) as duplicate_count
    into duplicate_row
    from public.product_variants
   where active
   group by product_id, public.normalize_variant_option_values(option_values)
  having count(*) > 1
   order by product_id
   limit 1;
  if found then
    raise exception 'Cannot enforce active variant option uniqueness: product % has % active variants with canonical options %.',
      duplicate_row.product_id, duplicate_row.duplicate_count, duplicate_row.option_key;
  end if;
end
$$;

create unique index if not exists product_variants_active_product_options_key
  on public.product_variants(product_id, public.normalize_variant_option_values(option_values))
  where active;

comment on index public.product_variants_active_product_options_key is
  'Allows only one active variant per product for each canonical option combination (trimmed, case-insensitive names and values); archived variants may retain historical combinations.';

commit;
