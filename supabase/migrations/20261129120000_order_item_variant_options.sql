-- Restore order-item variant snapshots missing from the repository migration history.
-- Staging already has this column; IF NOT EXISTS keeps this migration additive there.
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
commit;
