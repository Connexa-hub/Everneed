-- FIN-03: read-only verification of legacy refunds already marked processed.
-- Processing timestamps are captured on new transitions; legacy rows without them fail closed.
begin;

alter table public.refunds
  add column if not exists processed_at timestamptz;

create or replace function private.stamp_refund_processed_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'INSERT' then
    -- A caller may never choose the audit timestamp, including on a direct
    -- INSERT already marked processed.
    if new.status = 'processed' then
      new.processed_at := clock_timestamp();
    else
      new.processed_at := null;
    end if;
    return new;
  end if;

  if (old.status = 'processed' or old.processed_at is not null)
     and new.processed_at is distinct from old.processed_at then
    raise exception 'Refund processed_at is immutable once processed.' using errcode = '23514';
  end if;

  if old.status = 'processed' then
    return new;
  end if;

  if new.status = 'processed' then
    -- Preserve an existing server timestamp; otherwise stamp this first transition.
    if old.processed_at is null then
      new.processed_at := clock_timestamp();
    else
      new.processed_at := old.processed_at;
    end if;
  elsif new.processed_at is distinct from old.processed_at then
    raise exception 'Refund processed_at is server-authored.' using errcode = '23514';
  end if;
  return new;
end
$function$;

revoke all on function private.stamp_refund_processed_at() from public, anon, authenticated, service_role;

drop trigger if exists refunds_stamp_processed_at on public.refunds;
create trigger refunds_stamp_processed_at
before insert or update of status, processed_at on public.refunds
for each row execute function private.stamp_refund_processed_at();

create or replace function private.audit_processed_refunds(p_refund_id text default null)
returns table (refund_id text, provider_refund_id uuid, verified boolean, reason text)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required.';
  end if;

  return query
  with processed as (
    select r.id, r.order_id, r.amount, r.processed_at,
           o.user_id, o.currency, o.checkout_snapshot,
           o.checkout_snapshot_version, o.checkout_snapshot_hash, o.total,
           case when o.checkout_snapshot->>'currency_exponent' ~ '^[0-4]$'
             then (o.checkout_snapshot->>'currency_exponent')::smallint else null end as exponent,
           case when o.checkout_snapshot #>> '{amounts,total_minor}' ~ '^[0-9]+$'
             then (o.checkout_snapshot #>> '{amounts,total_minor}')::numeric else null end as snapshot_total_minor
      from public.refunds r
      join public.orders o on o.id = r.order_id
     where r.status = 'processed'
       and (p_refund_id is null or r.id = p_refund_id)
  ),
  evidence as (
    select p.*,
           (select count(*)::integer from private.provider_refunds pr0 where pr0.refund_id = p.id) as evidence_count,
           pr.id as pr_id, pr.provider, pr.status as provider_status,
           pr.submitted_at, pr.confirmed_at, pr.provider_refund_reference,
           pr.idempotency_key, pr.amount_minor, pr.currency as provider_currency,
           pr.currency_exponent as provider_exponent, pr.payment_attempt_id
      from processed p
      left join lateral (
        select pr1.* from private.provider_refunds pr1
         where pr1.refund_id = p.id
         order by pr1.created_at, pr1.id
         limit 1
      ) pr on true
  ),
  checked as (
    select e.*,
      case
        when e.evidence_count = 0 then 'provider_evidence_missing'
        when e.evidence_count <> 1 then 'provider_evidence_count_not_one'
        when e.processed_at is null
          then 'refund_processed_timestamp_missing'
        when e.confirmed_at is null
          then 'provider_confirmation_timestamp_missing'
        when e.submitted_at is null
          then 'provider_submission_timestamp_missing'
        when e.confirmed_at < e.submitted_at
          then 'provider_confirmation_before_submission'
        when e.confirmed_at > e.processed_at
          then 'provider_confirmation_after_processing'
        when e.provider <> 'paystack' or e.provider_status <> 'succeeded'
          or e.submitted_at is null
          or nullif(trim(e.provider_refund_reference), '') is null
          or nullif(trim(e.idempotency_key), '') is null
          then 'provider_confirmation_incomplete'
        when e.checkout_snapshot is null
          or e.checkout_snapshot_version is distinct from 1
          or e.checkout_snapshot_hash is null
          or e.exponent is null
          or jsonb_typeof(e.checkout_snapshot) <> 'object'
          or e.checkout_snapshot->>'order_id' is distinct from e.order_id
          or e.checkout_snapshot->>'user_id' is distinct from e.user_id::text
          or e.checkout_snapshot->>'currency' is distinct from e.currency
          or e.checkout_snapshot_hash is distinct from encode(
            extensions.digest(convert_to(e.checkout_snapshot::text, 'UTF8'), 'sha256'), 'hex'
          )
          or e.snapshot_total_minor is null
          or e.snapshot_total_minor is distinct from e.total * power(10::numeric, e.exponent)
          then 'immutable_order_snapshot_invalid'
        when e.amount * power(10::numeric, e.exponent) <> e.amount_minor::numeric
          then 'refund_amount_mismatch'
        when e.provider_currency is distinct from e.currency
          or e.provider_exponent is distinct from e.exponent
          then 'refund_currency_mismatch'
        when not exists (
          select 1 from private.payment_attempts pa
           where pa.id = e.payment_attempt_id
             and pa.order_id = e.order_id
             and pa.user_id = e.user_id
             and pa.provider = 'paystack'
             and pa.status = 'succeeded'
             and pa.provider_transaction_id is not null
             and pa.verified_at is not null
             and pa.succeeded_at is not null
             and pa.amount_minor = e.snapshot_total_minor
             and pa.currency = e.currency
             and pa.currency_exponent = e.exponent
             and pa.checkout_snapshot_version = e.checkout_snapshot_version
             and pa.checkout_snapshot_hash = e.checkout_snapshot_hash
        ) then 'verified_charge_attempt_missing_or_mismatched'
        else null
      end as failure_reason
      from evidence e
  )
  select c.id, c.pr_id, c.failure_reason is null,
         coalesce(c.failure_reason, 'provider_confirmation_matches_immutable_order')
    from checked c
   order by c.id;
end
$function$;

revoke all on function private.audit_processed_refunds(text) from public, anon, authenticated, service_role;
grant execute on function private.audit_processed_refunds(text) to service_role;

commit;
