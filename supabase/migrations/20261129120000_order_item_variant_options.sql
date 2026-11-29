-- Restore order-item variant snapshots missing from the repository migration history.
-- Staging already has this column; IF NOT EXISTS keeps this additive there.
begin;
alter table public.order_items
  add column if not exists variant_options jsonb not null default '{}'::jsonb;
alter table public.order_items
  alter column variant_options set default '{}'::jsonb;
update public.order_items
  set variant_options = '{}'::jsonb
  where variant_options is null;
alter table public.order_items
  alter column variant_options set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.order_items'::regclass
      and conname = 'order_items_variant_options_check'
  ) then
    alter table public.order_items
      add constraint order_items_variant_options_check
      check (jsonb_typeof(variant_options) = 'object') not valid;
  end if;
end
$$;
alter table public.order_items validate constraint order_items_variant_options_check;
commit;
