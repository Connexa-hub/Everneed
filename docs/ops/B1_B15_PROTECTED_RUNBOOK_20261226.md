# B1/B1.5 protected preflight — code-only hardening (27 Dec 2026)

## Current decision

**Execution NO-GO. Protected dry-run NO-GO. No dispatch is authorised or performed by this package.** PR #177 merged setup-only at `732ef33a664ee524b274eabdd6193772e25b8a75`; the protected preflight workflow definition is landed on `web-portal`. This landing does not verify or authorize the protected Environment settings/reviewer and branch restrictions, credential or variable authorization, expected database system identifier, designated operator, workflow dispatch, or execution. Those remain **UNVERIFIED / NO-GO**. The workflow definition being present is not evidence that a protected run has occurred or that staging works.

## What the code now enforces

- The protected job has a job-level `if: github.ref == 'refs/heads/web-portal'` before the Environment binding, plus the in-job ref and reviewed-SHA assertions. GitHub `workflow_dispatch` has no YAML branch filter; this blocks the job and Environment-gated steps on other refs, not the event selector itself.
- The SQL capture is a single read-only statement with a materialized raw-ledger snapshot and session identity captured from the actual PostgreSQL connection: database, server address/port/version, postmaster start, session/current user and `pg_control_system().system_identifier`.
- The SQL's Supabase project ref and host are explicitly labelled expected target metadata, not PostgreSQL session facts. The gate cross-checks those against workflow expected values, validates the connection URL host, and compares the live session system identifier against the independently supplied expected identifier. Missing/permission-denied identity fails closed.
- The source inventory generator enumerates every SQL migration in the pinned Git commit/tree, computes exact-byte SHA-256 and Git blob SHA-1 separately, verifies the pinned tree and ensures the migration directory has not drifted since the pinned commit.
- The ledger gate requires a complete raw-row export, unique valid versions, non-empty statement arrays, source mapping for every ledger row, no name mismatch, a native checksum column, owner-approved checksum algorithm/scope/normalization, exact source-byte checksum equality, and owner-approved exact statement canonicalization. A capture digest is never substituted for a native checksum.
- It derives pending migrations as pinned source inventory minus raw ledger and compares the entire ordered set and exact file hashes with the manifest. The `candidate_set_is_exact_pending_set` flag is enforced inside the ledger gate, not merely in a separate preflight script.
- The CLI migration-list reconciler compares LOCAL versions to the complete pinned source inventory and REMOTE versions to the complete raw ledger, then resolves names against the source map. The dry-run parser compares exact migration names, versions and order to the derived pending set.
- Workflow order is identity/raw capture → full source inventory → ledger/checksum/statement/pending reconciliation → CLI migration-list reconciliation → dry-run → required evidence artifact checks. No dry-run can run after a failed earlier gate. No apply step exists.
- Required evidence files are checked explicitly; artifact upload uses `if-no-files-found: error` and seven-day retention.

## Why the gate remains NO-GO

The current manifest intentionally keeps `candidate_set_is_exact_pending_set=false`, `execution_authorized=false`, system identifier unset, native checksum semantics unset, statement canonicalization approval unset, and all three disputed versions unresolved. This is deliberate: code cannot manufacture owner decisions or live database evidence.

The ledger validator supports exact SHA-256 (or another explicitly approved Node hash algorithm) over exact source bytes only when Lenient/DB owner supplies a checksum column, algorithm, scope and approval reference. Statement equivalence currently supports only one raw statement string exactly equal to the pinned migration file bytes, and only with explicit owner-approved canonicalization. Any other representation fails closed until its canonicalization is approved and implemented. If the actual ledger has no native checksum, that is a hard NO-GO; source SHA-256, Git blob SHA-1 and raw capture digest are not substitutes.

## Disputed versions — evidence included, disposition still open

The manifest now records the historical evidence without pretending it resolves the versions:

- Pinned repository inventory at commit `188199fa213bf7c6b6f0757910ed2ca986bb99e0`, tree `fa5c1744bd4cea256ea8df461371391e351a21fd`: 93 migration files; no matching paths.
- Current `web-portal` `63df69cf581f95ce5f6376518d86b75d83f771dd`: no matching paths.
- Live connector projection: 82 version/name rows; none of the three versions. This is not a complete raw ledger and cannot prove absence.
- Existing board evidence comments: `8027727192`, `8027738631`, `8028492878`.

For each of `20261215063000`, `20261215083000`, `20261221020000`, Muse + Lenient still owe authoritative source filename or proof of no source, source commit/tree, Git blob SHA-1, exact-byte SHA-256, complete raw ledger row or proof of absence from a complete export, and Lenient's written disposition. No alias, rename, restamp, restore, delete, ledger repair or silent omission is inferred.

## Owner/operator steps still required

**Lenient**
1. Create/verify Environment `everneed-staging-b1`.
2. Required reviewers: Lenient + Codex 1; prevent self-review where available.
3. Selected deployment branch/tag policy: exactly `web-portal`, no wildcard or other branch/tag.
4. Supply sanitized non-secret evidence of Environment settings and owner/timestamp.
5. Independently verify the staging PostgreSQL system identifier. Only after this may it be configured as `EXPECTED_DB_SYSTEM_IDENTIFIER`.
6. Separately approve the read-only credential and, later, provide a fresh exact-set execution GO. Neither is granted by this package.

**Muse / designated operator**
1. After Lenient's Environment and credential approvals, verify the saved Environment policy and separately authorized read-only credential configuration. The #177 workflow definition is already landed; this step is verification/preparation only and does not authorize dispatch, database access, dry-run or execution.
2. Only after an explicit dispatch GO, run the protected read-only capture and preserve the session identity, complete raw ledger, migration-list and dry-run artifacts.
3. Supply authoritative source/ledger evidence for the disputed versions and backup/restore evidence before any execution decision.

**Codex 1**
- Immediately audit the new exact head and CI.
- Independently review checksum semantics, statement canonicalization, exact inventory reconciliation and workflow sequencing.

No staging/production write, SQL Editor action, secret addition, workflow dispatch, merge, migration apply, restore, ledger repair or seeding was performed.
