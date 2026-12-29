-- Single-statement, read-only snapshot of the connected PostgreSQL instance and every raw migration-history row.
-- target_metadata.project_ref is an expected Supabase project identifier supplied by this workflow;
-- it is NOT a value read from PostgreSQL. database_identity is read from this live session.
WITH ledger AS MATERIALIZED (
  SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.version), '[]'::jsonb) AS rows,
         count(*)::bigint AS row_count
  FROM supabase_migrations.schema_migrations AS m
),
db_session AS MATERIALIZED (
  SELECT current_database() AS database_name,
         inet_server_addr()::text AS server_address,
         inet_server_port() AS server_port,
         current_setting('server_version') AS server_version,
         pg_postmaster_start_time() AS postmaster_started_at,
         session_user AS session_user_name,
         current_user AS current_user_name,
         current_setting('application_name', true) AS application_name,
         (SELECT system_identifier::text FROM pg_control_system()) AS system_identifier
)
SELECT jsonb_build_object(
  'schema', 'everneed.b1-b15.raw-ledger-capture.v2',
  'captured_at', transaction_timestamp(),
  'capture_provenance', jsonb_build_object(
    'method', 'single_read_only_sql_statement',
    'ledger_relation', 'supabase_migrations.schema_migrations',
    'row_projection', 'to_jsonb(each complete raw row)',
    'snapshot_consistent', true,
    'target_project_ref_is_expected_metadata_not_session_identity', true
  ),
  'target_metadata', jsonb_build_object(
    'expected_project_ref', 'vjiadqygpyebpisxslbx',
    'expected_database_host', 'db.vjiadqygpyebpisxslbx.supabase.co'
  ),
  'database_identity', jsonb_build_object(
    'database', db_session.database_name,
    'server_address', db_session.server_address,
    'server_port', db_session.server_port,
    'server_version', db_session.server_version,
    'postmaster_started_at', db_session.postmaster_started_at,
    'session_user', db_session.session_user_name,
    'current_user', db_session.current_user_name,
    'application_name', db_session.application_name,
    'system_identifier', db_session.system_identifier
  ),
  'complete', true,
  'row_count', ledger.row_count,
  'migrations', ledger.rows
)::text
FROM ledger CROSS JOIN db_session;
