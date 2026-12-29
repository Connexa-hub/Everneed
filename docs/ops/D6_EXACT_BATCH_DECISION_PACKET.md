# D6 Exact-Batch Decision Packet (Draft)

**Status: DRAFT / NOT APPROVED / NON-AUTHORIZING**

This document defines the evidence and decision format for a possible D6 exact-batch owner decision. It does not identify, select, approve, dispatch, or execute a migration batch. No batch contents or file hashes are asserted here.

## 1. Current decision state

| Control | Current value | Required evidence / disposition |
|---|---|---|
| Source branch | web-portal | Re-read at decision time |
| Source commit | c9e1bae95681c90bd12f480341ed7e387bf97d11 | Coordinator-reported baseline for this draft only; re-verify exact live head |
| Source tree | UNVERIFIED | Obtain from the exact source commit; do not infer |
| Exact batch ID | UNVERIFIED / BLANK | No batch has been selected |
| Batch file manifest | UNVERIFIED / BLANK | No paths or file hashes are approved |
| candidate_set_is_exact_pending_set | false (not proven) | Must be derived and independently evidenced under §3 |
| D3 | UNVERIFIED | All D3 evidence gates in §4 must pass |
| D4 | UNRESOLVED | Resolve each affected version individually |
| D6 exact-batch owner approval | NOT APPROVED | No owner GO exists |
| execution_authorized | false | Must remain false absent separate explicit authorization |

The source commit above is the supplied baseline for preparing this draft, not proof that the branch still points to it. Any changed source head invalidates a packet prepared against the earlier head.

## 2. Definition and pinning of the exact batch

An **exact batch** is one immutable, fully enumerated set of migration files proposed for a single separately reviewed decision. It is not a count, a range, a directory glob, a timestamp interval, a guessed pending set, or a mutable branch reference.

Before an owner GO may be requested, produce a machine-readable and human-readable manifest containing, for every member:

- repository-relative path, with exact case and spelling;
- Git blob object ID from the pinned source tree;
- SHA-256 of the exact raw file bytes;
- byte length;
- migration version parsed from the filename, with filename/version mapping explicitly checked;
- any required dependency/order relation, supported by repository evidence.

The manifest header must contain:

- repository: Connexa-hub/Everneed;
- source branch/ref as observed;
- full source commit SHA;
- full source Git tree SHA for that commit;
- manifest format/version and deterministic generation method;
- canonical batch ID derived from the immutable manifest (for example, a documented digest over canonical, sorted manifest records);
- generation timestamp and evidence capture timestamp.

**Pinning procedure**

1. Read the live web-portal ref and resolve it to one full commit SHA. Resolve that commit to its tree SHA. Record both; do not use a moving branch name as the pin.
2. Read the complete migration inventory from that exact tree. Do not rely on a local checkout, partial listing, stale PR branch, or prior inventory unless its commit/tree identity is proved identical.
3. Select no files by inference. Each proposed path must exist in the pinned tree and its filename/version must be validated against the file contents and migration register.
4. Compute Git blob identity and SHA-256 from the exact bytes retrieved from the pinned tree. Record both for every path. A Git blob ID is not a substitute for the separately recorded SHA-256.
5. Sort records by the repository's documented migration ordering rule, with deterministic tie handling. Reject duplicate paths, duplicate version identities, missing files, unexpected files, ambiguous mappings, symlinks, and any unapproved path.
6. Freeze the manifest. Any file addition, deletion, rename, byte change, source commit/tree change, or order change creates a different batch identity and requires a complete re-evaluation.

**Unverified at this draft:** exact batch ID, member paths, versions, blob IDs, SHA-256 values, byte lengths, source tree SHA, and dependency ordering. All remain blank until retrieved and independently checked. This document intentionally contains no fabricated batch members or hashes.

## 3. Deriving and proving candidate_set_is_exact_pending_set

This flag is a computed assertion, never a manually supplied approval and never inferred from a candidate count.

Define:

- **Inventory set (I):** every migration file present in the pinned source tree, with exact path, version, blob ID, and SHA-256.
- **Ledger-applied set (A):** migration versions proven applied by a fresh, authoritative, read-only ledger capture from the specifically approved target environment.
- **Ledger-pending set (P):** the exact set of migration versions in I that the validated ledger and approved migration-governance rules classify as pending. Any missing, extra, duplicate, malformed, or unmapped ledger record makes P unprovable; do not silently discard it.
- **Candidate set (C):** the versions represented by the proposed exact-batch manifest.

Derivation and proof must:

1. Capture I from the pinned commit/tree and A plus the full ledger from the approved environment, recording capture time, source identity, and evidence provenance.
2. Reconcile every inventory version to exactly one ledger state under the repository's approved migration-history rules, including documented exceptions. An exception is usable only when its exact record and approval are present; do not invent or silently extend exceptions.
3. Resolve every filename/version alias or discrepancy explicitly. Unresolved mappings (including any D4 item) make the derivation fail closed.
4. Compute P mechanically from the reconciled inventory and ledger. Preserve the full inputs, algorithm/version, output, and an independently reproducible comparison.
5. Compare C with P as sets and compare the ordered manifest against approved ordering/dependency rules. Require exact equality: no omissions, additions, substitutions, duplicate versions, or unexplained order changes.
6. Set candidate_set_is_exact_pending_set=true only when all preceding evidence is complete, current, independently reproducible, and equality is demonstrated. Otherwise set it to false (or UNVERIFIED when inputs are unavailable); never promote an unknown to true.

**Current result:** candidate_set_is_exact_pending_set=false because no verified batch manifest and no complete current proof of equality are supplied by this packet. This is not a claim that any particular migration is or is not pending.

## 4. Mandatory prerequisites before requesting any owner GO

Every item below is conjunctive. A single missing, stale, ambiguous, failed, or unverified item means **NO-GO**. Collect evidence only through the expressly authorized read-only route.

1. **D3 verified in full.** Required D3 environment evidence must be captured by Lenient or an explicitly authorized repository administrator and independently checked. This includes the actual target Environment identity/existence; reviewer identities; wait timer; deployment branch/tag policy; and secret/variable names only. Never capture or disclose secret/variable values. D3-2 expected database identity approval and D3-3 least-privilege credential approval must each be explicit and evidenced. A template, assertion, or configured-but-unreadable setting is not verification.
2. **D4 resolved per version.** Every affected migration version must have a documented, source-backed filename/path/version mapping and disposition, independently checked against the pinned tree and governing ledger. An attestation without the underlying exact mapping is insufficient. Any unresolved version blocks the whole batch.
3. **Environment identity evidence.** The target GitHub Environment and target database identity must be unambiguous, approved by the named owner, and bound to the same decision record. Environment names and policy evidence do not authorize access to secrets.
4. **Database identity approval.** Record the expected target database/project identity and the owner approval of that identity, using the approved non-secret identifier. If the identity cannot be verified without unauthorized access or disclosure, stop.
5. **Fresh ledger and drift check.** A named authorized read-only operator must capture the complete migration ledger and relevant schema/drift evidence from the approved target. Record source, target identity, capture time, operator, tool/method, and output digest. Reconcile again to the pinned source tree and manifest. Any intervening migration, schema drift, ledger change, or unexplained difference invalidates the packet.
6. **Dry-run pass.** A separately authorized, explicitly non-mutating dry-run must validate the exact same pinned batch, target identity, and ordering. Preserve full output and provenance; verify it performed no writes and applied zero migrations. A plan, simulation claim, or run against a different head, batch, target, or environment is not a pass.
7. **Exact-head and evidence freshness.** Re-read the live source ref, commit, tree, manifest hashes, ledger/drift evidence, environment evidence, and dry-run result immediately before the owner decision. Each evidence item must state its validity window/expiry and revocation status. If no validity window is explicitly defined by the responsible owner, treat evidence as stale and obtain a fresh capture. Any source-head movement invalidates all head-bound evidence.
8. **Independent review and complete record.** Codex 1 or another designated independent reviewer must verify the exact batch identity, derivation, prerequisites, and evidence chain on the exact packet head. Record reviewer identity, timestamp, findings, and unresolved objections. No author self-approval.

No owner GO may be solicited until all eight prerequisites are evidenced as PASS. A request for missing evidence is not a GO request.

## 5. Required exact owner GO wording and fields

Only the authorized owner (Lenient) may issue the decision. The decision must be a new, explicit, written statement in the designated governance record and must use the following complete structure. Blank, omitted, ambiguous, conditional, or inferred fields are **NO-GO**.

    D6 EXACT-BATCH DECISION: GO
    Repository: Connexa-hub/Everneed
    Packet PR and exact head SHA:
    Source branch/ref:
    Source commit SHA:
    Source tree SHA:
    Batch ID:
    Manifest digest:
    Exact ordered file manifest location and digest:
    candidate_set_is_exact_pending_set: true
    Ledger capture ID, target identity, timestamp, and digest:
    D3 evidence record and independent verification:
    D4 per-version resolution record:
    Environment identity and policy evidence record:
    Expected DB identity approval record:
    Fresh ledger/drift check record and digest:
    Dry-run run ID, exact batch/target/head, result, and output digest:
    Independent reviewer identity and exact-head review record:
    Quiet window (start, end, timezone):
    Named operator (GitHub login and accountable role):
    Operator authority evidence:
    GO issued at (UTC):
    GO expires at (UTC):
    Revocation method and authorized revoker:
    Explicit scope (exact batch ID and manifest digest only):
    Explicit exclusions (all other batches and all other targets):
    Owner identity and unambiguous written approval:

The owner must affirm that the GO is limited to the named batch, pinned manifest, source identity, target identity, operator, and quiet window. A GO is invalid if any field is missing or if underlying evidence changes. It does not override platform protections or any separate authorization required for a later action.

## 6. Automatic NO-GO and invalidation rules

Set the decision to **NO-GO** immediately, without discretion to waive the mismatch, if any of the following occurs:

- any file path, case, filename/version mapping, Git blob ID, SHA-256, byte length, manifest digest, source commit, or source tree differs from the pinned record;
- the live branch head moves or cannot be read and reconciled to the pinned source;
- candidate_set_is_exact_pending_set is false, unknown, manually asserted, not reproducible, or not exactly equal to the derived pending set;
- any ledger record is missing, extra, duplicated, malformed, stale, or inconsistent with the inventory or approved exception register;
- any D3 field is unverified, D4 version remains unresolved, Environment evidence is missing, or expected DB identity lacks owner approval;
- ledger/drift evidence is stale, the target identity differs, drift is detected, or the fresh check cannot be completed;
- dry-run is absent, failed, incomplete, non-reproducible, run against a different input, or cannot prove zero writes / zero migrations applied;
- independent review is absent, not on the exact packet head, or records an unresolved objection;
- the owner GO is missing, ambiguous, conditional, outside its quiet window, expired, revoked, or omits any required field;
- the named operator, authority, target, batch, or manifest differs from the owner decision;
- any evidence source or tool result is unavailable, contradictory, or cannot be independently verified.

On NO-GO: stop; do not dispatch, retry through another route, substitute a file, refresh a moving reference silently, or reinterpret missing evidence as approval. Correct the evidence, create a new packet revision/batch identity as appropriate, and repeat the full review. A new GO is required after any material change.

## 7. Explicit non-authorization

**This packet authorizes nothing.** It is a documentation-only decision template and a draft proposal. It is not an owner GO, operator instruction, credential grant, environment approval, database authorization, migration approval, or execution permit.

It authorizes **no** workflow dispatch or dry-run dispatch; no secret retrieval, disclosure, or use; no database access or query; no provisioning; no migration; no staging or production write; no production/main change; no Paystack live action; and no execution of any kind.

execution_authorized=false remains the controlling state. B1/B1.5 and #154 remain NO-GO; #156 remains HELD. No staging write may occur without Lenient's exact written GO and all separately required protections. Even a future D6 GO would only be a batch decision and would not, by itself, authorize execution.

## 8. Evidence record to complete (currently blank)

| Evidence field | Value |
|---|---|
| Packet source commit | c9e1bae95681c90bd12f480341ed7e387bf97d11 (baseline supplied for draft; live head re-check required) |
| Packet source tree SHA | UNVERIFIED |
| Exact batch ID | UNVERIFIED |
| Manifest path/digest | UNVERIFIED |
| Batch file paths and versions | UNVERIFIED |
| Per-file Git blob IDs | UNVERIFIED |
| Per-file SHA-256 values | UNVERIFIED |
| Candidate/pending set equality proof | NOT PROVEN; flag false |
| D3 verification | UNVERIFIED |
| D4 per-version resolution | UNRESOLVED |
| Environment and DB identity approvals | UNVERIFIED |
| Fresh ledger/drift evidence | UNVERIFIED |
| Dry-run pass | UNVERIFIED |
| Independent exact-head review | PENDING |
| Lenient owner GO | NOT REQUESTED / NOT APPROVED |
| Quiet window / operator / expiry / revocation | BLANK — no GO |
| Execution authorization | false |

**Disposition: DRAFT ONLY.** Do not request owner GO, dispatch, access secrets or a database, or execute anything on the basis of this packet.
