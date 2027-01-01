-- Everneed Store settings: let a platform admin maintain the official store's
-- private organisation details (pickup address, delivery areas, contact phone)
-- and its business record, the same fields a seller maintains for their own
-- store. Scoped to the official store only: seller-owned stores keep the
-- existing owner-only write policies, and no other store is affected.
-- The official store has no seller owner, so without this the admin settings
-- screens could read these rows but every save would silently match no row.

drop policy if exists "store_private official admin insert" on public.store_private;
create policy "store_private official admin insert" on public.store_private
  for insert to authenticated
  with check (
    public.is_admin()
    and exists (select 1 from public.stores s where s.id = store_id and s.is_official)
  );

drop policy if exists "store_private official admin update" on public.store_private;
create policy "store_private official admin update" on public.store_private
  for update to authenticated
  using (
    public.is_admin()
    and exists (select 1 from public.stores s where s.id = store_id and s.is_official)
  )
  with check (
    public.is_admin()
    and exists (select 1 from public.stores s where s.id = store_id and s.is_official)
  );

drop policy if exists "applications official admin insert" on public.store_applications;
create policy "applications official admin insert" on public.store_applications
  for insert to authenticated
  with check (
    public.is_admin()
    and exists (select 1 from public.stores s where s.id = store_id and s.is_official)
  );

drop policy if exists "applications official admin update" on public.store_applications;
create policy "applications official admin update" on public.store_applications
  for update to authenticated
  using (
    public.is_admin()
    and exists (select 1 from public.stores s where s.id = store_id and s.is_official)
  )
  with check (
    public.is_admin()
    and exists (select 1 from public.stores s where s.id = store_id and s.is_official)
  );
