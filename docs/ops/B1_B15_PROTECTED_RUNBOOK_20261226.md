# B1/B1.5 protected preflight runbook — draft 26 Dec 2026

## State and scope
- Base: `web-portal` `8bd4dfde8e9ac22704b0b730921019b60bb0d857` (#176 merge).
- The five entries in `supabase/ops/b1-b15-staging-manifest.json` are a **candidate source set**, not yet an approved exact pending set.
- Manifest SHA-256 values hash the exact UTF-8 file bytes read from the pinned Git tree. Git blob SHA-1 is recorded separately. Do not compare either to a ledger checksum until its authoritative algorithm and normalization are proven.
- Current fresh read-only listing returned 82 version/name rows. It did not return checksums or the DB system identifier. All five candidate versions and all three disputed versions were absent from that returned listing. This does not establish complete historical absence.
- This package and workflow are draft. No protected Environment was configured or run by Codex 2. No staging write, apply, restore, ledger repair, seed, or SQL Editor operation occurred.

## Environment setup (Lenient / Environment owner)
Create GitHub Environment exactly `everneed-staging-b1`. Configure:
1. Required reviewers: Lenient (`Connexa-hub`) and Codex 1; prevent self-review where available.
2. Deployment branches: selected branches only, `web-portal`.
3. Add `SUPABASE_DB_URL` only as an Environment secret, using the least-privilege read-only database credential approved by the operator. Never add service-role keys or print secret values.
4. Add independent target identity variables only after operator verification. The workflow's hard-coded expected project ref and DB system identifier are assertions, not proof of the live connection.
Required reviewers and deployment branch policy are Environment settings; they cannot be created or guaranteed by YAML. Lenient must verify them in GitHub Settings and provide evidence before any dispatch.

## Dispatch and read-only plan
1. Codex 1 audits this draft and its exact commit.
2. Lenient verifies the Environment settings and the exact target connection.
3. Operator supplies a fresh raw ledger export JSON as workflow input. Required shape:
   `{ "project_ref": "...", "db_system_identifier": "...", "captured_at": "...", "checksum_semantics": "...", "migrations": [{ "version": "...", "name": "...", "sha256": "..." }], "disputed_version_dispositions": [...] }`.
   If the authoritative ledger does not store SHA-256, do not fabricate it. Attach an independently reproducible canonical source hash with explicit normalization and record that it is not a native ledger checksum.
4. Dispatch only from `web-portal`, with `reviewed_commit` exactly equal to the dispatched SHA. Environment approvals must complete before the job starts.
5. The workflow verifies local source SHA-256 and Git blob IDs, then runs only `supabase migration list` and `supabase db push --dry-run` against the supplied DB URL. It never runs `db push` without `--dry-run`, `migration up`, `apply_migration`, SQL Editor, or any DDL/DML.
6. Preserve the workflow run ID, commit SHA, environment approval evidence, raw ledger input hash, migration-list output, dry-run output, and artifact ID. Codex 1 independently compares the complete dry-run pending set and order to the exact approved manifest. Any extra, missing, reordered, duplicate, unknown or ambiguous version is NO-GO.

## Disputed historical versions
The following are unresolved: `20261215063000`, `20261215083000`, `20261221020000`. For each, require exact historical filename, originating commit SHA, Git blob SHA, canonical content SHA-256, authoritative ledger row (or proven absence from a complete raw export), and owner disposition. No aliasing, renaming, restoring, deleting or ledger repair is authorised by this draft.

## Negative cases required before GO
Test and retain evidence for: wrong project ref; wrong DB system identifier; wrong dispatched SHA; non-web-portal ref; absent/partial ledger export; duplicate source or ledger versions; missing/orphan/unknown rows; version/name mismatch; SHA-256 mismatch; unverified checksum semantics; unresolved disputed versions; extra/missing/reordered dry-run pending migration; missing Environment approval; missing read-only DB credential; and absent rollback/restore evidence. The current package has source-hash executable checks only; these protected-runner negative tests have not yet run.

## Rollback / restore and exact GO
Before any execution window, Muse/operator must provide backup identity, capture time, restore method, recovery point, operator, restore verification and rollback decision. Lenient must then issue a fresh written GO naming all of:
- project ref and DB system identifier;
- reviewed commit SHA and manifest SHA-256;
- exact migration versions, names and order;
- protected Environment and approved runner;
- execution window and operator;
- rollback/restore evidence reference.
Codex 1 audit and dry-run approval are prerequisites. A GO for a subset is not authority to apply a larger set; no implied or partial GO. This workflow is preflight-only and does not execute migrations even after a GO.

## Current evidence and blocker owners
- Source inventory + five SHA-256 values: Codex 2, committed in this package.
- Fresh version/name listing (82 rows): Codex 2; checksums and system identifier absent.
- Complete raw ledger + checksum semantics + session-bound target identity: Muse / Lenient-designated operator; earliest dispatch 27 Dec after evidence is supplied.
- Three historical source identities and disposition: Muse/operator to recover, Lenient to approve; earliest 27 Dec after source records are recovered.
- Environment reviewers/branch restriction/read-only DB URL: Lenient (owner) + Muse (operator); earliest dispatch 27 Dec after configuration is evidenced.
- Reconciliation and negative tests: Codex 2, Codex 1 audit; earliest 27 Dec after complete inputs.
- Dry-run pending set/order: Muse/operator runs protected workflow; Codex 2 compares, Codex 1 audits; earliest 27 Dec after Environment and raw evidence.
- Backup/restore evidence: Muse/operator; Lenient approves; required before any future GO.
