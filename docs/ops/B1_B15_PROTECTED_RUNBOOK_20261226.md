# B1/B1.5 protected preflight — corrected 27 Dec 2026

## Verified live evidence / remaining NO-GO
- Current base at refresh: `web-portal` `63df69cf581f95ce5f6376518d86b75d83f771dd`.
- Live Supabase project API confirms ref `vjiadqygpyebpisxslbx`, name `Everneed-staging`, region `eu-west-2`, status `ACTIVE_HEALTHY`, host `db.vjiadqygpyebpisxslbx.supabase.co`, PostgreSQL `17.12.0.002`.
- Project API does not expose database system_identifier. The protected workflow must capture it via read-only `pg_control_system()` and compare with Lenient-approved Environment variable `EXPECTED_DB_SYSTEM_IDENTIFIER`; permission failure is NO-GO.
- Live `list_migrations` still returns 82 version/name rows only. It is not the raw ledger. Workflow now captures every `supabase_migrations.schema_migrations` row via `to_jsonb(row)`, including all columns, row count and session identity.
- Native checksum columns and their semantics are not yet established: the project API and list_migrations response do not expose the raw row schema. The protected query captures every raw row via to_jsonb; the gate inspects all column names. If checksum-like columns exist, their algorithm/meaning must be owner-verified before reconciliation. A separate SHA-256 canonical raw-row capture digest is evidence integrity only, not a source-file checksum. Source SHA-256 and Git blob SHA-1 remain separate; source-to-ledger content equivalence is unproven.
- Three disputed versions remain unresolved; no protected workflow/dry-run is claimed.

## Lenient-owned GitHub Environment; Muse operates
Create `everneed-staging-b1`; verify required reviewers Lenient + Codex 1, selected deployment branch `web-portal`, secret `SUPABASE_DB_URL` with least-privilege SELECT and pg_control_system access, secret `B1_ENVIRONMENT_POLICY_ATTESTATION` exactly `LENIENT_CONFIRMED_REQUIRED_REVIEWERS_AND_WEB_PORTAL_RESTRICTION`, and variable `EXPECTED_DB_SYSTEM_IDENTIFIER` independently verified for this staging DB. YAML cannot configure reviewers or branch restrictions. Missing evidence blocks dispatch.

## Fail-closed workflow
Dispatch only from `web-portal`; reviewed SHA must equal `github.sha`. Negative tests run first. Then read-only psql capture requires full raw rows/statements and session identity. Missing project/system identity, partial rows, duplicates, missing version/name or unknown checksum-like columns, candidate already applied, name mismatch, unresolved disputes, missing secrets or Environment attestation stop before dry-run. The CLI dry-run validator requires exactly the five manifest versions in exact order; any extra/missing/duplicate/reordered/unparseable output fails.

## Checksum semantics
Native ledger checksum: not stored/exposed by the observed `schema_migrations` shape. Capture digest: SHA-256 of canonical JSON UTF-8 for the complete raw row including statements; capture-integrity only. Source digest: SHA-256 of exact migration file bytes at pinned Git commit. Git blob SHA-1 is separate. Do not equate these. Content equivalence requires a documented, owner-approved canonicalization and independent audit.

## Disputed versions
Unresolved: `20261215063000`, `20261215083000`, `20261221020000`. Require filename, source commit, blob SHA, source SHA-256, complete raw ledger row or proof of absence from complete export, and Lenient disposition. No alias, rename, restore, delete, ledger repair or seed.

## Negative tests
`node --test supabase/ops/b1-b15-gate.test.mjs` covers wrong project/system ID/host; partial export/count mismatch; duplicate versions; missing statements; candidate already applied; name mismatch; unresolved disputes; missing/extra/reordered/unparseable dry-run. Environment reviewer/branch settings require owner evidence, not unit-test simulation.

No apply, migration up, DDL/DML, restore, ledger repair, seeding or SQL Editor write. Any future execution requires Codex 1 audit, fresh raw ledger, session identity, exact protected dry-run, backup/restore evidence and Lenient's written exact-set GO. This workflow never applies migrations.
