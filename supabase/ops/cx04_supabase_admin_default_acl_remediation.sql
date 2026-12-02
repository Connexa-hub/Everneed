-- CX-04 privileged one-time remediation.
-- Execute ONLY in the staging project, in a session whose current_user is supabase_admin.
-- This is deliberately not part of the ordinary postgres migration runner.
-- The command changes defaults for future public tables created by supabase_admin only.
-- It does not alter existing tables, postgres defaults, service_role defaults, role membership,
-- or grants to any other grantee.
--
-- Preflight (run separately and retain output):
-- SELECT d.defaclrole::regrole AS owner, n.nspname, acl.grantee::regrole AS grantee,
--        acl.privilege_type, acl.is_grantable
-- FROM pg_default_acl d
-- JOIN pg_namespace n ON n.oid=d.defaclnamespace
-- CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
-- WHERE d.defaclrole='supabase_admin'::regrole AND n.nspname='public'
--   AND d.defaclobjtype='r'
-- ORDER BY grantee, privilege_type;
--
-- Expected preflight: 8 entries each for anon and authenticated; service_role's existing
-- 8 privileges are recorded and must remain unchanged. Abort if this differs.

BEGIN;

DO $cx04_authority$
BEGIN
  IF current_user <> 'supabase_admin' THEN
    RAISE EXCEPTION
      'CX-04 privileged remediation must run as supabase_admin; current_user=%',
      current_user;
  END IF;
END
$cx04_authority$;

DO $cx04_preflight$
DECLARE
  anon_entries integer;
  authenticated_entries integer;
  service_privileges text;
BEGIN
  SELECT count(*) FILTER (WHERE acl.grantee='anon'::regrole::oid),
         count(*) FILTER (WHERE acl.grantee='authenticated'::regrole::oid)
    INTO anon_entries, authenticated_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='supabase_admin'::regrole
    AND n.nspname='public'
    AND d.defaclobjtype='r';

  IF anon_entries <> 8 OR authenticated_entries <> 8 THEN
    RAISE EXCEPTION
      'CX-04 preflight mismatch: expected 8 anon and 8 authenticated entries; got % and %',
      anon_entries, authenticated_entries;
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
    RAISE EXCEPTION
      'CX-04 preflight mismatch: service_role defaults unexpected: %',
      coalesce(service_privileges, '<none>');
  END IF;
END
$cx04_preflight$;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;

DO $cx04_verify$
DECLARE
  client_entries integer;
  service_privileges text;
BEGIN
  SELECT count(*)
    INTO client_entries
  FROM pg_default_acl d
  JOIN pg_namespace n ON n.oid=d.defaclnamespace
  CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
  WHERE d.defaclrole='supabase_admin'::regrole
    AND n.nspname='public'
    AND d.defaclobjtype='r'
    AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid);

  IF client_entries <> 0 THEN
    RAISE EXCEPTION 'CX-04 verification failed: % client default ACL entries remain', client_entries;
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
    RAISE EXCEPTION
      'CX-04 verification failed: service_role defaults changed or unexpected: %',
      coalesce(service_privileges, '<none>');
  END IF;
END
$cx04_verify$;

-- Review both verification queries before committing. Any exception above aborts the transaction.
COMMIT;
