-- Recovered migration ledger identity regression.
-- Staging ledger MD5 fingerprints are recorded in DB_CONTRACT.md. The Supabase CLI
-- normalizes statement arrays during local replay, so local replay validates exact
-- version/name identity and non-empty recorded statements; immutable source bytes
-- are independently checked by migration_recovery_source_fingerprint.sh.
do $$
declare
  expected record;
  actual_name text;
  statement_count integer;
begin
  if to_regclass('supabase_migrations.schema_migrations') is null then
    raise exception 'FAIL: Supabase migration history table is missing';
  end if;

  for expected in
    select * from (values
      ('20261119141116','20261119042700_variant_checkout_inventory'),
      ('20261119141117','20261119042710_official_store_live_entitlement_bypass'),
      ('20261119141119','20261119122500_seller_product_quota_guard_security_definer'),
      ('20261119141121','20261119124500_products_guard_preserve_caller_role'),
      ('20261119141123','20261119125500_restore_seller_plan_catalog_read_grants'),
      ('20261119141124','20261119130500_revoke_anonymous_category_schema_rpc'),
      ('20261119145018','finance_journal_input_hardening'),
      ('20261119152038','fin02a_allocation_math'),
      ('20261119195940','fin02a_offer_funding_controls'),
      ('20261120200044','fin02a_funding_audit_events'),
      ('20261120200326','fin02a_snapshot_v2_storage'),
      ('20261120200436','fin02a_store_totals_validation'),
      ('20261120200530','fin02a_rpc_acl_tightening'),
      ('20261120200620','fin02a_consent_audit_actor'),
      ('20261120203848','fin02a_snapshot_builder_checkout_integration'),
      ('20261120204156','fin02a_campaign_reservation_lifecycle'),
      ('20261120204331','fin02a_snapshot_quote_identity_guard'),
      ('20261120204701','fin02a_card_checkout_wrapper_scope'),
      ('20261122081311','fin02a_unpaid_checkout_expiry_worker'),
      ('20261122140408','fin03_verified_payment_journal_posting'),
      ('20261127110139','cx04_public_table_privilege_trim'),
      ('20261127123323','cx01_hub_issue_dispatch_guard_fix'),
      ('20261128053053','payment_manual_confirm_and_cancel_guards'),
      ('20261128060205','admin_order_directory_rpc'),
      ('20261128060320','admin_order_directory_total_count_fix'),
      ('20261128060724','admin_order_directory_indexes')
    ) as provenance(version,name)
  loop
    select m.name, cardinality(m.statements)
      into actual_name, statement_count
      from supabase_migrations.schema_migrations m
      where m.version=expected.version;

    if not found then
      raise exception 'FAIL: restored migration version % is missing from local replay history',expected.version;
    end if;
    if actual_name is distinct from expected.name then
      raise exception 'FAIL: migration % name mismatch; expected %, found %',expected.version,expected.name,actual_name;
    end if;
    if coalesce(statement_count,0)=0 then
      raise exception 'FAIL: migration % has no recorded SQL statements after local replay',expected.version;
    end if;
  end loop;
end $$;

select 'PASS: all 26 restored migration version/name identities and replayed statements are present' as result;
