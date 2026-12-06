-- 020: policy read isolation and store approval/activation regression checks.
-- Read-only assertions against the current split public/signed-in policy contract.
-- Approval contract asserted here (current public.approve_store, migration 20261117054738):
--   * state: the store is set to activation_status = 'verification_required' (seller verification is required before activation);
--   * reminder: the store_approved notification payload repeats activation_status = 'verification_required';
--   * text: the notification keeps the generic plan-step sentence (the older exact verification sentence is obsolete and not asserted).
-- Two mutation checks prove the state and reminder assertions can fail: each removes the verification-required value from a copy of the
-- function definition and requires the same pattern to stop matching. Nothing is written.
do $$
declare
  v_def text;
  v_mut text;
  c_state constant text := $re$update[[:space:]]+public\.stores[^;]*activation_status[[:space:]]*=[[:space:]]*'verification_required'$re$;
  c_reminder constant text := $re$private\.notify\([^;]*'store_approved'[^;]*'activation_status'[[:space:]]*,[[:space:]]*'verification_required'$re$;
begin
  if (select count(*) from pg_policies where schemaname='public' and tablename='policy_documents'
      and policyname in ('policy documents public read','policy documents signed-in read'))<>2 then
    raise exception 'FAIL: split public and signed-in policy catalogue read policies missing';
  end if;
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='seller_verification_rules'
      and policyname='seller verification rules read') then
    raise exception 'FAIL: verification rules read policy missing';
  end if;
  if has_column_privilege('authenticated','public.stores','activation_status','UPDATE') then
    raise exception 'FAIL: authenticated seller can directly set activation state';
  end if;
  select pg_get_functiondef('public.approve_store(text,text)'::regprocedure) into v_def;
  if v_def !~ c_state then
    raise exception 'FAIL: admin approval must reset activation to verification_required';
  end if;
  if v_def !~ c_reminder then
    raise exception 'FAIL: approval notification must carry activation_status verification_required, so the seller is reminded verification is required before activation';
  end if;
  if position('Continue in your seller workspace to complete any plan-specific steps.' in v_def)=0 then
    raise exception 'FAIL: approval notification must explain the seller next step';
  end if;

  -- Mutation check 1: take the verification-required reminder out of the notification payload.
  v_mut := regexp_replace(v_def, $re$'activation_status'[[:space:]]*,[[:space:]]*'verification_required'$re$, $q$'activation_status', 'active'$q$, 'g');
  if v_mut = v_def then
    raise exception 'FAIL: mutation check 1 did not change approve_store, so the reminder assertion is not proven';
  end if;
  if v_mut ~ c_reminder then
    raise exception 'FAIL: removing the verification-required reminder does not make the reminder assertion fail';
  end if;

  -- Mutation check 2: take the verification-required state reset out of the store update.
  v_mut := regexp_replace(v_def, $re$activation_status[[:space:]]*=[[:space:]]*'verification_required'$re$, $q$activation_status = 'active'$q$, 'g');
  if v_mut = v_def then
    raise exception 'FAIL: mutation check 2 did not change approve_store, so the state assertion is not proven';
  end if;
  if v_mut ~ c_state then
    raise exception 'FAIL: removing the verification-required state reset does not make the state assertion fail';
  end if;
end $$;
