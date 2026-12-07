-- Recovered migration provenance regression.
-- After a clean local replay, compare the 26 restored migration ledger identities
-- and Supabase's stored-statement MD5 fingerprints with the read-only staging evidence
-- recorded in docs/WORKFLOW/DB_CONTRACT.md.
do $$
declare
  expected record;
  actual_name text;
  actual_fingerprint text;
  newline_fingerprint text;
  concat_fingerprint text;
  statement_count integer;
  first_statement_length integer;
  last_statement_length integer;
begin
  if to_regclass('supabase_migrations.schema_migrations') is null then
    raise exception 'FAIL: Supabase migration history table is missing';
  end if;

  for expected in
    select * from (values
      ('20261119141116','20261119042700_variant_checkout_inventory','7ef92900fffaac018bc7ea515448b5a4'),
      ('20261119141117','20261119042710_official_store_live_entitlement_bypass','3395e0e30ec7d114d7e7b81ec7b36534'),
      ('20261119141119','20261119122500_seller_product_quota_guard_security_definer','71b1349b4611b393f3eb3ce57f99f637'),
      ('20261119141121','20261119124500_products_guard_preserve_caller_role','a0d1ce63c5f02c00ae9bba6cf490259f'),
      ('20261119141123','20261119125500_restore_seller_plan_catalog_read_grants','9ff25b6fafc844af16a80aec3e732d96'),
      ('20261119141124','20261119130500_revoke_anonymous_category_schema_rpc','b3a75ddd23a1110b196740fc2709a3ea'),
      ('20261119145018','finance_journal_input_hardening','440403f33bd3bb8016342f2b3364903b'),
      ('20261119152038','fin02a_allocation_math','aa75f2722b07481ed7187550f8b26f44'),
      ('20261119195940','fin02a_offer_funding_controls','72f970c14ec183541c1cb793997b1f14'),
      ('20261120200044','fin02a_funding_audit_events','4a854a03027f64fa3cc55f58bf2db3ae'),
      ('20261120200326','fin02a_snapshot_v2_storage','5b78bb74f89d83dd0c5caa7f09044f8c'),
      ('20261120200436','fin02a_store_totals_validation','2863691ef0f4f45725fce6dea0e64c47'),
      ('20261120200530','fin02a_rpc_acl_tightening','b7a41e75449772ce023abb50229c3b7d'),
      ('20261120200620','fin02a_consent_audit_actor','87d75468e4d75977b03cef4fbe9c6e6c'),
      ('20261120203848','fin02a_snapshot_builder_checkout_integration','59c9808d1e4856ec268d0c4847f5f3a7'),
      ('20261120204156','fin02a_campaign_reservation_lifecycle','848e2b9e69cb21b4c74d539e003a6216'),
      ('20261120204331','fin02a_snapshot_quote_identity_guard','160dba96b902163e4f99910034397d88'),
      ('20261120204701','fin02a_card_checkout_wrapper_scope','cd5049ee7fbe37d9abddbd4ab55adb43'),
      ('20261122081311','fin02a_unpaid_checkout_expiry_worker','0e395f3419dcfc3e52b96fbfcabb43ba'),
      ('20261122140408','fin03_verified_payment_journal_posting','414a047aa95b0703b6fe98f32e48012c'),
      ('20261127110139','cx04_public_table_privilege_trim','1b5b025fa14e544b2617e14388d4f579'),
      ('20261127123323','cx01_hub_issue_dispatch_guard_fix','5443c657cf65354a7c13905ae99b83f2'),
      ('20261128053053','payment_manual_confirm_and_cancel_guards','78d1c85398d5168d77434abf87264818'),
      ('20261128060205','admin_order_directory_rpc','2b1da0c5fa16c8006dc5113d586587f7'),
      ('20261128060320','admin_order_directory_total_count_fix','08bbdae85ea2dd1e56d2c68cefc612e3'),
      ('20261128060724','admin_order_directory_indexes','7c223121278ccbb470d9bec7abe60444')
    ) as provenance(version,name,fingerprint)
  loop
    select m.name,
           md5(array_to_string(m.statements, E'\\n')),
           md5(array_to_string(m.statements, E'\n')),
           md5(array_to_string(m.statements, '')),
           cardinality(m.statements),
           length(m.statements[1]),
           length(m.statements[cardinality(m.statements)])
      into actual_name, actual_fingerprint, newline_fingerprint, concat_fingerprint,
           statement_count, first_statement_length, last_statement_length
      from supabase_migrations.schema_migrations m
      where m.version=expected.version;

    if not found then
      raise exception 'FAIL: restored migration version % is missing from local replay history',expected.version;
    end if;
    if actual_name is distinct from expected.name then
      raise exception 'FAIL: migration % name mismatch; expected %, found %',expected.version,expected.name,actual_name;
    end if;
    if actual_fingerprint is distinct from expected.fingerprint then
      raise notice 'Fingerprint diagnostics for %: expected %, literal-backslash-n %, newline %, no-separator %, statement_count %, first_len %, last_len %',
        expected.version, expected.fingerprint, actual_fingerprint, newline_fingerprint, concat_fingerprint,
        statement_count, first_statement_length, last_statement_length;
      raise exception 'FAIL: migration % statement fingerprint mismatch; expected %, found %',expected.version,expected.fingerprint,actual_fingerprint;
    end if;
  end loop;
end $$;

select 'PASS: all 26 restored migration identities and staging-ledger fingerprints match after clean local replay' as result;
