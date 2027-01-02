-- CI simulation of the CX-04 privileged default-ACL operation.
-- Exercise the same schema-scoped GRANT/REVOKE against the CI executor's own defaults
-- inside a transaction. No role is created, granted membership, or altered.
-- The real supabase_admin state is separately asserted by
-- supabase/ops/cx04_supabase_admin_default_acl_postflight.sql after authorized staging execution.
BEGIN;

DO $cx04_fixture_grant$
BEGIN
  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role',
    current_user
  );
END
$cx04_fixture_grant$;

DO $cx04_fixture_global_grant$
BEGIN
  -- Global defaults are deliberately outside the schema-scoped revoke below.
  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I GRANT ALL ON TABLES TO anon, authenticated',
    current_user
  );
END
$cx04_fixture_global_grant$;

DO $cx04_fixture_precondition$
DECLARE
  anon_entries integer;
  authenticated_entries integer;
BEGIN
  SELECT count(*) FILTER (WHERE acl.grantee='anon'::regrole::oid),
         count(*) FILTER (WHERE acl.grantee='authenticated'::regrole::oid)
    INTO anon_entries, authenticated_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole=current_user::regrole
    AND n.nspname='public' AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);

  IF anon_entries <> 8 OR authenticated_entries <> 8 THEN
    RAISE EXCEPTION 'fixture expected 8 grants each for anon/authenticated, got % and %',
      anon_entries, authenticated_entries;
  END IF;
END
$cx04_fixture_precondition$;

DO $cx04_fixture_revoke$
BEGIN
  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated',
    current_user
  );
END
$cx04_fixture_revoke$;

DO $cx04_fixture_assertions$
DECLARE
  client_entries integer;
  global_client_entries integer;
  service_privileges text;
BEGIN
  SELECT count(*) INTO client_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole=current_user::regrole
    AND n.nspname='public' AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);
  IF client_entries <> 0 THEN
    RAISE EXCEPTION 'FAIL: client default grants remain: %', client_entries;
  END IF;

  -- The global entries must still be detectable after the schema-only revoke.
  SELECT count(*) INTO global_client_entries
  FROM pg_default_acl d
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole=current_user::regrole
    AND d.defaclnamespace=0 AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);
  IF global_client_entries = 0 THEN
    RAISE EXCEPTION 'FAIL: global-default detection fixture was not visible';
  END IF;

  SELECT string_agg(acl.privilege_type, ',' ORDER BY acl.privilege_type)
    INTO service_privileges
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole=current_user::regrole
    AND n.nspname='public' AND d.defaclobjtype='r'
    AND acl.grantee='service_role'::regrole::oid;
  IF service_privileges IS DISTINCT FROM
     'DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE' THEN
    RAISE EXCEPTION 'FAIL: service_role defaults changed: %',
      coalesce(service_privileges, '<none>');
  END IF;
END
$cx04_fixture_assertions$;

ROLLBACK;
