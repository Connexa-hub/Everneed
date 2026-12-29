# D3 owner-evidence capture templates

**Status: fill-in templates only. Every field is intentionally `UNVERIFIED` or blank. No evidence, setting, identity, credential, approval, or operator is asserted by this document.**

**Scope:** D3 evidence preparation for `everneed-staging-b1` only. This document supplements, and does not replace, `supabase/ops/B1-B15-OWNER-EVIDENCE.md`, `docs/ops/B1_B15_PROTECTED_RUNBOOK_20261226.md`, and the landed D5 evidence authority/completeness contract. It does not change the D5 verifier, trust roots, state store, manifest, workflow, or execution gate.

## Handling rules (apply to all three records)

- Producer completes the relevant template from authoritative saved settings or a separately approved owner decision; never infer a value from a draft, screenshot crop, chat assertion, or repository metadata.
- Leave unknown fields as `UNVERIFIED`; do not fill them with a guess. Record timestamps with timezone and the evidence capture method/source.
- Evidence references must point to retrievable, access-controlled, immutable or versioned source records. Record provenance and integrity metadata where the source supports it. A screenshot is corroboration, not a substitute for authoritative read-back.
- **Never put secret values, tokens, passwords, connection strings, private keys, or the database system identifier value in this repository or in issue #45.** Do not paste masked or partially revealed secret values either. Do not attach raw credential exports.
- An approval record is not a credential, permission grant, workflow dispatch, database session, or execution permit. Each later action requires its own separate, explicit authorization and exact scope.
- Completing any template authorizes **no dispatch, no database access/query, no secret retrieval/use, no write, no provisioning, no migration, no dry-run, and no execution**. It does not change `candidate_set_is_exact_pending_set=false` or `execution_authorized=false`.

---

## D3-1 — GitHub Environment saved-settings capture

**Purpose:** establish whether the GitHub repository Environment `everneed-staging-b1` exists, is saved, and has exactly the required protection settings. This is a read-only settings evidence record.

### Producer capture

| Field | Value |
|---|---|
| Repository canonical name | `Connexa-hub/Everneed` / **UNVERIFIED** |
| Repository identity (immutable repository ID or authoritative settings URL) | **UNVERIFIED** |
| Environment exact name | `everneed-staging-b1` / **UNVERIFIED — existence not yet evidenced** |
| Environment saved/existing state | **UNVERIFIED** |
| Settings last-saved timestamp (timezone) | **UNVERIFIED** |
| Capture timestamp (timezone) | **UNVERIFIED** |
| Producer GitHub login / role / authority to administer Environment | **UNVERIFIED** |
| Capture method and authoritative source (settings read-back/API or equivalent) | **UNVERIFIED** |
| Immutable evidence reference(s) and version(s) | **UNVERIFIED** |
| Evidence digest / integrity metadata (if available) | **UNVERIFIED** |
| Sanitization check: no secret/variable values present | **UNVERIFIED** |

### Exact setting read-back

| Required setting | Captured value | Acceptance |
|---|---|---|
| Required reviewers — exact Lenient GitHub account (login, not display-name guess) | **UNVERIFIED** | Must identify the owner-approved exact account |
| Required reviewers — `Connexa-hub` (Codex 1 independent reviewer) | **UNVERIFIED** | Must be present; do not substitute `Connexa-bot` |
| No additional/unapproved reviewer substitutions | **UNVERIFIED** | Any unexpected reviewer is a refusal pending owner clarification |
| Prevent self-review | **UNVERIFIED** | Must be enabled where GitHub exposes/supports the setting; if unavailable, record that exact platform limitation and leave acceptance pending owner/auditor disposition |
| Deployment branch/tag policy mode | **UNVERIFIED** | Must be selected-branches/tags policy, not all branches |
| Complete allowed deployment branch/tag list | **UNVERIFIED** | Must contain exactly branch `web-portal`; no wildcard, tags, or other branch |
| Saved policy independently re-read after save | **UNVERIFIED** | Must agree with the captured settings above |

### Producer attestation

- Actual person who saved the settings: **UNVERIFIED**
- Authority/source proving that person's repository-admin permission: **UNVERIFIED**
- Save operation timestamp and timezone: **UNVERIFIED**
- Producer statement that the record reflects saved settings, not intended/draft settings: **UNVERIFIED**

### Independent verification and acceptance

- **Producer:** Lenient or an authorized repository administrator; actual producer remains **UNVERIFIED** until recorded.
- **Independent verifier:** Codex 1 under `Connexa-hub`, using read-only authoritative settings read-back; must independently confirm repository identity, Environment identity, exact reviewers, self-review state/platform limitation, exact branch policy, saved state, timestamps, and evidence provenance.
- **Positive acceptance:** all required fields are populated from authoritative saved settings; an independent second read agrees; allowed branch/tag set is exactly `web-portal`; evidence is current, retrievable, repository-bound, and sanitized.
- **Negative/refusal:** absent or unsaved Environment; wrong repository/name; missing or substituted reviewer; self-review enabled where prevent-self-review is supported; all-branches/wildcard/extra branch or tag; incomplete or stale evidence; screenshot without authoritative read-back; unclear producer authority; or any secret value → reject and retain D3 Environment as **UNVERIFIED / NO-GO**.
- **Still prohibited after acceptance:** acceptance verifies only saved settings. It does not authorize dispatch, dry-run, credential retrieval/use, database access/query, provisioning, migration, staging/production write, or execution.

---

## D3-2 — Owner approval record for expected PostgreSQL system identity

**Purpose:** record Lenient's explicit approval of the expected database identity and bind it to the intended Supabase project before any separately authorized read-only session capture.

**Critical handling rule:** the actual system identifier value is **not stored in this repository, this template, or issue #45**. The value must be held only in the owner-designated access-controlled evidence/secret vault. This record contains only the vault's opaque record reference and metadata. Do not paste the identifier, even partially.

### Owner approval record (metadata only)

| Field | Value |
|---|---|
| Approval record status | **UNVERIFIED** |
| Decision ID / immutable record ID | **UNVERIFIED** |
| Approver exact identity (Lenient account/owner identity) | **UNVERIFIED** |
| Approver authority over the target project/database | **UNVERIFIED** |
| Approval timestamp (timezone) | **UNVERIFIED** |
| Expiry / review-by timestamp (timezone) | **UNVERIFIED** |
| Revocation/status lookup reference | **UNVERIFIED** |
| Exact Supabase project ref approved | **UNVERIFIED** |
| Canonical project/dashboard identity reference (non-secret) | **UNVERIFIED** |
| Expected system identifier value | **WITHHELD — do not enter here** |
| Owner-controlled vault name / security boundary holding the value | **UNVERIFIED** |
| Opaque vault record ID / immutable version (not the value) | **UNVERIFIED** |
| Vault access-control owner and authorized reader roles | **UNVERIFIED** |
| Approval record signature/authentication reference | **UNVERIFIED** |
| Approval payload digest / integrity reference | **UNVERIFIED** |

### Exact later session-capture fields that must match the approved record

The separately authorized read-only session capture must compare and bind all applicable fields below. Expected values are held in the owner-controlled vault; captured values belong only in the separately authorized protected evidence store, not this template or issue #45.

| Binding field | Approval/canonical source | Later session capture | Match status |
|---|---|---|---|
| Supabase project ref | Owner-approved project ref above | **NOT CAPTURED** | **UNVERIFIED** |
| Database host / project hostname | Owner-approved project metadata | **NOT CAPTURED** | **UNVERIFIED** |
| PostgreSQL `pg_control_system().system_identifier` | Withheld owner-approved value in vault | **NOT CAPTURED** | **UNVERIFIED** |
| Database name | Owner-approved target metadata | **NOT CAPTURED** | **UNVERIFIED** |
| Server address / port | Target/session binding policy | **NOT CAPTURED** | **UNVERIFIED** |
| Server version | Session observation | **NOT CAPTURED** | **UNVERIFIED** |
| Postmaster start / target epoch | Session observation and lineage | **NOT CAPTURED** | **UNVERIFIED** |
| Session/current database user (identity only; no credential) | Owner-approved permitted principal | **NOT CAPTURED** | **UNVERIFIED** |
| Capture timestamp, transaction/snapshot boundary, run ID | Protected capture provenance | **NOT CAPTURED** | **UNVERIFIED** |

### Producer, independent verification and acceptance

- **Producer:** Lenient / authorized database owner approves the expected identity and places the value in the owner-controlled vault. A separately authorized named operator/protected workflow may later capture live session identity. Both producer identities remain **UNVERIFIED**.
- **Independent verifier:** Codex 1 under `Connexa-hub` verifies the approval's authority, signature, target binding, freshness/expiry/revocation, opaque vault reference and later capture provenance/matches. The verifier must not rely on a self-asserted manifest field.
- **Positive acceptance:** authenticated owner approval binds one exact Supabase project ref and a protected vault record; an independently verified later session capture matches the system identifier and all required target/session fields; evidence is fresh and immutable; no secret/identifier value is exposed in repository or board.
- **Negative/refusal:** missing/unsigned approval; wrong approver or project ref; identifier pasted into repository/board; missing vault custody/access controls; expired/revoked approval; null, malformed or mismatched session identity; wrong host/database/port/principal; stale capture; permission denial; or untrusted capture provenance → reject, D3 remains **UNVERIFIED**.
- **Still prohibited after acceptance:** this approval does not grant credential retrieval/use, database connection/query, dispatch, dry-run, provisioning, migration, staging/production write, D4 disposition, exact-pending-set approval, or execution. A later read-only capture requires its own separate exact written authorization.

---

## D3-3 — Least-privilege read-only credential approval scope

**Purpose:** provide a bounded owner decision describing a proposed credential's minimum permitted read-only scope. This is an approval record only; it does not create, reveal, store, retrieve, or authorize use of a credential.

### Owner-approved scope record

| Field | Value |
|---|---|
| Approval status | **UNVERIFIED** |
| Decision ID / immutable approval record ID | **UNVERIFIED** |
| Approver exact identity and authority (Lenient / DB owner) | **UNVERIFIED** |
| Approval timestamp (timezone) | **UNVERIFIED** |
| Start time / not-before (timezone) | **UNVERIFIED** |
| Expiry time (timezone; mandatory, bounded) | **UNVERIFIED** |
| Revocation authority and current-status lookup | **UNVERIFIED** |
| Rotation policy / maximum credential lifetime | **UNVERIFIED** |
| Rotation owner and next rotation/review date | **UNVERIFIED** |
| Secret manager / vault location (name only) | **UNVERIFIED** |
| Opaque credential reference/version (never credential value) | **UNVERIFIED** |
| Exact Supabase project ref and database target | **UNVERIFIED** |
| Approved database principal/role | **UNVERIFIED** |
| Allowed schemas, tables, views and columns | **UNVERIFIED** |
| Explicitly allowed read-only query/operation set | **UNVERIFIED** |
| Explicitly denied operations/privileges | **UNVERIFIED** |
| Network/source restrictions and session constraints | **UNVERIFIED** |
| Maximum session duration / connection limit | **UNVERIFIED** |
| Audit logging location and retention | **UNVERIFIED** |
| Credential producer / provisioning authority (if later separately authorized) | **UNVERIFIED** |
| Independent verification record reference | **UNVERIFIED** |

### Minimum-scope and prohibition checklist

Each line must be answered from the proposed privilege grant / role definition; no assumption by default.

- [ ] **UNVERIFIED** — Read-only access is limited to the exact approved project/database.
- [ ] **UNVERIFIED** — Access is limited to named schema/table/view/column allowlists and specific read-only capture queries.
- [ ] **UNVERIFIED** — No owner, superuser, service-role, admin, migration, or broad inherited role.
- [ ] **UNVERIFIED** — No INSERT, UPDATE, DELETE, TRUNCATE, CREATE, ALTER, DROP, GRANT, REVOKE, role management, extension management, or other write/DDL/privilege-changing capability.
- [ ] **UNVERIFIED** — No access to unrelated customer data, application secrets, auth credentials, payment secrets, or unrelated schemas.
- [ ] **UNVERIFIED** — Expiry, rotation, revocation and audit controls are configured and independently observable.
- [ ] **UNVERIFIED** — Credential value is held only in the approved secret manager; no value, connection string, or masked value is copied to GitHub, issue #45, logs, artifacts, or this record.

### Producer, independent verification and acceptance

- **Producer:** Lenient / database owner approves the exact minimum scope; a separately authorized credential administrator may later provision a credential only under a distinct authorization. Actual identities remain **UNVERIFIED**.
- **Independent verifier:** Codex 1 under `Connexa-hub` checks owner authority, target binding, exact privilege/role grant, scope minimization, expiry, rotation, revocation, vault reference, and audit evidence. Muse may verify workflow sequencing; neither substitutes for owner approval.
- **Positive acceptance:** signed/current owner approval specifies one project/database, one least-privilege principal, enumerated read-only operations and object allowlists, explicit denied privileges, bounded expiry, rotation/revocation, controlled vault custody and auditability. Independent read-only review confirms the effective grants do not exceed the approved scope.
- **Negative/refusal:** missing owner approval; ambiguous target; wildcard/broad schema or table access; inherited write-capable role; superuser/owner/service-role; any write/DDL/privilege-changing permission; missing expiry, rotation, revocation, audit, or vault custody; stale/revoked approval; credential value disclosed; or effective grants not independently inspectable → reject; D3 remains **UNVERIFIED / NO-GO**.
- **Still prohibited after acceptance:** scope approval alone does not authorize credential creation, retrieval, disclosure, use, database connection/query, workflow dispatch, dry-run, provisioning, migration, staging/production write, or execution. Each later step requires its own separate exact written authorization.

---

## Cross-template status and retained gates

| Gate | Status (must not be changed by filling these templates) |
|---|---|
| D3 Environment | **UNVERIFIED** until independent acceptance of D3-1 and later required evidence |
| D4 disputed versions | **UNRESOLVED / NOT CLOSED**: `20261215063000`, `20261215083000`, `20261221020000` |
| D6 exact batch | **NOT APPROVED** |
| `candidate_set_is_exact_pending_set` | `false` |
| `execution_authorized` | `false` |
| Protected dispatch / dry-run | **NO-GO** |
| B1/B1.5 execution and #154 | **NO-GO** |
| #156 | **HELD** |

**No staging/production write without Lenient's exact written GO.** Completing, signing, or independently accepting any record in this document does not itself authorize dispatch, dry-run, secret retrieval/use, database access/query, provisioning, migration, staging/production write, merge, or APK build. No claim that staging works may be made without a separately authorized end-to-end verification.
