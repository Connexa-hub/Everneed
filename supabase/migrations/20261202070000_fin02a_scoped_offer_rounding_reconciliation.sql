-- FIN-02A corrective integration: freeze offer eligibility and keep
-- currency-minor-unit rounding separate from promotional discount funding.
begin;

create or replace function private.allocate_order_financial_items_v2_scoped(
  p_items jsonb,
  p_discount_minor bigint
)
returns jsonb
language plpgsql
immutable
security invoker
set search_path = ''
as $function$
declare
  v_count integer;
  v_gross_total numeric;
  v_eligible_gross_total numeric;
  v_discount numeric;
  v_allocated jsonb;
  v_seller_discount bigint;
  v_platform_discount bigint;
  v_commission bigint;
  v_seller_payable bigint;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Financial allocation items must be a JSON array.';
  end if;
  v_count := jsonb_array_length(p_items);
  if v_count < 1 or v_count > 50 then
    raise exception 'Financial allocation requires between 1 and 50 items.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where jsonb_typeof(e) <> 'object'
      or case when jsonb_typeof(e)='object'
           then (select count(*) from jsonb_object_keys(e))<>7
           else true
         end
      or not (e ?& array[
        'order_item_id','store_id','gross_minor','commission_rate',
        'seller_funding_bps','platform_funding_bps','offer_eligible'
      ])
      or jsonb_typeof(e->'order_item_id') <> 'string'
      or jsonb_typeof(e->'store_id') <> 'string'
      or jsonb_typeof(e->'gross_minor') <> 'number'
      or jsonb_typeof(e->'commission_rate') <> 'number'
      or jsonb_typeof(e->'seller_funding_bps') <> 'number'
      or jsonb_typeof(e->'platform_funding_bps') <> 'number'
      or jsonb_typeof(e->'offer_eligible') <> 'boolean'
      or coalesce(length(trim(e->>'order_item_id')),0) not between 1 and 128
      or coalesce(length(trim(e->>'store_id')),0) not between 1 and 128
      or (e->>'gross_minor')::numeric <> trunc((e->>'gross_minor')::numeric)
      or (e->>'gross_minor')::numeric not between 1 and 9223372036854775807
      or (e->>'seller_funding_bps')::numeric <> trunc((e->>'seller_funding_bps')::numeric)
      or (e->>'platform_funding_bps')::numeric <> trunc((e->>'platform_funding_bps')::numeric)
  ) then
    raise exception 'Financial allocation item shape is invalid.';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(
      order_item_id text, store_id text, gross_minor bigint,
      commission_rate numeric, seller_funding_bps integer,
      platform_funding_bps integer, offer_eligible boolean
    )
    where gross_minor is null or gross_minor <= 0
      or commission_rate is null or commission_rate not between 0 and 100
      or seller_funding_bps is null or seller_funding_bps not between 0 and 10000
      or platform_funding_bps is null or platform_funding_bps not between 0 and 10000
      or seller_funding_bps + platform_funding_bps <> 10000
      or offer_eligible is null
  ) then
    raise exception 'Financial allocation amount, commission, funding split or eligibility is invalid.';
  end if;
  if exists (
    select order_item_id
    from jsonb_to_recordset(p_items) as x(
      order_item_id text, store_id text, gross_minor bigint,
      commission_rate numeric, seller_funding_bps integer,
      platform_funding_bps integer, offer_eligible boolean
    )
    group by order_item_id having count(*) > 1
  ) then
    raise exception 'Financial allocation item identifiers must be unique.';
  end if;

  select sum(gross_minor::numeric),
         coalesce(sum(gross_minor::numeric) filter (where offer_eligible),0)
    into v_gross_total,v_eligible_gross_total
  from jsonb_to_recordset(p_items) as x(
    order_item_id text, store_id text, gross_minor bigint,
    commission_rate numeric, seller_funding_bps integer,
    platform_funding_bps integer, offer_eligible boolean
  );
  if v_gross_total is null or v_gross_total <= 0
     or v_gross_total > 9223372036854775807
     or p_discount_minor is null or p_discount_minor < 0
     or p_discount_minor::numeric > v_eligible_gross_total then
    raise exception 'Promotion discount exceeds the eligible merchandise amount.';
  end if;
  v_discount := p_discount_minor::numeric;

  with parsed as (
    select x.*,
      row_number() over (
        order by case when x.offer_eligible then 0 else 1 end, x.order_item_id
      ) as discount_rn,
      count(*) filter (where x.offer_eligible) over () as eligible_count
    from jsonb_to_recordset(p_items) as x(
      order_item_id text, store_id text, gross_minor bigint,
      commission_rate numeric, seller_funding_bps integer,
      platform_funding_bps integer, offer_eligible boolean
    )
  ),
  floors as (
    select *,
      case when offer_eligible and v_eligible_gross_total>0
        then floor(v_discount*gross_minor::numeric/v_eligible_gross_total)::bigint
        else 0::bigint end as discount_floor_minor
    from parsed
  ),
  discount_allocated as (
    select *,
      discount_floor_minor + case
        when offer_eligible and discount_rn=eligible_count
          then (v_discount-sum(discount_floor_minor::numeric)
            filter (where offer_eligible) over ())::bigint
        else 0 end as discount_minor
    from floors
  ),
  split as (
    select *,
      floor(discount_minor::numeric*seller_funding_bps/10000)::bigint
        as seller_discount_minor
    from discount_allocated
  ),
  calculated as (
    select *,
      discount_minor-seller_discount_minor as platform_discount_minor,
      gross_minor-seller_discount_minor as seller_consideration_minor,
      round((gross_minor-seller_discount_minor)::numeric*commission_rate/100)::bigint
        as commission_minor
    from split
  ),
  final as (
    select *,seller_consideration_minor-commission_minor as seller_payable_minor
    from calculated
  )
  select jsonb_agg(jsonb_build_object(
      'order_item_id',order_item_id,
      'store_id',store_id,
      'gross_minor',gross_minor,
      'discount_minor',discount_minor,
      'seller_discount_minor',seller_discount_minor,
      'platform_discount_minor',platform_discount_minor,
      'seller_consideration_minor',seller_consideration_minor,
      'commission_rate',commission_rate,
      'commission_minor',commission_minor,
      'seller_payable_minor',seller_payable_minor,
      'seller_funding_bps',seller_funding_bps,
      'platform_funding_bps',platform_funding_bps,
      'offer_eligible',offer_eligible
    ) order by order_item_id),
    coalesce(sum(seller_discount_minor),0),
    coalesce(sum(platform_discount_minor),0),
    coalesce(sum(commission_minor),0),
    coalesce(sum(seller_payable_minor),0)
  into v_allocated,v_seller_discount,v_platform_discount,v_commission,v_seller_payable
  from final;

  return jsonb_build_object(
    'schema_version',2,
    'rounding_policy','v1_explicit_rounding_adjustment_separate_v1',
    'funding_split_rounding_policy','seller_floor_platform_residual_v1',
    'gross_merchandise_minor',v_gross_total::bigint,
    'discount_minor',v_discount::bigint,
    'seller_funded_discount_minor',v_seller_discount,
    'platform_funded_discount_minor',v_platform_discount,
    'commission_minor',v_commission,
    'seller_payable_minor',v_seller_payable,
    'items',coalesce(v_allocated,'[]'::jsonb)
  );
end
$function$;

revoke all on function private.allocate_order_financial_items_v2_scoped(jsonb,bigint)
  from public,anon,authenticated,service_role;

create or replace function private.build_order_financial_snapshot_v2(p_order_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_v1 jsonb;
  v_offer_id text;
  v_currency text;
  v_exponent smallint;
  v_gross bigint;
  v_net bigint;
  v_discount bigint;
  v_rounding_adjustment bigint;
  v_delivery bigint;
  v_total bigint;
  v_item_count integer;
  v_input jsonb;
  v_alloc jsonb;
  v_items jsonb;
  v_store_allocations jsonb;
  v_platform_discount bigint;
  v_reservation uuid;
  v_reservations uuid[] := '{}';
  v_payload jsonb;
  v_offer_scope text;
  v_offer_target text;
  v_seller_bps integer;
  v_policy text := 'commission-policy-v1';
begin
  if p_order_id is null or length(trim(p_order_id)) not between 1 and 128 then
    raise exception 'Invalid order identifier.';
  end if;
  select * into strict v_order from public.orders where id=p_order_id for update;
  if v_order.checkout_snapshot is null or v_order.checkout_snapshot_version<>1
     or v_order.payment_status not in ('awaiting_payment','awaiting_transfer')
     or exists(select 1 from private.order_financial_snapshots_v2 where order_id=p_order_id) then
    raise exception 'Order is not eligible for financial snapshot v2.';
  end if;
  v_v1:=v_order.checkout_snapshot;
  v_offer_id:=v_order.financial_offer_id;
  v_currency:=upper(v_order.currency);
  v_exponent:=(v_v1->>'currency_exponent')::smallint;
  v_gross:=(v_v1->'amounts'->>'gross_merchandise_minor')::bigint;
  v_net:=(v_v1->'amounts'->>'net_merchandise_minor')::bigint;
  v_discount:=coalesce((v_v1->'amounts'->>'recorded_order_discount_minor')::bigint,0);
  v_delivery:=(v_v1->'amounts'->>'delivery_fee_minor')::bigint;
  v_total:=(v_v1->'amounts'->>'total_minor')::bigint;

  select count(*)::integer into v_item_count
  from public.order_items where order_id=p_order_id;

  if v_gross<=0 or v_net<0 or v_discount<0 or v_discount>v_gross
     or v_delivery<0 or v_total<>v_net+v_delivery
     or v_item_count not between 1 and 50 then
    raise exception 'V1 checkout quote does not reconcile; refusing financial snapshot v2.';
  end if;
  v_rounding_adjustment:=v_net-(v_gross-v_discount);
  if abs(v_rounding_adjustment)>v_item_count then
    raise exception 'V1 rounding adjustment exceeds the safe per-line rounding bound.';
  end if;
  if v_discount>0 and v_offer_id is null then
    raise exception 'Discount funding cannot be identified; checkout must fail closed.';
  end if;
  if v_offer_id is not null then
    select scope,target into strict v_offer_scope,v_offer_target
      from public.offers where id=v_offer_id;
    if v_offer_scope is null or v_offer_scope not in ('all','collection')
       or (v_offer_scope='collection' and coalesce(length(trim(v_offer_target)),0)=0) then
      raise exception 'Promotion scope or target is unsupported; checkout must fail closed.';
    end if;
  end if;

  select jsonb_agg(jsonb_build_object(
    'order_item_id',i.id,
    'store_id',i.store_id,
    'gross_minor',round(i.line_total*100)::bigint,
    'commission_rate',f.commission_rate,
    'seller_funding_bps',coalesce(c.seller_funding_bps,0),
    'platform_funding_bps',10000-coalesce(c.seller_funding_bps,0),
    'offer_eligible',case
      when v_offer_id is null then false
      when v_offer_scope='all' then true
      when v_offer_scope='collection' then coalesce(pr.col=v_offer_target,false)
      else false
    end
  ) order by i.id)
  into v_input
  from public.order_items i
  join public.order_item_fees f on f.order_item_id=i.id
  left join public.products pr on pr.id=i.product_id
  left join private.offer_store_funding_consent c
    on c.offer_id=v_offer_id and c.store_id=i.store_id and c.revoked_at is null
  where i.order_id=p_order_id;

  if v_input is null or jsonb_array_length(v_input) not between 1 and 50 then
    raise exception 'Persisted checkout items or commission records are incomplete.';
  end if;

  v_alloc:=private.allocate_order_financial_items_v2_scoped(v_input,v_discount);
  v_items:=v_alloc->'items';
  v_platform_discount:=(v_alloc->>'platform_funded_discount_minor')::bigint;

  if v_platform_discount>0 then
    if v_offer_id is null then raise exception 'Platform subsidy requires an identifiable campaign.'; end if;
    v_reservation:=private.reserve_offer_campaign_budget(
      p_order_id,v_offer_id,v_currency,v_platform_discount
    );
    v_reservations:=array_append(v_reservations,v_reservation);
  end if;

  select jsonb_agg(
    e || jsonb_build_object(
      'offer_id',v_offer_id,
      'funding_source',case
        when (e->>'discount_minor')::bigint=0 then 'none'
        when (e->>'seller_discount_minor')::bigint=0 then 'platform'
        when (e->>'platform_discount_minor')::bigint=0 then 'seller'
        else 'split'
      end,
      'seller_consent_at',c.consented_at
    ) order by e->>'order_item_id'
  ) into v_items
  from jsonb_array_elements(v_items) e
  left join private.offer_store_funding_consent c
    on c.offer_id=v_offer_id and c.store_id=e->>'store_id' and c.revoked_at is null;

  select jsonb_agg(jsonb_build_object(
    'store_id',x.store_id,
    'gross_minor',x.gross_minor,
    'seller_funded_discount_minor',x.seller_discount_minor,
    'platform_funded_discount_minor',x.platform_discount_minor,
    'commission_minor',x.commission_minor,
    'seller_payable_minor',x.seller_payable_minor
  ) order by x.store_id)
  into v_store_allocations
  from (
    select store_id,
      sum(gross_minor)::bigint gross_minor,
      sum(seller_discount_minor)::bigint seller_discount_minor,
      sum(platform_discount_minor)::bigint platform_discount_minor,
      sum(commission_minor)::bigint commission_minor,
      sum(seller_payable_minor)::bigint seller_payable_minor
    from jsonb_to_recordset(v_items) as a(
      store_id text,gross_minor bigint,seller_discount_minor bigint,
      platform_discount_minor bigint,commission_minor bigint,seller_payable_minor bigint
    )
    group by store_id
  ) x;

  v_payload:=jsonb_build_object(
    'schema_version',2,
    'order_id',p_order_id,
    'currency',v_currency,
    'currency_exponent',v_exponent,
    'offer_id',v_offer_id,
    'pricing',v_v1->'pricing',
    'policy',jsonb_build_object(
      'commission_policy_version',v_policy,
      'discount_funding_policy_version','seller-consent-platform-budget-v1',
      'rounding_policy',v_alloc->>'rounding_policy',
      'funding_split_rounding_policy',v_alloc->>'funding_split_rounding_policy'
    ),
    'amounts',jsonb_build_object(
      'gross_merchandise_minor',v_gross,
      'net_merchandise_minor',v_net,
      'discount_minor',v_discount,
      'rounding_adjustment_minor',v_rounding_adjustment,
      'seller_funded_discount_minor',(v_alloc->>'seller_funded_discount_minor')::bigint,
      'platform_funded_discount_minor',v_platform_discount,
      'commission_minor',(v_alloc->>'commission_minor')::bigint,
      'seller_payable_minor',(v_alloc->>'seller_payable_minor')::bigint,
      'delivery_fee_minor',v_delivery,
      'total_minor',v_total
    ),
    'items',v_items,
    'store_allocations',v_store_allocations,
    'budget_reservation_ids',to_jsonb(v_reservations)
  );
  perform public.persist_order_financial_snapshot_v2(p_order_id,v_payload,v_reservations);
  return v_payload;
end
$$;

revoke all on function private.build_order_financial_snapshot_v2(text)
  from public,anon,authenticated,service_role;

-- Replace the persistence boundary so item-level promotional discount remains
-- distinct from the signed order-level rounding adjustment.
create or replace function public.persist_order_financial_snapshot_v2(
  p_order_id text,p_payload jsonb,p_budget_reservation_ids uuid[] default '{}'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_currency text;
  v_exponent smallint;
  v_items jsonb;
  v_item_count integer;
  v_gross numeric;
  v_item_net numeric;
  v_reported_net numeric;
  v_discount numeric;
  v_seller_discount numeric;
  v_platform_discount numeric;
  v_commission numeric;
  v_payable numeric;
  v_delivery numeric;
  v_total numeric;
  v_rounding numeric;
  v_reserved numeric;
  v_hash text;
begin
  if coalesce(auth.role(),'')<>'service_role' then
    raise exception 'Service role required.';
  end if;
  if p_order_id is null or length(trim(p_order_id)) not between 1 and 128
     or p_payload is null or jsonb_typeof(p_payload)<>'object'
     or p_budget_reservation_ids is null then
    raise exception 'Invalid financial snapshot input.';
  end if;
  if p_payload->>'schema_version' is distinct from '2'
     or p_payload->>'order_id' is distinct from p_order_id
     or jsonb_typeof(p_payload->'amounts')<>'object'
     or jsonb_typeof(p_payload->'items')<>'array'
     or jsonb_typeof(p_payload->'pricing')<>'object'
     or jsonb_typeof(p_payload->'policy')<>'object'
     or jsonb_typeof(p_payload->'store_allocations')<>'array' then
    raise exception 'Snapshot v2 structure is incomplete.';
  end if;
  v_items:=p_payload->'items';
  v_item_count:=jsonb_array_length(v_items);
  if v_item_count not between 1 and 50 then raise exception 'Snapshot v2 item count is invalid.'; end if;
  v_currency:=upper(p_payload->>'currency');
  v_exponent:=(p_payload->>'currency_exponent')::smallint;
  if v_currency !~ '^[A-Z]{3}$' or v_exponent not between 0 and 6
     or coalesce(length(trim(p_payload->'pricing'->>'pricing_policy_version')),0) not between 1 and 80
     or coalesce(length(trim(p_payload->'policy'->>'commission_policy_version')),0) not between 1 and 80
     or coalesce(length(trim(p_payload->'policy'->>'discount_funding_policy_version')),0) not between 1 and 80 then
    raise exception 'Snapshot currency, exponent or policy provenance is invalid.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(v_items) e
    where jsonb_typeof(e)<>'object'
      or jsonb_typeof(e->'order_item_id')<>'string'
      or jsonb_typeof(e->'store_id')<>'string'
      or jsonb_typeof(e->'gross_minor')<>'number'
      or jsonb_typeof(e->'discount_minor')<>'number'
      or jsonb_typeof(e->'seller_discount_minor')<>'number'
      or jsonb_typeof(e->'platform_discount_minor')<>'number'
      or jsonb_typeof(e->'seller_consideration_minor')<>'number'
      or jsonb_typeof(e->'commission_minor')<>'number'
      or jsonb_typeof(e->'seller_payable_minor')<>'number'
      or jsonb_typeof(e->'commission_rate')<>'number'
      or jsonb_typeof(e->'seller_funding_bps')<>'number'
      or jsonb_typeof(e->'platform_funding_bps')<>'number'
  ) then raise exception 'Snapshot v2 item structure is invalid.'; end if;
  if exists (
    select 1 from jsonb_to_recordset(v_items) as x(
      order_item_id text,store_id text,gross_minor numeric,discount_minor numeric,
      seller_discount_minor numeric,platform_discount_minor numeric,
      seller_consideration_minor numeric,commission_minor numeric,
      seller_payable_minor numeric,commission_rate numeric,
      seller_funding_bps integer,platform_funding_bps integer
    )
    where coalesce(length(trim(order_item_id)),0) not between 1 and 128
      or coalesce(length(trim(store_id)),0) not between 1 and 128
      or gross_minor is null or gross_minor<=0 or gross_minor<>trunc(gross_minor)
      or discount_minor is null or discount_minor<0 or discount_minor<>trunc(discount_minor)
      or seller_discount_minor is null or seller_discount_minor<0 or seller_discount_minor<>trunc(seller_discount_minor)
      or platform_discount_minor is null or platform_discount_minor<0 or platform_discount_minor<>trunc(platform_discount_minor)
      or seller_consideration_minor is null or seller_consideration_minor<0 or seller_consideration_minor<>trunc(seller_consideration_minor)
      or commission_minor is null or commission_minor<0 or commission_minor<>trunc(commission_minor)
      or seller_payable_minor is null or seller_payable_minor<0 or seller_payable_minor<>trunc(seller_payable_minor)
      or commission_rate is null or commission_rate not between 0 and 100
      or seller_funding_bps is null or seller_funding_bps not between 0 and 10000
      or platform_funding_bps is null or platform_funding_bps not between 0 and 10000
      or seller_funding_bps+platform_funding_bps<>10000
      or discount_minor<>seller_discount_minor+platform_discount_minor
      or seller_consideration_minor<>gross_minor-seller_discount_minor
      or commission_minor<>round(seller_consideration_minor*commission_rate/100)
      or seller_payable_minor<>seller_consideration_minor-commission_minor
  ) then raise exception 'Snapshot v2 item arithmetic is invalid.'; end if;
  if exists (
    select order_item_id from jsonb_to_recordset(v_items) as x(order_item_id text)
    group by order_item_id having count(*)>1
  ) then raise exception 'Snapshot v2 item IDs must be unique.'; end if;

  select coalesce(sum(gross_minor),0),
         coalesce(sum(gross_minor-discount_minor),0),
         coalesce(sum(discount_minor),0),
         coalesce(sum(seller_discount_minor),0),
         coalesce(sum(platform_discount_minor),0),
         coalesce(sum(commission_minor),0),
         coalesce(sum(seller_payable_minor),0)
    into v_gross,v_item_net,v_discount,v_seller_discount,v_platform_discount,v_commission,v_payable
    from jsonb_to_recordset(v_items) as x(
      gross_minor numeric,discount_minor numeric,seller_discount_minor numeric,
      platform_discount_minor numeric,commission_minor numeric,seller_payable_minor numeric
    );
  v_delivery:=(p_payload->'amounts'->>'delivery_fee_minor')::numeric;
  v_total:=(p_payload->'amounts'->>'total_minor')::numeric;
  v_reported_net:=(p_payload->'amounts'->>'net_merchandise_minor')::numeric;
  v_rounding:=coalesce((p_payload->'amounts'->>'rounding_adjustment_minor')::numeric,0);
  if v_delivery is null or v_delivery<0 or v_delivery<>trunc(v_delivery)
     or v_total is null or v_total<0 or v_total<>trunc(v_total)
     or v_reported_net is null or v_reported_net<0 or v_reported_net<>trunc(v_reported_net)
     or v_rounding<>trunc(v_rounding)
     or v_gross>9223372036854775807 or v_total>9223372036854775807
     or v_discount<>v_gross-v_item_net
     or v_reported_net<>v_item_net+v_rounding
     or v_payable+v_commission<>v_item_net+v_platform_discount
     or v_reported_net+v_delivery<>v_total
     or (p_payload->'amounts'->>'gross_merchandise_minor')::numeric<>v_gross
     or (p_payload->'amounts'->>'discount_minor')::numeric<>v_discount
     or (p_payload->'amounts'->>'rounding_adjustment_minor')::numeric<>v_rounding
     or (p_payload->'amounts'->>'seller_funded_discount_minor')::numeric<>v_seller_discount
     or (p_payload->'amounts'->>'platform_funded_discount_minor')::numeric<>v_platform_discount
     or (p_payload->'amounts'->>'commission_minor')::numeric<>v_commission
     or (p_payload->'amounts'->>'seller_payable_minor')::numeric<>v_payable then
    raise exception 'Snapshot v2 totals do not reconcile.';
  end if;

  select * into strict v_order from public.orders where id=p_order_id for update;
  if v_order.checkout_snapshot is null or v_order.checkout_snapshot_version<>1
     or upper(v_order.currency)<>v_currency
     or v_order.payment_status not in ('awaiting_payment','awaiting_transfer')
     or v_total<>round(v_order.total*100)::numeric
     or v_delivery<>round(v_order.delivery_fee*100)::numeric
     or v_discount<>round(coalesce(v_order.discount,0)*100)::numeric then
    raise exception 'Order is not eligible or snapshot amounts differ from immutable checkout quote.';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(v_items) as x(
      order_item_id text,store_id text,gross_minor bigint,commission_rate numeric
    )
    left join public.order_items oi on oi.id=x.order_item_id and oi.order_id=p_order_id
    left join public.order_item_fees f on f.order_item_id=oi.id
    where oi.id is null or oi.store_id is distinct from x.store_id
      or round(oi.line_total*100)::bigint is distinct from x.gross_minor
      or f.commission_rate is distinct from x.commission_rate
  ) then raise exception 'Snapshot v2 items do not match persisted checkout lines or commission policy.'; end if;
  if cardinality(p_budget_reservation_ids)>20
     or cardinality(p_budget_reservation_ids)<>cardinality(array(select distinct x from unnest(p_budget_reservation_ids) x)) then
    raise exception 'Campaign reservation identifiers must be unique and bounded.';
  end if;
  select coalesce(sum(r.amount_minor),0) into v_reserved
  from private.offer_budget_reservations r
  where r.id=any(p_budget_reservation_ids)
    and r.order_id=p_order_id and r.currency=v_currency and r.status='reserved';
  if v_reserved<>v_platform_discount then
    raise exception 'Campaign reservation amount must exactly match platform-funded discount.';
  end if;
  if v_platform_discount=0 and cardinality(p_budget_reservation_ids)<>0 then
    raise exception 'Unexpected campaign reservations for zero platform subsidy.';
  end if;
  v_hash:=encode(extensions.digest(convert_to(p_payload::text,'UTF8'),'sha256'),'hex');
  insert into private.order_financial_snapshots_v2(
    order_id,currency,currency_exponent,payload,payload_hash,budget_reservation_ids
  ) values(p_order_id,v_currency,v_exponent,p_payload,v_hash,p_budget_reservation_ids);
  return jsonb_build_object('order_id',p_order_id,'schema_version',2,'payload_hash',v_hash,'snapshot',p_payload);
end
$$;

revoke all on function public.persist_order_financial_snapshot_v2(text,jsonb,uuid[])
  from public,anon,authenticated;
grant execute on function public.persist_order_financial_snapshot_v2(text,jsonb,uuid[])
  to service_role;

-- Keep the immutable-v1 identity guard aligned with separate signed rounding.
create or replace function private.guard_snapshot_v2_store_totals()
returns trigger language plpgsql security definer set search_path=''
as $rounding_guard$
declare
  v_amounts jsonb:=new.payload->'amounts';
  v_order public.orders%rowtype;
  v_gross numeric;
  v_net numeric;
  v_discount numeric;
  v_rounding numeric;
  v_delivery numeric;
  v_total numeric;
begin
  perform private.validate_snapshot_v2_store_totals(new.payload->'items',new.payload->'store_allocations');
  select * into strict v_order from public.orders where id=new.order_id;
  v_gross:=(v_amounts->>'gross_merchandise_minor')::numeric;
  v_net:=(v_amounts->>'net_merchandise_minor')::numeric;
  v_discount:=(v_amounts->>'discount_minor')::numeric;
  v_rounding:=(v_amounts->>'rounding_adjustment_minor')::numeric;
  v_delivery:=(v_amounts->>'delivery_fee_minor')::numeric;
  v_total:=(v_amounts->>'total_minor')::numeric;
  if new.payload->>'order_id' is distinct from new.order_id
     or new.payload->>'offer_id' is distinct from v_order.financial_offer_id
     or upper(new.currency) is distinct from upper(v_order.currency)
     or new.currency_exponent is distinct from (v_order.checkout_snapshot->>'currency_exponent')::smallint
     or v_order.checkout_snapshot_version<>1
     or v_gross is null or v_net is null or v_discount is null
     or v_rounding is null or v_delivery is null or v_total is null
     or v_gross-v_net+v_rounding<>v_discount
     or v_rounding<>v_net-(v_gross-v_discount)
     or v_net+v_delivery<>v_total
     or v_total<>round(v_order.total*100)::numeric
     or v_delivery<>round(v_order.delivery_fee*100)::numeric
     or v_discount<>round(coalesce(v_order.discount,0)*100)::numeric
     or v_gross<>(v_order.checkout_snapshot->'amounts'->>'gross_merchandise_minor')::numeric
     or v_net<>(v_order.checkout_snapshot->'amounts'->>'net_merchandise_minor')::numeric then
    raise exception 'Snapshot v2 does not agree with immutable checkout quote identity or totals.';
  end if;
  if new.payload->'budget_reservation_ids' is distinct from to_jsonb(new.budget_reservation_ids) then
    raise exception 'Snapshot campaign reservation references do not match persisted reservation IDs.';
  end if;
  return new;
end
$rounding_guard$;

-- Add explicit platform rounding accounts for every supported checkout currency.
insert into private.finance_accounts(account_code,account_name,account_type,currency)
select 'revenue.checkout_rounding','Checkout rounding adjustment income','revenue',c.currency
from (values('NGN'),('GHS'),('KES'),('ZAR'),('GBP'),('USD')) c(currency)
on conflict(account_code,currency) do nothing;
insert into private.finance_accounts(account_code,account_name,account_type,currency)
select 'expense.checkout_rounding','Checkout rounding adjustment expense','expense',c.currency
from (values('NGN'),('GHS'),('KES'),('ZAR'),('GBP'),('USD')) c(currency)
on conflict(account_code,currency) do nothing;

create or replace function private.post_verified_order_payment_journal(p_order_id text,p_attempt_id uuid)
returns uuid language plpgsql security definer set search_path=''
as $$
declare
  o public.orders%rowtype;
  a private.payment_attempts%rowtype;
  s private.order_financial_snapshots_v2%rowtype;
  amounts jsonb;
  allocations jsonb;
  currency text;
  exponent smallint;
  total_minor bigint;
  gross_minor bigint;
  net_minor bigint;
  discount_minor bigint;
  rounding_adjustment bigint;
  seller_discount bigint;
  delivery_minor bigint;
  payload_hash text;
  platform_discount bigint;
  seller_payable bigint;
  commission bigint;
  stores_payable bigint;
  stores_commission bigint;
  lines jsonb:='[]'::jsonb;
  journal_id uuid;
  allocation jsonb;
  payable bigint;
  comm bigint;
begin
  if coalesce(auth.role(),'')<>'service_role' then raise exception 'Service role required.'; end if;
  if p_order_id is null or p_attempt_id is null then raise exception 'Order and attempt identifiers required.'; end if;
  select * into strict o from public.orders where id=p_order_id for update;
  select * into strict a from private.payment_attempts where id=p_attempt_id for update;
  select * into strict s from private.order_financial_snapshots_v2 where order_id=p_order_id;
  if a.order_id<>o.id or a.status<>'succeeded' or o.payment_status<>'paid'
     or a.provider<>'paystack' or o.ref is distinct from a.provider_reference then
    raise exception 'Order/payment attempt is not a verified paid settlement.';
  end if;
  if s.payload->>'schema_version'<>'2' or s.payload->>'order_id'<>o.id
     or s.currency<>a.currency or s.currency_exponent<>a.currency_exponent
     or upper(o.currency)<>a.currency then
    raise exception 'Financial snapshot identity/currency mismatch.';
  end if;
  amounts:=s.payload->'amounts'; allocations:=s.payload->'store_allocations';
  if jsonb_typeof(amounts)<>'object' or jsonb_typeof(allocations)<>'array' then
    raise exception 'Snapshot v2 amounts or store allocations are missing.';
  end if;
  currency:=upper(s.currency); exponent:=s.currency_exponent;
  payload_hash:=encode(extensions.digest(convert_to(s.payload::text,'UTF8'),'sha256'),'hex');
  total_minor:=(amounts->>'total_minor')::bigint;
  gross_minor:=(amounts->>'gross_merchandise_minor')::bigint;
  net_minor:=(amounts->>'net_merchandise_minor')::bigint;
  discount_minor:=(amounts->>'discount_minor')::bigint;
  rounding_adjustment:=coalesce((amounts->>'rounding_adjustment_minor')::bigint,0);
  seller_discount:=(amounts->>'seller_funded_discount_minor')::bigint;
  delivery_minor:=(amounts->>'delivery_fee_minor')::bigint;
  platform_discount:=(amounts->>'platform_funded_discount_minor')::bigint;
  seller_payable:=(amounts->>'seller_payable_minor')::bigint;
  commission:=(amounts->>'commission_minor')::bigint;
  if payload_hash<>s.payload_hash
     or a.checkout_snapshot_hash<>o.checkout_snapshot_hash
     or a.checkout_snapshot_version<>o.checkout_snapshot_version
     or total_minor<>a.amount_minor or total_minor<>round(o.total*100)::bigint
     or delivery_minor<>round(coalesce(o.delivery_fee,0)*100)::bigint
     or gross_minor<=0 or net_minor<0 or discount_minor<0 or seller_discount<0
     or total_minor<=0 or delivery_minor<0 or platform_discount<0
     or seller_payable<0 or commission<0
     or gross_minor-net_minor+rounding_adjustment<>discount_minor
     or seller_discount+platform_discount<>discount_minor
     or net_minor+delivery_minor<>total_minor
     or seller_payable+commission<>net_minor+platform_discount-rounding_adjustment
     or total_minor+platform_discount<>seller_payable+commission+delivery_minor+rounding_adjustment then
    raise exception 'Snapshot v2 financial totals do not reconcile with the paid attempt.';
  end if;
  select coalesce(sum((x->>'seller_payable_minor')::bigint),0),
         coalesce(sum((x->>'commission_minor')::bigint),0)
    into stores_payable,stores_commission
    from jsonb_array_elements(allocations) x;
  if stores_payable<>seller_payable or stores_commission<>commission then
    raise exception 'Store allocations do not reconcile with snapshot totals.';
  end if;

  lines:=jsonb_build_array(jsonb_build_object(
    'account_code','asset.paystack_clearing','direction','debit',
    'amount_minor',total_minor,'order_id',o.id,'description','Verified Paystack customer payment'));
  if platform_discount>0 then
    lines:=lines||jsonb_build_array(jsonb_build_object(
      'account_code','expense.platform_promotions','direction','debit',
      'amount_minor',platform_discount,'order_id',o.id,'description','Platform-funded promotion'));
  end if;
  if rounding_adjustment>0 then
    lines:=lines||jsonb_build_array(jsonb_build_object(
      'account_code','revenue.checkout_rounding','direction','credit',
      'amount_minor',rounding_adjustment,'order_id',o.id,'description','Checkout rounding adjustment'));
  elsif rounding_adjustment<0 then
    lines:=lines||jsonb_build_array(jsonb_build_object(
      'account_code','expense.checkout_rounding','direction','debit',
      'amount_minor',-rounding_adjustment,'order_id',o.id,'description','Checkout rounding adjustment'));
  end if;
  for allocation in select value from jsonb_array_elements(allocations) loop
    payable:=(allocation->>'seller_payable_minor')::bigint;
    comm:=(allocation->>'commission_minor')::bigint;
    if payable>0 then
      lines:=lines||jsonb_build_array(jsonb_build_object(
        'account_code','liability.seller_payable','direction','credit',
        'amount_minor',payable,'store_id',allocation->>'store_id','order_id',o.id,
        'description','Seller payable from verified order'));
    end if;
  end loop;
  if commission>0 then
    lines:=lines||jsonb_build_array(jsonb_build_object(
      'account_code','revenue.platform_commission','direction','credit',
      'amount_minor',commission,'order_id',o.id,'description','Platform commission from verified order'));
  end if;
  if delivery_minor>0 then
    lines:=lines||jsonb_build_array(jsonb_build_object(
      'account_code','liability.delivery_fee_held','direction','credit',
      'amount_minor',delivery_minor,'order_id',o.id,'description','Delivery funds held pending fulfilment allocation'));
  end if;
  journal_id:=public.post_finance_journal(
    'payment_settlement',o.id,a.provider_reference,currency,
    'Verified card settlement for order '||o.id,lines,
    jsonb_build_object('order_id',o.id,'payment_attempt_id',a.id,
      'provider_reference',a.provider_reference,'snapshot_payload_hash',s.payload_hash,
      'currency_exponent',exponent,'rounding_adjustment_minor',rounding_adjustment,
      'journal_policy_version','verified-card-settlement-v2'));
  return journal_id;
end
$$;
revoke all on function private.post_verified_order_payment_journal(text,uuid)
  from public,anon,authenticated,service_role;

commit;
