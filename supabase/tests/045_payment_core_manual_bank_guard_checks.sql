-- PAY-01B regression: shared core must reject manual settlement for non-bank
-- orders while retaining the verified-provider reference settlement call path.
-- Structural regression assertions; full order-fixture behavior remains a staging
-- smoke requirement before migration application.
begin;
do $$
declare
  core_def text;
  provider_def text;
begin
  core_def := pg_get_functiondef('private.confirm_payment_core(text,text,uuid)'::regprocedure);
  provider_def := pg_get_functiondef('public.settle_verified_payment_attempt(text,text,bigint,text)'::regprocedure);

  if core_def not ilike '%nullif(trim(p_reference), '''') is null%' then
    raise exception 'FAIL: core must treat null/blank provider reference as manual settlement';
  end if;
  if core_def not ilike '%o.pm is distinct from ''bank''%' then
    raise exception 'FAIL: manual settlement must be bank-transfer-only';
  end if;
  if core_def not ilike '%o.status is distinct from ''payment_reported''%'
     or core_def not ilike '%o.payment_status is distinct from ''payment_reported''%' then
    raise exception 'FAIL: manual settlement requires buyer-reported order/payment state';
  end if;
  if core_def not ilike '%Manual confirmation is only allowed for bank transfer orders.%'
     or core_def not ilike '%Only a buyer-reported bank transfer can be confirmed.%' then
    raise exception 'FAIL: expected manual settlement guard messages are missing';
  end if;
  if provider_def not ilike '%private.confirm_payment_core(v_order.id, v_attempt.provider_reference, null)%' then
    raise exception 'FAIL: verified-provider settlement must pass its trusted attempt reference to core';
  end if;
  raise notice 'PASS: manual core settlement is bank/reported-only; verified provider path remains reference-based';
end
$$;
rollback;
