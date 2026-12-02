-- CX-04 staging postflight: read-only verification after the separately authorized
-- supabase_admin operation. Run in the target staging project; this script changes nothing.
DO $cx04_postflight$
DECLARE
  client_entries integer;
  service_privileges text;
BEGIN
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
