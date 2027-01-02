# B1/B1.5 owner evidence and Environment setup checklist

Status: evidence preparation only. This document does not authorize a database connection, protected workflow dispatch, migration apply, restore, repair, seed, or merge.

## Disputed migration versions

The three versions remain **UNRESOLVED**:

| Version | Source inventory evidence | Live ledger evidence | Required Lenient decision |
|---|---|---|---|
| `20261215063000` | No matching path in repository inventory commit `188199fa213bf7c6b6f0757910ed2ca986bb99e0` (tree `fa5c1744bd4cea256ea8df461371391e351a21fd`, 93 migration files) or current `web-portal` `63df69cf581f95ce5f6376518d86b75d83f771dd`. | No match in the 82-row version/name projection. This projection is not a complete raw ledger and cannot prove absence. | Supply exact source identity or authoritative proof no source exists; complete raw-ledger row or proven absence from complete export; written disposition with evidence reference. |
| `20261215083000` | Same pinned repository and current-base inventory result: no matching path. | Same incomplete 82-row projection limitation; no matching version shown. | Same evidence and explicit disposition required. |
| `20261221020000` | Same pinned repository and current-base inventory result: no matching path. | Same incomplete 82-row projection limitation; no matching version shown. | Same evidence and explicit disposition required. |

Existing board evidence: #45 comments `8027727192`, `8027738631`, `8028492878`.

For each version, Lenient + Muse must answer: **Is this a real source migration, a ledger-only historical row, or an invalid/stale reference?** Attach the authoritative filename/commit/tree/blob SHA-1/exact-byte SHA-256 where a source exists; otherwise attach authoritative proof of no source. Attach the complete raw export and exact row, or proof of absence from that complete export. Lenient must then write the disposition and cite both evidence items. A version/name-only connector projection is insufficient.

## GitHub Environment setup — Lenient

Target Environment: `everneed-staging-b1`.

1. In repository Settings → Environments, create or open `everneed-staging-b1`.
2. Under deployment protection rules, enable **Required reviewers** and add the exact Lenient GitHub account and `Connexa-hub` (Codex 1). Do not substitute `Connexa-bot` as an independent reviewer.
3. Enable **Prevent self-review** where GitHub exposes that option.
4. Under deployment branches and tags, choose **Selected branches and tags** and allow only the exact branch `web-portal`. Do not allow `codex2/*`, tags, or all branches.
5. Save the Environment. Provide sanitized evidence showing the Environment name, required reviewer list, self-review setting (if available), selected-branch rule, and capture timestamp. Do not expose secrets.
6. **Do not add `SUPABASE_DB_URL`, `EXPECTED_DB_SYSTEM_IDENTIFIER`, or any other secret/variable as part of this setup-only step.** Credential and system-identifier approval are separate owner decisions after review.

A reviewer list is not proof that the settings were saved. Until sanitized settings evidence is independently checked, Environment configured/verified remains **NO-GO / UNVERIFIED**.

## Current safety gates

- Environment shell setup: setup-only GO.
- Environment configured/verified: NO-GO / UNVERIFIED.
- Protected read-only dry-run dispatch: NO-GO.
- B1/B1.5 execution: NO-GO; requires separate fresh written Lenient exact-batch GO, backup/restore evidence, named operator, and quiet window.
- No staging/production query or write, secret addition, protected dispatch, SQL Editor, migration apply, restore, repair, or seeding is authorized here.
- PR #177 must remain draft until exact-head CI and independent audit/approval gates are satisfied. #156 remains HELD.
