-- V3: enforce seller variant entitlements and the UI's 60-active-variant cap at the database boundary.
-- Parent-product row locking serializes concurrent inserts/reactivations for the same product.
begin;

create or replace function private.product_variant_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent_store text;
  variants_enabled boolean;
  active_count integer;
  enforce_feature boolean := false;
  enforce_cap boolean := false;
begin
  select p.store_id into parent_store
    from public.products p
   where p.id = new.product_id
   for update;
  if not found then
    raise exception 'Product not found.';
  end if;

  if tg_op = 'INSERT' then
    new.store_id := parent_store;
  else
    if new.product_id is distinct from old.product_id then
      raise exception 'A variant cannot move to another product.';
    end if;
    new.store_id := old.store_id;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    if not private.owns_store(parent_store) then
      raise exception 'You cannot manage variants for this store.';
    end if;

    if tg_op = 'INSERT' then
      enforce_feature := true;
      enforce_cap := new.active;
    elsif tg_op = 'UPDATE' then
      -- A plan downgrade must stop edits/reactivation, but sellers may always
      -- archive an active variant so a plan change cannot strand live options.
      enforce_feature := not (old.active and not new.active);
      enforce_cap := not old.active and new.active;
    end if;

    if enforce_feature then
      select e.product_variants_enabled into variants_enabled
        from public.store_subscriptions ss
        join public.seller_plan_entitlements e on e.plan_id = ss.plan_id
       where ss.store_id = parent_store;

      if not found or not coalesce(variants_enabled, false) then
        raise exception 'Product variants are not enabled on your current plan.';
      end if;

      if enforce_cap then
        select count(*) into active_count
          from public.product_variants pv
         where pv.product_id = new.product_id
           and pv.active
           and (tg_op = 'INSERT' or pv.id <> new.id);

        if active_count >= 60 then
          raise exception 'A product can have at most 60 active variants. Archive a variant before adding or restoring another.';
        end if;
      end if;
    end if;
  end if;

  if new.stock < 0 and not new.allow_backorder then
    raise exception 'Stock cannot be negative unless backorders are enabled.';
  end if;
  new.updated_at := now();
  return new;
end
$$;

comment on function private.product_variant_guard() is
  'Derives variant store ownership from its product; enforces seller plan variant entitlement on inserts and non-archive updates, and a 60 active-variant per-product cap on insert/reactivation, with parent-row locking to serialize concurrent changes. Admin and trusted service execution retain their existing override boundary.';

commit;
