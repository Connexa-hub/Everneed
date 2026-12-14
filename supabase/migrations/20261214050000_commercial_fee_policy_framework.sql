-- 20261214050000: owner-approved, versioned commercial fee policy and server-side quote primitives.
-- No fee rows are seeded: a missing policy is not an approved zero-fee policy.
-- This migration does not apply to staging/production; CI replays it locally.

create schema if not exists private;

create table if not exists private.commercial_fee_policies (
  id uuid primary key default gen_random_uuid(),
  policy_kind text not null check (policy_kind in ('commission', 'delivery')),
  policy_version text not null check (length(trim(policy_version)) between 1 and 80),
  country text not null check (country ~ '^[A-Z]{2}$'),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  route text not null check (route in ('any', 'direct', 'hub')),
  currency_exponent smallint not null check (currency_exponent between 0 and 4),
  commission_rate_pct numeric(7,4),
  delivery_fee_minor bigint,
  seller_terms_version text,
  effective_from timestamptz not null,
  effective_until timestamptz,
  approved_by uuid,
  approved_at timestamptz,
  approval_reference text,
  created_at timestamptz not null default now(),
  constraint commercial_fee_policy_effective_window
    check (effective_until is null or effective_until > effective_from),
  constraint commercial_fee_policy_approval_pair
    check (
      (approved_by is null and approved_at is null and approval_reference is null)
      or
      (approved_by is not null and approved_at is not null and length(trim(coalesce(approval_reference,''))) > 0)
    ),
  constraint commercial_fee_policy_kind_fields
    check (
      (
        policy_kind = 'commission'
        and route = 'any'
        and commission_rate_pct is not null
        and commission_rate_pct between 0 and 100
        and delivery_fee_minor is null
        and length(trim(coalesce(seller_terms_version,''))) > 0
      )
      or
      (
        policy_kind = 'delivery'
        and route in ('direct','hub')
        and commission_rate_pct is null
        and delivery_fee_minor is not null
        and delivery_fee_minor >= 0
        and seller_terms_version is null
      )
    ),
  constraint commercial_fee_policy_version_unique
    unique (policy_kind,country,currency,route,policy_version)
);

comment on table private.commercial_fee_policies is
  'Owner-approved commercial fee schedules. No seed/default rows; zero is valid only as an explicit approved policy.';
comment on column private.commercial_fee_policies.delivery_fee_minor is
  'Flat delivery amount in the currency minor unit. Route-specific tariff only; no distance or carrier formula is implied.';
comment on column private.commercial_fee_policies.commission_rate_pct is
  'Approved percentage applied to the immutable seller commission basis in minor units, not a client-supplied price.';
comment on column private.commercial_fee_policies.approval_reference is
  'Reference to the explicit owner/finance approval record; blank or absent means unapproved.';

create table if not exists private.seller_fee_policy_acceptances (
  store_id text not null references public.stores(id) on delete restrict,
  policy_id uuid not null references private.commercial_fee_policies(id) on delete restrict,
  accepted_by uuid not null,
  accepted_at timestamptz not null default now(),
  seller_terms_version text not null,
  primary key (store_id,policy_id,accepted_by)
);

comment on table private.seller_fee_policy_acceptances is
  'Immutable evidence that the current store owner accepted the exact commission policy and seller terms version.';

create table if not exists private.commercial_fee_policy_revocations (
  policy_id uuid primary key references private.commercial_fee_policies(id) on delete restrict,
  revoked_by uuid not null,
  revoked_at timestamptz not null default now(),
  reason text not null check (length(trim(reason)) between 8 and 1000),
  approval_reference text not null check (length(trim(approval_reference)) between 1 and 160)
);

comment on table private.commercial_fee_policy_revocations is
  'Append-only owner-controlled emergency revocation records for an approved commercial fee policy.';

alter table private.commercial_fee_policy_revocations enable row level security;
revoke all on private.commercial_fee_policy_revocations from public, anon, authenticated, service_role;

alter table private.commercial_fee_policies enable row level security;
alter table private.seller_fee_policy_acceptances enable row level security;
revoke all on private.commercial_fee_policies from public, anon, authenticated, service_role;
revoke all on private.seller_fee_policy_acceptances from public, anon, authenticated, service_role;

create or replace function private.reject_seller_fee_acceptance_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'Seller fee policy acceptance evidence is immutable.'
    using errcode = '55000';
end
$$;

revoke all on function private.reject_seller_fee_acceptance_mutation() from public, anon, authenticated, service_role;

create or replace function private.guard_commercial_fee_policy_immutability()
returns trigger
language plpgsql
security definer
set search_path = ''
as $
begin
  if tg_table_name = 'commercial_fee_policies' then
    if old.approved_at is null then
      if tg_op = 'DELETE' then return old; else return new; end if;
    end if;
  end if;
  raise exception 'Approved commercial fee policies and revocation records are immutable; supersede or revoke by append-only record.'
    using errcode = '55000';
end
$;

revoke all on function private.guard_commercial_fee_policy_immutability() from public, anon, authenticated, service_role;

drop trigger if exists commercial_fee_policy_immutable on private.commercial_fee_policies;
create trigger commercial_fee_policy_immutable
before update or delete on private.commercial_fee_policies
for each row execute function private.guard_commercial_fee_policy_immutability();

drop trigger if exists commercial_fee_policy_revocation_immutable on private.commercial_fee_policy_revocations;
create trigger commercial_fee_policy_revocation_immutable
before update or delete on private.commercial_fee_policy_revocations
for each row execute function private.guard_commercial_fee_policy_immutability();

drop trigger if exists seller_fee_policy_acceptance_immutable on private.seller_fee_policy_acceptances;
create trigger seller_fee_policy_acceptance_immutable
before update or delete on private.seller_fee_policy_acceptances
for each row execute function private.reject_seller_fee_acceptance_mutation();

create or replace function public.accept_seller_fee_policy(p_store_id text, p_policy_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_owner uuid;
  v_policy private.commercial_fee_policies%rowtype;
begin
  if v_actor is null then
    raise exception 'An authenticated seller account is required.';
  end if;
  if nullif(trim(p_store_id),'') is null or p_policy_id is null then
    raise exception 'Store and fee policy are required.';
  end if;

  select s.owner_id into v_owner
  from public.stores s
  where s.id = p_store_id;

  if not found or v_owner is distinct from v_actor then
    raise exception 'Only the current store owner can accept its fee policy.';
  end if;

  select p.* into v_policy
  from private.commercial_fee_policies p
  where p.id = p_policy_id
    and p.policy_kind = 'commission'
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= now()
    and (p.effective_until is null or p.effective_until > now())
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if not found then
    raise exception 'The commission policy is not currently approved and effective.';
  end if;

  insert into private.seller_fee_policy_acceptances(store_id,policy_id,accepted_by,seller_terms_version)
  values(p_store_id,p_policy_id,v_actor,v_policy.seller_terms_version)
  on conflict (store_id,policy_id,accepted_by) do nothing;

  return jsonb_build_object(
    'accepted', true,
    'store_id', p_store_id,
    'policy_id', p_policy_id,
    'policy_version', v_policy.policy_version,
    'seller_terms_version', v_policy.seller_terms_version
  );
end
$$;

revoke all on function public.accept_seller_fee_policy(text,uuid) from public, anon, service_role;
grant execute on function public.accept_seller_fee_policy(text,uuid) to authenticated;

create or replace function private.commercial_expected_currency_exponent(p_currency text)
returns smallint
language plpgsql
immutable
security definer
set search_path = ''
as $$
begin
  case upper(coalesce(p_currency,''))
    when 'NGN' then return 2;
    when 'GHS' then return 2;
    when 'KES' then return 2;
    when 'ZAR' then return 2;
    when 'GBP' then return 2;
    when 'USD' then return 2;
    else
      raise exception 'Unsupported commercial quote currency: %', p_currency;
  end case;
end
$$;

revoke all on function private.commercial_expected_currency_exponent(text) from public, anon, authenticated, service_role;

create or replace function private.commercial_commission_minor(p_basis_minor bigint,p_rate_pct numeric)
returns bigint
language plpgsql
immutable
security definer
set search_path = ''
as $$
begin
  if p_basis_minor is null or p_basis_minor < 0
     or p_rate_pct is null or p_rate_pct < 0 or p_rate_pct > 100 then
    raise exception 'Invalid commission calculation input.';
  end if;
  return round(p_basis_minor::numeric * p_rate_pct / 100)::bigint;
end
$$;

revoke all on function private.commercial_commission_minor(bigint,numeric) from public, anon, authenticated, service_role;

create or replace function private.resolve_commercial_fee_policy(
  p_policy_kind text,
  p_country text,
  p_currency text,
  p_route text,
  p_store_id text,
  p_quoted_at timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_policy private.commercial_fee_policies%rowtype;
  v_owner uuid;
begin
  if p_policy_kind is null or p_policy_kind not in ('commission','delivery')
     or p_country is null or p_country !~ '^[A-Z]{2}
    raise exception 'Invalid commercial fee policy lookup.';
  end if;

  if (p_policy_kind = 'commission' and (p_route <> 'any' or nullif(trim(p_store_id),'') is null))
     or (p_policy_kind = 'delivery' and (p_route not in ('direct','hub') or p_store_id is not null)) then
    raise exception 'Commercial fee policy scope does not match the fee type.';
  end if;

  select count(*) into v_count
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at)
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if v_count <> 1 then
    raise exception 'No unique approved % fee policy for %/% route % at quote time.',
      p_policy_kind,p_country,p_currency,p_route;
  end if;

  select p.* into strict v_policy
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at);

  if p_policy_kind = 'commission' then
    select s.owner_id into v_owner
    from public.stores s
    where s.id = p_store_id;

    if not found or v_owner is null or not exists (
      select 1
      from private.seller_fee_policy_acceptances a
      where a.store_id = p_store_id
        and a.policy_id = v_policy.id
        and a.accepted_by = v_owner
        and a.seller_terms_version = v_policy.seller_terms_version
    ) then
      raise exception 'The current seller has not accepted the approved commission policy.';
    end if;
  end if;

  return jsonb_build_object(
    'policy_id',v_policy.id,
    'policy_kind',v_policy.policy_kind,
    'policy_version',v_policy.policy_version,
    'country',v_policy.country,
    'currency',v_policy.currency,
    'route',v_policy.route,
    'currency_exponent',v_policy.currency_exponent,
    'commission_rate_pct',v_policy.commission_rate_pct,
    'delivery_fee_minor',v_policy.delivery_fee_minor,
    'seller_terms_version',v_policy.seller_terms_version,
    'effective_from',v_policy.effective_from,
    'effective_until',v_policy.effective_until,
    'approved_at',v_policy.approved_at,
    'approval_reference',v_policy.approval_reference
  );
end
$$;

revoke all on function private.resolve_commercial_fee_policy(text,text,text,text,text,timestamptz) from public, anon, authenticated, service_role;

create or replace function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_is_official boolean;
  v_owner uuid;
  v_rate numeric;
  v_commission_minor bigint;
  v_delivery_minor bigint;
  v_total_commission_minor bigint := 0;
  v_exponent smallint;
  v_seller_quotes jsonb := '[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
begin
  if p_country is null or p_country !~ '^[A-Z]{2}
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_currency is null or p_currency !~ '^[A-Z]{3}
    raise exception 'Invalid commercial fee policy lookup.';
  end if;

  if (p_policy_kind = 'commission' and (p_route <> 'any' or nullif(trim(p_store_id),'') is null))
     or (p_policy_kind = 'delivery' and (p_route not in ('direct','hub') or p_store_id is not null)) then
    raise exception 'Commercial fee policy scope does not match the fee type.';
  end if;

  select count(*) into v_count
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at)
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if v_count <> 1 then
    raise exception 'No unique approved % fee policy for %/% route % at quote time.',
      p_policy_kind,p_country,p_currency,p_route;
  end if;

  select p.* into strict v_policy
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at);

  if p_policy_kind = 'commission' then
    select s.owner_id into v_owner
    from public.stores s
    where s.id = p_store_id;

    if not found or v_owner is null or not exists (
      select 1
      from private.seller_fee_policy_acceptances a
      where a.store_id = p_store_id
        and a.policy_id = v_policy.id
        and a.accepted_by = v_owner
        and a.seller_terms_version = v_policy.seller_terms_version
    ) then
      raise exception 'The current seller has not accepted the approved commission policy.';
    end if;
  end if;

  return jsonb_build_object(
    'policy_id',v_policy.id,
    'policy_kind',v_policy.policy_kind,
    'policy_version',v_policy.policy_version,
    'country',v_policy.country,
    'currency',v_policy.currency,
    'route',v_policy.route,
    'currency_exponent',v_policy.currency_exponent,
    'commission_rate_pct',v_policy.commission_rate_pct,
    'delivery_fee_minor',v_policy.delivery_fee_minor,
    'seller_terms_version',v_policy.seller_terms_version,
    'effective_from',v_policy.effective_from,
    'effective_until',v_policy.effective_until,
    'approved_at',v_policy.approved_at,
    'approval_reference',v_policy.approval_reference
  );
end
$$;

revoke all on function private.resolve_commercial_fee_policy(text,text,text,text,text,timestamptz) from public, anon, authenticated, service_role;

create or replace function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_is_official boolean;
  v_owner uuid;
  v_rate numeric;
  v_commission_minor bigint;
  v_delivery_minor bigint;
  v_total_commission_minor bigint := 0;
  v_exponent smallint;
  v_seller_quotes jsonb := '[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
begin
  if p_country !~ '^[A-Z]{2}$' or p_currency !~ '^[A-Z]{3}$'
     or p_route not in ('direct','hub') or p_quoted_at is null
     or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_route is null or p_quoted_at is null then
    raise exception 'Invalid commercial fee policy lookup.';
  end if;

  if (p_policy_kind = 'commission' and (p_route <> 'any' or nullif(trim(p_store_id),'') is null))
     or (p_policy_kind = 'delivery' and (p_route not in ('direct','hub') or p_store_id is not null)) then
    raise exception 'Commercial fee policy scope does not match the fee type.';
  end if;

  select count(*) into v_count
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at)
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if v_count <> 1 then
    raise exception 'No unique approved % fee policy for %/% route % at quote time.',
      p_policy_kind,p_country,p_currency,p_route;
  end if;

  select p.* into strict v_policy
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at);

  if p_policy_kind = 'commission' then
    select s.owner_id into v_owner
    from public.stores s
    where s.id = p_store_id;

    if not found or v_owner is null or not exists (
      select 1
      from private.seller_fee_policy_acceptances a
      where a.store_id = p_store_id
        and a.policy_id = v_policy.id
        and a.accepted_by = v_owner
        and a.seller_terms_version = v_policy.seller_terms_version
    ) then
      raise exception 'The current seller has not accepted the approved commission policy.';
    end if;
  end if;

  return jsonb_build_object(
    'policy_id',v_policy.id,
    'policy_kind',v_policy.policy_kind,
    'policy_version',v_policy.policy_version,
    'country',v_policy.country,
    'currency',v_policy.currency,
    'route',v_policy.route,
    'currency_exponent',v_policy.currency_exponent,
    'commission_rate_pct',v_policy.commission_rate_pct,
    'delivery_fee_minor',v_policy.delivery_fee_minor,
    'seller_terms_version',v_policy.seller_terms_version,
    'effective_from',v_policy.effective_from,
    'effective_until',v_policy.effective_until,
    'approved_at',v_policy.approved_at,
    'approval_reference',v_policy.approval_reference
  );
end
$$;

revoke all on function private.resolve_commercial_fee_policy(text,text,text,text,text,timestamptz) from public, anon, authenticated, service_role;

create or replace function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_is_official boolean;
  v_owner uuid;
  v_rate numeric;
  v_commission_minor bigint;
  v_delivery_minor bigint;
  v_total_commission_minor bigint := 0;
  v_exponent smallint;
  v_seller_quotes jsonb := '[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
begin
  if p_country !~ '^[A-Z]{2}$' or p_currency !~ '^[A-Z]{3}$'
     or p_route not in ('direct','hub') or p_quoted_at is null
     or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_currency is null or p_currency !~ '^[A-Z]{3}
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_currency is null or p_currency !~ '^[A-Z]{3}
    raise exception 'Invalid commercial fee policy lookup.';
  end if;

  if (p_policy_kind = 'commission' and (p_route <> 'any' or nullif(trim(p_store_id),'') is null))
     or (p_policy_kind = 'delivery' and (p_route not in ('direct','hub') or p_store_id is not null)) then
    raise exception 'Commercial fee policy scope does not match the fee type.';
  end if;

  select count(*) into v_count
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at)
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if v_count <> 1 then
    raise exception 'No unique approved % fee policy for %/% route % at quote time.',
      p_policy_kind,p_country,p_currency,p_route;
  end if;

  select p.* into strict v_policy
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at);

  if p_policy_kind = 'commission' then
    select s.owner_id into v_owner
    from public.stores s
    where s.id = p_store_id;

    if not found or v_owner is null or not exists (
      select 1
      from private.seller_fee_policy_acceptances a
      where a.store_id = p_store_id
        and a.policy_id = v_policy.id
        and a.accepted_by = v_owner
        and a.seller_terms_version = v_policy.seller_terms_version
    ) then
      raise exception 'The current seller has not accepted the approved commission policy.';
    end if;
  end if;

  return jsonb_build_object(
    'policy_id',v_policy.id,
    'policy_kind',v_policy.policy_kind,
    'policy_version',v_policy.policy_version,
    'country',v_policy.country,
    'currency',v_policy.currency,
    'route',v_policy.route,
    'currency_exponent',v_policy.currency_exponent,
    'commission_rate_pct',v_policy.commission_rate_pct,
    'delivery_fee_minor',v_policy.delivery_fee_minor,
    'seller_terms_version',v_policy.seller_terms_version,
    'effective_from',v_policy.effective_from,
    'effective_until',v_policy.effective_until,
    'approved_at',v_policy.approved_at,
    'approval_reference',v_policy.approval_reference
  );
end
$$;

revoke all on function private.resolve_commercial_fee_policy(text,text,text,text,text,timestamptz) from public, anon, authenticated, service_role;

create or replace function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_is_official boolean;
  v_owner uuid;
  v_rate numeric;
  v_commission_minor bigint;
  v_delivery_minor bigint;
  v_total_commission_minor bigint := 0;
  v_exponent smallint;
  v_seller_quotes jsonb := '[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
begin
  if p_country !~ '^[A-Z]{2}$' or p_currency !~ '^[A-Z]{3}$'
     or p_route not in ('direct','hub') or p_quoted_at is null
     or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_route is null or p_quoted_at is null then
    raise exception 'Invalid commercial fee policy lookup.';
  end if;

  if (p_policy_kind = 'commission' and (p_route <> 'any' or nullif(trim(p_store_id),'') is null))
     or (p_policy_kind = 'delivery' and (p_route not in ('direct','hub') or p_store_id is not null)) then
    raise exception 'Commercial fee policy scope does not match the fee type.';
  end if;

  select count(*) into v_count
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at)
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if v_count <> 1 then
    raise exception 'No unique approved % fee policy for %/% route % at quote time.',
      p_policy_kind,p_country,p_currency,p_route;
  end if;

  select p.* into strict v_policy
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at);

  if p_policy_kind = 'commission' then
    select s.owner_id into v_owner
    from public.stores s
    where s.id = p_store_id;

    if not found or v_owner is null or not exists (
      select 1
      from private.seller_fee_policy_acceptances a
      where a.store_id = p_store_id
        and a.policy_id = v_policy.id
        and a.accepted_by = v_owner
        and a.seller_terms_version = v_policy.seller_terms_version
    ) then
      raise exception 'The current seller has not accepted the approved commission policy.';
    end if;
  end if;

  return jsonb_build_object(
    'policy_id',v_policy.id,
    'policy_kind',v_policy.policy_kind,
    'policy_version',v_policy.policy_version,
    'country',v_policy.country,
    'currency',v_policy.currency,
    'route',v_policy.route,
    'currency_exponent',v_policy.currency_exponent,
    'commission_rate_pct',v_policy.commission_rate_pct,
    'delivery_fee_minor',v_policy.delivery_fee_minor,
    'seller_terms_version',v_policy.seller_terms_version,
    'effective_from',v_policy.effective_from,
    'effective_until',v_policy.effective_until,
    'approved_at',v_policy.approved_at,
    'approval_reference',v_policy.approval_reference
  );
end
$$;

revoke all on function private.resolve_commercial_fee_policy(text,text,text,text,text,timestamptz) from public, anon, authenticated, service_role;

create or replace function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_is_official boolean;
  v_owner uuid;
  v_rate numeric;
  v_commission_minor bigint;
  v_delivery_minor bigint;
  v_total_commission_minor bigint := 0;
  v_exponent smallint;
  v_seller_quotes jsonb := '[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
begin
  if p_country !~ '^[A-Z]{2}$' or p_currency !~ '^[A-Z]{3}$'
     or p_route not in ('direct','hub') or p_quoted_at is null
     or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_route is null or p_route not in ('direct','hub') or p_quoted_at is null
     or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_currency is null or p_currency !~ '^[A-Z]{3}
    raise exception 'Invalid commercial fee policy lookup.';
  end if;

  if (p_policy_kind = 'commission' and (p_route <> 'any' or nullif(trim(p_store_id),'') is null))
     or (p_policy_kind = 'delivery' and (p_route not in ('direct','hub') or p_store_id is not null)) then
    raise exception 'Commercial fee policy scope does not match the fee type.';
  end if;

  select count(*) into v_count
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at)
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if v_count <> 1 then
    raise exception 'No unique approved % fee policy for %/% route % at quote time.',
      p_policy_kind,p_country,p_currency,p_route;
  end if;

  select p.* into strict v_policy
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at);

  if p_policy_kind = 'commission' then
    select s.owner_id into v_owner
    from public.stores s
    where s.id = p_store_id;

    if not found or v_owner is null or not exists (
      select 1
      from private.seller_fee_policy_acceptances a
      where a.store_id = p_store_id
        and a.policy_id = v_policy.id
        and a.accepted_by = v_owner
        and a.seller_terms_version = v_policy.seller_terms_version
    ) then
      raise exception 'The current seller has not accepted the approved commission policy.';
    end if;
  end if;

  return jsonb_build_object(
    'policy_id',v_policy.id,
    'policy_kind',v_policy.policy_kind,
    'policy_version',v_policy.policy_version,
    'country',v_policy.country,
    'currency',v_policy.currency,
    'route',v_policy.route,
    'currency_exponent',v_policy.currency_exponent,
    'commission_rate_pct',v_policy.commission_rate_pct,
    'delivery_fee_minor',v_policy.delivery_fee_minor,
    'seller_terms_version',v_policy.seller_terms_version,
    'effective_from',v_policy.effective_from,
    'effective_until',v_policy.effective_until,
    'approved_at',v_policy.approved_at,
    'approval_reference',v_policy.approval_reference
  );
end
$$;

revoke all on function private.resolve_commercial_fee_policy(text,text,text,text,text,timestamptz) from public, anon, authenticated, service_role;

create or replace function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_is_official boolean;
  v_owner uuid;
  v_rate numeric;
  v_commission_minor bigint;
  v_delivery_minor bigint;
  v_total_commission_minor bigint := 0;
  v_exponent smallint;
  v_seller_quotes jsonb := '[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
begin
  if p_country !~ '^[A-Z]{2}$' or p_currency !~ '^[A-Z]{3}$'
     or p_route not in ('direct','hub') or p_quoted_at is null
     or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;

     or p_route is null or p_quoted_at is null then
    raise exception 'Invalid commercial fee policy lookup.';
  end if;

  if (p_policy_kind = 'commission' and (p_route <> 'any' or nullif(trim(p_store_id),'') is null))
     or (p_policy_kind = 'delivery' and (p_route not in ('direct','hub') or p_store_id is not null)) then
    raise exception 'Commercial fee policy scope does not match the fee type.';
  end if;

  select count(*) into v_count
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at)
    and not exists (select 1 from private.commercial_fee_policy_revocations r where r.policy_id=p.id);

  if v_count <> 1 then
    raise exception 'No unique approved % fee policy for %/% route % at quote time.',
      p_policy_kind,p_country,p_currency,p_route;
  end if;

  select p.* into strict v_policy
  from private.commercial_fee_policies p
  where p.policy_kind = p_policy_kind
    and p.country = p_country
    and p.currency = p_currency
    and p.route = p_route
    and p.approved_at is not null
    and p.approved_by is not null
    and length(trim(coalesce(p.approval_reference,''))) > 0
    and p.effective_from <= p_quoted_at
    and (p.effective_until is null or p.effective_until > p_quoted_at);

  if p_policy_kind = 'commission' then
    select s.owner_id into v_owner
    from public.stores s
    where s.id = p_store_id;

    if not found or v_owner is null or not exists (
      select 1
      from private.seller_fee_policy_acceptances a
      where a.store_id = p_store_id
        and a.policy_id = v_policy.id
        and a.accepted_by = v_owner
        and a.seller_terms_version = v_policy.seller_terms_version
    ) then
      raise exception 'The current seller has not accepted the approved commission policy.';
    end if;
  end if;

  return jsonb_build_object(
    'policy_id',v_policy.id,
    'policy_kind',v_policy.policy_kind,
    'policy_version',v_policy.policy_version,
    'country',v_policy.country,
    'currency',v_policy.currency,
    'route',v_policy.route,
    'currency_exponent',v_policy.currency_exponent,
    'commission_rate_pct',v_policy.commission_rate_pct,
    'delivery_fee_minor',v_policy.delivery_fee_minor,
    'seller_terms_version',v_policy.seller_terms_version,
    'effective_from',v_policy.effective_from,
    'effective_until',v_policy.effective_until,
    'approved_at',v_policy.approved_at,
    'approval_reference',v_policy.approval_reference
  );
end
$$;

revoke all on function private.resolve_commercial_fee_policy(text,text,text,text,text,timestamptz) from public, anon, authenticated, service_role;

create or replace function private.build_commercial_fee_quote(
  p_country text,
  p_currency text,
  p_route text,
  p_sellers jsonb,
  p_quoted_at timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_delivery_policy jsonb;
  v_commission_policy jsonb;
  v_seller jsonb;
  v_store_id text;
  v_basis_minor bigint;
  v_is_official boolean;
  v_owner uuid;
  v_rate numeric;
  v_commission_minor bigint;
  v_delivery_minor bigint;
  v_total_commission_minor bigint := 0;
  v_exponent smallint;
  v_seller_quotes jsonb := '[]'::jsonb;
  v_seller_count integer;
  v_distinct_seller_count integer;
begin
  if p_country !~ '^[A-Z]{2}$' or p_currency !~ '^[A-Z]{3}$'
     or p_route not in ('direct','hub') or p_quoted_at is null
     or jsonb_typeof(p_sellers) is distinct from 'array' then
    raise exception 'Invalid commercial quote request.';
  end if;

  v_seller_count := jsonb_array_length(p_sellers);
  if v_seller_count not between 1 and 50 then
    raise exception 'Commercial quote requires between 1 and 50 seller packages.';
  end if;

  select count(distinct value->>'store_id') into v_distinct_seller_count
  from jsonb_array_elements(p_sellers);
  if v_distinct_seller_count <> v_seller_count then
    raise exception 'Commercial quote contains duplicate seller packages.';
  end if;

  v_exponent := private.commercial_expected_currency_exponent(p_currency);
  v_delivery_policy := private.resolve_commercial_fee_policy(
    'delivery',p_country,p_currency,p_route,null,p_quoted_at
  );
  if (v_delivery_policy->>'currency_exponent')::smallint <> v_exponent then
    raise exception 'Delivery policy currency exponent does not match the supported currency contract.';
  end if;
  v_delivery_minor := (v_delivery_policy->>'delivery_fee_minor')::bigint;

  for v_seller in select value from jsonb_array_elements(p_sellers) loop
    v_store_id := nullif(trim(v_seller->>'store_id'),'');
    if v_store_id is null or coalesce(v_seller->>'commission_basis_minor','') !~ '^[0-9]+$' then
      raise exception 'Seller commission basis must be a non-negative integer minor-unit amount.';
    end if;
    v_basis_minor := (v_seller->>'commission_basis_minor')::bigint;

    select s.is_official,s.owner_id into v_is_official,v_owner
    from public.stores s
    where s.id = v_store_id;
    if not found then
      raise exception 'Commercial quote references an unknown seller store.';
    end if;

    if coalesce(v_is_official,false) then
      v_rate := 0;
      v_commission_minor := 0;
      v_commission_policy := null;
    else
      v_commission_policy := private.resolve_commercial_fee_policy(
        'commission',p_country,p_currency,'any',v_store_id,p_quoted_at
      );
      if (v_commission_policy->>'currency_exponent')::smallint <> v_exponent then
        raise exception 'Commission policy currency exponent does not match the supported currency contract.';
      end if;
      v_rate := (v_commission_policy->>'commission_rate_pct')::numeric;
      v_commission_minor := private.commercial_commission_minor(v_basis_minor,v_rate);
    end if;

    v_total_commission_minor := v_total_commission_minor + v_commission_minor;
    v_seller_quotes := v_seller_quotes || jsonb_build_array(jsonb_build_object(
      'store_id',v_store_id,
      'commission_basis_minor',v_basis_minor,
      'commission_rate_pct',v_rate,
      'commission_minor',v_commission_minor,
      'commission_policy_id',case when v_commission_policy is null then null else v_commission_policy->'policy_id' end,
      'commission_policy_version',case when v_commission_policy is null then null else v_commission_policy->'policy_version' end,
      'seller_terms_version',case when v_commission_policy is null then null else v_commission_policy->'seller_terms_version' end
    ));
  end loop;

  return jsonb_build_object(
    'schema_version',1,
    'quoted_at',p_quoted_at,
    'country',p_country,
    'currency',p_currency,
    'currency_exponent',v_exponent,
    'route',p_route,
    'delivery',jsonb_build_object(
      'policy_id',v_delivery_policy->'policy_id',
      'policy_version',v_delivery_policy->'policy_version',
      'amount_minor',v_delivery_minor,
      'currency_exponent',v_exponent
    ),
    'sellers',v_seller_quotes,
    'totals',jsonb_build_object(
      'delivery_fee_minor',v_delivery_minor,
      'commission_minor',v_total_commission_minor
    )
  );
end
$$;

revoke all on function private.build_commercial_fee_quote(text,text,text,jsonb,timestamptz) from public, anon, authenticated, service_role;
