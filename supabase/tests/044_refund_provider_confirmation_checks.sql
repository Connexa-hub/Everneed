-- FIN-03 regression: local refund approval must never imply provider processing.
-- Structural checks run on a fresh replay; all checks are read-only and transactional.
begin;

do $test$
declare
  refund_proc oid;
  guard_proc oid;
  refund_definition text;
  guard_definition text;
  refund_config text[];
  guard_config text[];
  trigger_enabled boolean;
  premature_processed_blocked boolean := false;
begin
  select p.oid, p.prosrc, p.proconfig
    into refund_proc, refund_definition, refund_config
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname = 'refund'
     and pg_get_function_identity_arguments(p.oid) = 'p_order text, p_seller_order text, p_amount numeric, p_reason text';

  if refund_proc is null then
    raise exception 'public.refund(text,text,numeric,text) is missing';
  end if;

  if not exists (
    select 1
      from pg_proc p
     where p.oid = refund_proc
       and p.prosecdef
       and coalesce(p.proconfig, array[]::text[]) @> array['search_path=""']
  ) then
    raise exception 'public.refund must be SECURITY DEFINER with an empty search_path';
  end if;

  if position('''approved''' in refund_definition) = 0
     or position('''processed'', auth.uid()' in refund_definition) > 0 then
    raise exception 'public.refund must create approved requests and must not assign processed';
  end if;

  if position('public.ledger_entries' in refund_definition) > 0
     or position('update public.orders' in refund_definition) > 0
     or position('refund_processed' in refund_definition) > 0 then
    raise exception 'public.refund must not post ledger entries, change payment status, or announce provider completion';
  end if;

  select p.oid, p.prosrc, p.proconfig
    into guard_proc, guard_definition, guard_config
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'private'
     and p.proname = 'guard_refund_provider_confirmation';

  if guard_proc is null
     or not exists (
       select 1
         from pg_proc p
        where p.oid = guard_proc
          and p.prosecdef
          and coalesce(p.proconfig, array[]::text[]) @> array['search_path=""']
     ) then
    raise exception 'provider-confirmation guard must be SECURITY DEFINER with an empty search_path';
  end if;

  if position('provider_refund.status' in guard_definition) = 0
     or position('provider_refund.confirmed_at' in guard_definition) = 0
     or position('''succeeded''' in guard_definition) = 0 then
    raise exception 'provider-confirmation guard must require succeeded status and confirmed_at';
  end if;

  select t.tgenabled <> 'D'
    into trigger_enabled
    from pg_trigger t
   where t.tgrelid = 'public.refunds'::regclass
     and t.tgname = 'refunds_require_provider_confirmation'
     and not t.tgisinternal;

  if trigger_enabled is distinct from true then
    raise exception 'refund provider-confirmation trigger is missing or disabled';
  end if;

  begin
    insert into public.refunds(id, order_id, amount, status)
    values ('refund-confirmation-negative-fixture', 'missing-order-must-not-reach-fk', 1, 'processed');
  exception when others then
    if sqlerrm = 'A refund cannot be marked processed before verified provider confirmation.' then
      premature_processed_blocked := true;
    else
      raise;
    end if;
  end;

  if not premature_processed_blocked then
    raise exception 'refund trigger allowed processed without a confirmed provider refund';
  end if;
end
$test$;

rollback;
