-- CX-04 follow-up: remove unsafe maintenance privileges from current tables and deny all client defaults for future public tables.
-- Existing DML grants are retained only where RLS/policy and app dependency audits require them; new tables are deny-by-default
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT format('%I.%I', schemaname, tablename) AS object_name
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format(
      'REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE %s FROM PUBLIC, anon, authenticated',
      r.object_name
    );
  END LOOP;
END
$$;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
DO $cx04$
BEGIN
  IF pg_has_role(current_user, 'supabase_admin', 'member') THEN
    EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated';
  ELSE
    RAISE NOTICE 'CX-04: current migration role cannot alter supabase_admin defaults; privileged follow-up required';
  END IF;
END
$cx04$;
