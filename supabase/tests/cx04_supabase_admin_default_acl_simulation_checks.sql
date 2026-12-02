-- CI simulation of the CX-04 privileged default-ACL operation.
-- This proves the exact REVOKE is scoped to anon/authenticated and preserves service_role.
-- The real supabase_admin postflight is separately asserted by
-- supabase/ops/cx04_supabase_admin_default_acl_postflight.sql after authorized staging execution.
BEGIN;

CREATE ROLE cx04_acl_fixture_owner NOLOGIN;

ALTER DEFAULT PRIVILEGES FOR ROLE cx04_acl_fixture_owner IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated, service_role;

DO $cx04_fixture_precondition$
DECLARE
  client_entries integer;
  service_entries integer;
BEGIN
  SELECT count(*) INTO client_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='cx04_acl_fixture_owner'::regrole
    AND n.nspname='public' AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);
  IF client_entries <> 16 THEN
    RAISE EXCEPTION 'fixture expected 16 client default grants, got %', client_entries;
  END IF;

  SELECT count(*) INTO service_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='cx04_acl_fixture_owner'::regrole
    AND n.nspname='public' AND d.defaclobjtype='r'
    AND acl.grantee='service_role'::regrole::oid;
  IF service_entries <> 8 THEN
    RAISE EXCEPTION 'fixture expected 8 service_role grants, got %', service_entries;
  END IF;
END
$cx04_fixture_precondition$;

ALTER DEFAULT PRIVILEGES FOR ROLE cx04_acl_fixture_owner IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;

DO $cx04_fixture_assertions$
DECLARE
  client_entries integer;
  service_privileges text;
BEGIN
  SELECT count(*) INTO client_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='cx04_acl_fixture_owner'::regrole
    AND n.nspname='public' AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);
  IF client_entries <> 0 THEN
    RAISE EXCEPTION 'FAIL: client default grants remain: %', client_entries;
  END IF;

  SELECT string_agg(acl.privilege_type, ',' ORDER BY acl.privilege_type)
    INTO service_privileges
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='cx04_acl_fixture_owner'::regrole
    AND n.nspname='public' AND d.defaclobjtype='r'
    AND acl.grantee='service_role'::regrole::oid;
  IF service_privileges IS DISTINCT FROM
     'DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE' THEN
    RAISE EXCEPTION 'FAIL: service_role defaults changed: %',
      coalesce(service_privileges, '<none>');
  END IF;
END
$cx04_fixture_assertions$;

DROP OWNED BY cx04_acl_fixture_owner;
DROP ROLE cx04_acl_fixture_owner;

ROLLBACK;
