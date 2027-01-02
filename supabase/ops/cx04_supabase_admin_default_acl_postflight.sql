-- CX-04 staging postflight: read-only verification after the separately authorized
-- supabase_admin operation. Run read-only in Everneed-staging (ref vjiadqygpyebpisxslbx).
-- Expected pg_control_system().system_identifier: 7706911810389542245.
-- If a managed upgrade/restore changes it, stop for owner re-verification. This script changes nothing.
DO $cx04_postflight$
DECLARE
  client_entries integer;
  global_client_entries integer;
  service_privileges text;
  actual_system_identifier text;
BEGIN
  -- Independent read-only verification is still pinned to the exact staging cluster.
  -- Fail closed if pg_control_system() is unavailable, denied, or returns another cluster.
  BEGIN
    SELECT system_identifier::text
      INTO STRICT actual_system_identifier
    FROM pg_control_system();
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION
      'CX-04 postflight target identity check failed closed; expected staging ref vjiadqygpyebpisxslbx and system identifier 7706911810389542245; pg_control_system() error: %',
      SQLERRM;
  END;

  IF actual_system_identifier IS DISTINCT FROM '7706911810389542245' THEN
    RAISE EXCEPTION
      'CX-04 postflight refusing non-staging target: expected system identifier 7706911810389542245, got %',
      coalesce(actual_system_identifier, '<null>');
  END IF;

  RAISE NOTICE
    'CX-04 independently verified target: Everneed-staging (project ref vjiadqygpyebpisxslbx; system identifier %)',
    actual_system_identifier;
  SELECT count(*) INTO client_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='supabase_admin'::regrole
    AND n.nspname='public'
    AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);

  IF client_entries <> 0 THEN
    RAISE EXCEPTION 'FAIL: % supabase_admin client default ACL entries remain', client_entries;
  END IF;

  SELECT count(*) INTO global_client_entries
  FROM pg_default_acl d
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='supabase_admin'::regrole
    AND d.defaclnamespace=0
    AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);

  IF global_client_entries <> 0 THEN
    RAISE EXCEPTION 'FAIL: % global supabase_admin client table defaults remain', global_client_entries;
  END IF;

  SELECT string_agg(acl.privilege_type, ',' ORDER BY acl.privilege_type)
    INTO service_privileges
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='supabase_admin'::regrole
    AND n.nspname='public'
    AND d.defaclobjtype='r'
    AND acl.grantee='service_role'::regrole::oid;

  IF service_privileges IS DISTINCT FROM
     'DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE' THEN
    RAISE EXCEPTION 'FAIL: service_role defaults changed or unexpected: %',
      coalesce(service_privileges, '<none>');
  END IF;

  RAISE NOTICE 'PASS: no anon/authenticated supabase_admin public-table defaults; service_role defaults preserved';
END
$cx04_postflight$;

-- Human-readable catalog evidence, including exact grantee/privilege rows:
SELECT d.defaclrole::regrole AS owner,
       n.nspname AS schema_name,
       acl.grantee::regrole AS grantee,
       acl.privilege_type,
       acl.is_grantable
FROM pg_default_acl d
JOIN pg_namespace n ON n.oid=d.defaclnamespace
CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
WHERE d.defaclrole='supabase_admin'::regrole
  AND n.nspname='public'
  AND d.defaclobjtype='r'
ORDER BY grantee, privilege_type;
