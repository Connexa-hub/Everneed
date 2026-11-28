-- Admin moderation hardening: store suspension/reinstatement and product review guards.
-- Staging-first. Does not change production data.
alter table public.store_private
  add column if not exists suspended_from_status text,
  add column if not exists suspended_at timestamptz;

alter table public.store_private
  add constraint store_private_suspended_from_status_check
  check (suspended_from_status is null or suspended_from_status in ('draft','pending','approved','rejected'))
  not valid;
alter table public.store_private
  validate constraint store_private_suspended_from_status_check;

create or replace function public.suspend_store(p_store text, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare s public.stores%rowtype;
begin
  perform private.need_admin();
  if p_reason is null or length(btrim(p_reason)) < 3 then
    raise exception 'A suspension reason of at least 3 characters is required.';
  end if;
  select * into s from public.stores where id = p_store for update;
  if not found or s.is_official then
    raise exception 'That store cannot be suspended.';
  end if;
  if s.status = 'suspended' then
    raise exception 'Store is already suspended.';
  end if;
  if s.status not in ('pending','approved') then
    raise exception 'Only pending or approved stores can be suspended.';
  end if;

  insert into public.store_private(store_id,status_note,suspended_from_status,suspended_at)
  values (p_store,left(btrim(p_reason),300),s.status,now())
  on conflict (store_id) do update
    set status_note=left(btrim(p_reason),300),
        suspended_from_status=s.status,
        suspended_at=now();

  update public.stores set status='suspended' where id=p_store;
  perform private.notify(s.owner_id,'store_suspended','Your store was suspended',left(btrim(p_reason),300),jsonb_build_object('store_id',p_store));
  perform private.audit(auth.uid(),'suspend_store','store',p_store,
    jsonb_build_object('status',s.status),
    jsonb_build_object('status','suspended','reason',left(btrim(p_reason),300)));
end
$function$;

create or replace function public.reinstate_store(p_store text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare s public.stores%rowtype; v_previous text; v_restored text;
begin
  perform private.need_admin();
  select * into s from public.stores where id=p_store for update;
  if not found or s.is_official then
    raise exception 'That store cannot be reinstated.';
  end if;
  if s.status <> 'suspended' then
    raise exception 'Only suspended stores can be reinstated.';
  end if;

  select suspended_from_status into v_previous
    from public.store_private where store_id=p_store for update;
  -- Legacy suspended rows have no saved state: infer only from approval evidence.
  v_restored := case
    when v_previous in ('pending','approved') then v_previous
    when s.approved_at is not null then 'approved'
    else 'pending'
  end;

  update public.stores set status=v_restored where id=p_store;
  update public.store_private
     set suspended_from_status=null,suspended_at=null,
         status_note=case when nullif(btrim(p_reason),'') is null then status_note else left(btrim(p_reason),300) end
   where store_id=p_store;

  perform private.notify(s.owner_id,'store_reinstated','Your store has been reinstated',
    coalesce(nullif(left(btrim(p_reason),300),''),'Your store status has been restored.'),
    jsonb_build_object('store_id',p_store,'restored_status',v_restored));
  perform private.audit(auth.uid(),'reinstate_store','store',p_store,
    jsonb_build_object('status',s.status),
    jsonb_build_object('status',v_restored,'reason',p_reason,'restored_from',v_previous));
end
$function$;

create or replace function public.review_product(p_product text, p_decision text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare p public.products%rowtype; s public.stores%rowtype; v_owner uuid;
begin
  perform private.need_admin();
  if p_decision is null or p_decision not in ('publish','reject') then
    raise exception 'Decision must be publish or reject.';
  end if;
  if p_decision='reject' and (p_note is null or length(btrim(p_note))<3) then
    raise exception 'A rejection reason of at least 3 characters is required.';
  end if;

  select * into p from public.products where id=p_product for update;
  if not found then raise exception 'Product not found.'; end if;
  if p.status <> 'pending_review' then
    raise exception 'Only products awaiting review can be moderated.';
  end if;

  select * into s from public.stores where id=p.store_id for update;
  if not found then raise exception 'Product store not found.'; end if;
  if p_decision='publish' and (s.status <> 'approved' or not private.store_live(s.id)) then
    raise exception 'Products can only be published for eligible, live stores.';
  end if;
  v_owner:=s.owner_id;

  update public.products
    set status=case p_decision when 'publish' then 'published' else 'rejected' end,
        updated_at=now()
    where id=p_product;
  insert into public.product_private(product_id,review_note,reviewed_by,reviewed_at)
  values (p_product,left(p_note,500),auth.uid(),now())
  on conflict (product_id) do update
    set review_note=left(p_note,500),reviewed_by=auth.uid(),reviewed_at=now();

  perform private.notify(v_owner,'product_'||p_decision,
    case p_decision when 'publish' then 'Product published' else 'Product needs changes' end,
    p.name||coalesce(': '||left(p_note,500),''),jsonb_build_object('product_id',p_product));
  perform private.audit(auth.uid(),'review_product','product',p_product,
    jsonb_build_object('status',p.status,'store_id',p.store_id),
    jsonb_build_object('decision',p_decision,'note',p_note,'store_status',s.status,'activation_status',s.activation_status));
end
$function$;

revoke all on function public.suspend_store(text,text) from public,anon;
revoke all on function public.reinstate_store(text,text) from public,anon;
revoke all on function public.review_product(text,text,text) from public,anon;
grant execute on function public.suspend_store(text,text) to authenticated;
grant execute on function public.reinstate_store(text,text) to authenticated;
grant execute on function public.review_product(text,text,text) to authenticated;
