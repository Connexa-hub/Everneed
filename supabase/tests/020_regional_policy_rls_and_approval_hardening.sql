-- 020: policy read isolation and store approval/activation regression checks.
-- Read-only assertions against the current split public/signed-in policy contract.
do $$
declare v_def text;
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
  if v_def !~ $regex$activation_status[[:space:]]*=[[:space:]]*'verification_required'$regex$ then
    raise exception 'FAIL: admin approval must reset activation to verification_required';
  end if;
  if position('Continue in your seller workspace to complete any plan-specific steps.' in v_def)=0 then
    raise exception 'FAIL: approval notification must explain the seller next step';
  end if;
end $$;
