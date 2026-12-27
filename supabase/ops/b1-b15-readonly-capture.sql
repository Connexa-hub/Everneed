-- Read-only capture. pg_control_system() permission failure aborts.
SELECT jsonb_build_object('schema','everneed.b1-b15.raw-ledger-capture.v1','captured_at',clock_timestamp(),'project_ref','vjiadqygpyebpisxslbx',
'database_identity',jsonb_build_object('database',current_database(),'server_address',inet_server_addr()::text,'server_port',inet_server_port(),'server_version',current_setting('server_version'),'postmaster_started_at',pg_postmaster_start_time(),'system_identifier',(SELECT system_identifier::text FROM pg_control_system())),
'complete',true,'row_count',(SELECT count(*) FROM supabase_migrations.schema_migrations),
'checksum_semantics',jsonb_build_object('native_checksum_semantics','UNVERIFIED_UNTIL_RAW_ROW_COLUMNS_INSPECTED','capture_digest','SHA-256 over canonical JSON UTF-8 of each complete raw row','capture_digest_is_not_source_file_checksum',true),
'migrations',(SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.version),'[]'::jsonb) FROM supabase_migrations.schema_migrations AS m))::text;
