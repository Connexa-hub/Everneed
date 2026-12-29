# D3 read-only evidence capture — 2026-12-29

**Status: PARTIAL ACCESS-BOUNDARY CAPTURE. D3 remains UNVERIFIED.** This record distinguishes repository data returned by the connected GitHub repository integration from settings and owner evidence not returned by the repository/commit/file operations available in this capture. It is not an owner attestation and does not promote any gate.

## Capture provenance

| Field | Result |
|---|---|
| Repository | **VERIFIED as the repository addressed by the connected GitHub integration:** `Connexa-hub/Everneed` |
| Base branch | `web-portal` |
| Exact base commit | **VERIFIED:** `649d35db2571c3ab917f2328768fca3af6d3d3e4` |
| Commit read-back | GitHub commit fetch returned the exact SHA above |
| Repository file read-back | D3 template and owner-evidence/runbook/spec/manifest files fetched at the exact base SHA |
| Capture timestamp | **UNVERIFIED — actor-asserted estimate only:** approximately 07:51 WAT on 2026-12-29. The materials retained in this record contain no authoritative timestamp artifact; do not treat the estimate as independently verified chronology. |
| Capture method | Read-only connected GitHub repository/commit/file operations and inspection of available GitHub connector operations |
| Limitation | The connected GitHub integration exposes repository file/commit operations, but no operation used in this capture returned GitHub Environment listings, Environment protection settings, or repository/Environment secret names. This record contains no Environment-settings read-back. |
| Producer | Codex 2 (`Connexa-bot`), repository-read-only integration user; repository-admin authority **UNVERIFIED** |
| Independent verifier | Codex 1 under `Connexa-hub`; independent review of this record is pending |
| Evidence references | Base commit: https://github.com/Connexa-hub/Everneed/commit/649d35db2571c3ab917f2328768fca3af6d3d3e4 ; template: `docs/ops/D3_OWNER_EVIDENCE_CAPTURE_TEMPLATES.md` at the base SHA |
| Sanitization | **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that no secret values, masked values, tokens, passwords, connection strings, private keys, or database system identifier values were requested, read, or recorded during this capture. |

## D3-1 — GitHub Environment `everneed-staging-b1`

### Repository and Environment identity

| Field | Verdict | Evidence / reason | Required producer |
|---|---|---|---|
| Repository canonical name `Connexa-hub/Everneed` | **VERIFIED** | Exact repository path successfully addressed by GitHub commit and file reads at base SHA above. This does not establish immutable numeric repository ID. | Codex 2 capture; Codex 1 independently confirm |
| Immutable repository ID | **UNVERIFIED** | The repository metadata available to Codex 2 in this capture did not include an immutable numeric repository ID. | Lenient or authorized repository administrator to provide authoritative repository settings/API read-back |
| Environment exact name `everneed-staging-b1` | **UNVERIFIED — requested target only** | The name appears in landed owner instructions/template; this is not evidence that an Environment with that name exists. | Lenient or authorized repository administrator |
| Environment exists / saved state | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not expose or return an Environment listing or saved-state read-back. | Lenient or authorized repository administrator |
| Settings last-saved timestamp | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no saved-settings read-back. | Lenient or authorized repository administrator |
| Capture timestamp from authoritative settings page/API | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no authoritative Environment-settings capture. | Lenient or authorized repository administrator |
| Producer login, repository-admin role and authority | **UNVERIFIED** | The materials available to Codex 2 in this capture do not identify an Environment-settings producer. | Lenient / authorized repository administrator |

### Saved protection settings

| Setting | Verdict | Evidence / reason | Required producer |
|---|---|---|---|
| Required reviewer — exact Lenient GitHub login | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not expose or return the saved Environment reviewer list, so this reviewer entry cannot be verified from this capture. | Lenient / authorized repository administrator |
| Required reviewer — `Connexa-hub` (Codex 1) | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not expose or return the saved Environment reviewer list; repository review identity is not proof of Environment configuration. | Lenient / authorized repository administrator |
| No additional or substituted reviewers | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not expose or return the complete saved Environment reviewer list. | Lenient / authorized repository administrator |
| Prevent self-review | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not read or return the saved prevent-self-review setting or establish platform availability for this repository. | Lenient / authorized repository administrator; record explicit platform limitation if unavailable |
| Deployment branch/tag policy mode | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not read or return the saved Environment deployment branch/tag policy. | Lenient / authorized repository administrator |
| Complete allowlist is exactly `web-portal` | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not read or return the saved Environment deployment allowlist; the owner checklist specifies intended policy, not saved-settings evidence. | Lenient / authorized repository administrator |
| No wildcard, tags, or other branches | **UNVERIFIED** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not read or return the complete saved Environment deployment allowlist. | Lenient / authorized repository administrator |
| Independent post-save read-back | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no authoritative saved-settings evidence. | Lenient / authorized repository administrator; Codex 1 to independently re-read |

### Secret names only — no values

| Field | Verdict | Evidence / reason | Required producer |
|---|---|---|---|
| Environment secret names | **UNVERIFIED — not enumerable through available integration** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not expose an Environment secret-list operation or return Environment secret names. **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that no secret values were read. | Lenient / authorized repository administrator to provide a sanitized names-only listing from the Environment settings |
| Repository secret names, if relevant to the protected workflow | **UNVERIFIED — not enumerable through available integration** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not expose a repository secret-list operation or return repository secret names. **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that no secret values were read. | Lenient / authorized repository administrator to provide a sanitized names-only listing and distinguish repository-level from Environment-level scope |
| Environment/repository variable names, if relevant | **UNVERIFIED — not enumerated** | The connected GitHub integration operations available to Codex 2 in this repository-read-only capture do not expose a settings-listing operation that returns Environment/repository variable names; no assumption is made from workflow references. | Lenient / authorized repository administrator |

**D3-1 result: UNVERIFIED / NO-GO.** The landed owner checklist documents intended settings and explicitly says not to add `SUPABASE_DB_URL`, `EXPECTED_DB_SYSTEM_IDENTIFIER`, or other secrets during setup-only. That instruction is not proof of current saved settings or of an empty secret list.

## D3-2 — Owner approval of expected PostgreSQL system identity

| Field | Verdict | Evidence / reason | Required producer |
|---|---|---|---|
| Manifest-recorded Supabase project ref | **VERIFIED AS A REPOSITORY RECORD ONLY:** `vjiadqygpyebpisxslbx` | `supabase/ops/b1-b15-staging-manifest.json` at the exact base records this project ref. This does **not** independently verify the live Supabase project or owner approval. | Codex 2 repository capture; Lenient to confirm approved target |
| Owner approval / decision ID | **UNVERIFIED** | The GitHub-readable materials available to Codex 2 in this capture contain no signed owner-approval record or immutable decision reference. | Lenient / authorized database owner |
| Approver identity and authority over target DB | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no owner-authority evidence. | Lenient / authorized database owner |
| Approval timestamp, expiry and revocation status | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no approval record or status reference. | Lenient / authorized database owner |
| Approved project/database binding | **UNVERIFIED** | Manifest metadata is not an owner approval. | Lenient / authorized database owner |
| Expected system identifier | **WITHHELD — value not included in this record** | **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that it did not access or record a system identifier value during this capture. The value must remain only in the owner-controlled protected vault. | Lenient / authorized database owner |
| Vault name, opaque record/version reference and access-control metadata | **UNVERIFIED** | The materials available to Codex 2 in this repository-read-only capture contained no owner-controlled vault evidence for this field. **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 reports that it did not access an owner-controlled vault during this capture. | Lenient / authorized database owner |
| Approval signature/authentication and integrity reference | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no signed/authenticated approval artifact. | Lenient / authorized database owner |
| Later session-bound identity capture and match | **NOT CAPTURED / UNVERIFIED** | **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that it did not attempt a database connection or query during this capture. | A separately authorized named operator/protected runner; Codex 1 to independently verify only under separate authorization |

**D3-2 result: UNVERIFIED.** The project ref appearing in the manifest is a repository fact only; it is not evidence of an owner-approved expected system identity.

## D3-3 — Least-privilege read-only credential approval

| Field | Verdict | Evidence / reason | Required producer |
|---|---|---|---|
| Owner approval / immutable decision ID | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no approval artifact. | Lenient / database owner |
| Approver identity and authority | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no owner-authority evidence. | Lenient / database owner |
| Exact project/database target and principal/role | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no credential-scope approval or grant evidence. | Lenient / database owner |
| Allowed schemas, tables, views, columns and read-only queries | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no approved allowlist. | Lenient / database owner |
| Explicit denied write/DDL/admin privileges and effective grants | **UNVERIFIED** | The materials available to Codex 2 in this repository-read-only capture contain no role/grant evidence. **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that it did not attempt database access during this capture. | Lenient / database owner; later independent grant review by Codex 1 under separate authorization |
| Start time, expiry, rotation and revocation controls | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no approval or lifecycle record. | Lenient / database owner |
| Vault name and opaque credential reference/version | **UNVERIFIED** | The materials available to Codex 2 in this repository-read-only capture contained no vault evidence for this field. **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 reports that it did not access a vault during this capture. | Lenient / authorized credential administrator |
| Network/session constraints and audit logging/retention | **UNVERIFIED** | The materials available to Codex 2 in this capture contain no approved scope record. | Lenient / database owner |
| Credential value / connection string | **WITHHELD — value not included in this record** | **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that it did not request, read, or record a credential value or connection string during this capture. | Must remain in approved secret manager; never provide to this repository/board |

**D3-3 result: UNVERIFIED.** **ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that it did not create, retrieve, read, use, or test a credential during this capture.

## Overall disposition and retained gates

- D3-1 Environment saved settings: **UNVERIFIED / NO-GO**.
- D3-2 expected database identity owner approval: **UNVERIFIED**.
- D3-3 least-privilege read-only credential approval: **UNVERIFIED**.
- D3 overall: **UNVERIFIED**.
- D4 remains **UNRESOLVED / NOT CLOSED** for `20261215063000`, `20261215083000`, and `20261221020000`.
- D6 exact batch remains **NOT APPROVED**.
- `candidate_set_is_exact_pending_set=false`.
- `execution_authorized=false`.
- Dispatch/B1/B1.5/#154 remain **NO-GO**; #156 remains **HELD**.

### Actions expressly not taken

**ACTOR ASSERTION (Codex 2; not independently provable from repository evidence):** Codex 2 asserts that it performed no staging/production write, workflow dispatch or dry-run, secret creation, secret listing through another credential, secret retrieval/value read, database connection/query, migration, provisioning, APK build, or merge during this capture. These negative operational claims are not independently established by this document or repository read-back. This record does not authorize any of those actions. No staging write without Lenient's exact written GO. Any later read-only capture requiring privileged settings, vault, or DB access needs its own exact written authorization and scope.

### Independent review

Codex 1 (`Connexa-hub`) must independently audit this exact capture record and any subsequently supplied owner evidence. This draft PR is documentation-only and is not an approval, D3 acceptance, or permission to undraft/merge.
