# B1/B1.5 Authorization and Evidence Protocol Specification

**Status:** Design specification only. Not an implementation, authorization, operational runbook, or evidence acceptance.

## 1. Immutable design baseline and scope

This specification is bound to:

- Repository: `Connexa-hub/Everneed`
- Branch context: `web-portal`
- Commit: `732ef33a664ee524b274eabdd6193772e25b8a75`
- Root tree: `27bc186df96a50aad545f91ffcf65ba189d70a17`
- Owner decision: Lenient's D2 approval, issue #45 comment `8160754605`.

If either the commit or root-tree SHA differs before implementation, stop. Obtain a new written Lenient approval or an explicit written rebind to the new pair. Branch-name continuity is not a substitute for the exact pair.

This file specifies a future offline evidence verifier and the authorization boundary. It does not implement the verifier, alter workflows, change permissions, collect evidence, provision resources, access secrets or databases, dispatch jobs, apply migrations, write staging/production, or authorize merge or execution.

## 2. Security objectives and trust boundaries

The system must distinguish these claims; none implies the next:

1. **Repository inventory:** exact source files and bytes at a pinned Git commit/tree.
2. **Evidence authenticity:** artifacts were produced by an approved issuer, are intact, fresh, correctly scoped, and not revoked or replayed.
3. **Ledger completeness:** a complete session-bound raw ledger from the independently identified target database was captured.
4. **Reconciliation:** the complete timestamped source inventory and complete ledger reconcile bidirectionally, with the legacy inventory handled separately.
5. **Owner disposition:** Lenient has signed an exact, current decision for each disputed version and the exact pending set.
6. **Execution authorization:** a separate one-use, exact-scope owner GO is valid at the protected execution boundary.
7. **Execution result:** the named operator/workflow performed only the authorized operation and independent postflight evidence proves the result.

A pass at stages 1–5 is evidence validation only. It must never set `execution_authorized`, dispatch a workflow, read a secret, connect to a database, or apply a migration.

Assume the collector, runner process and host, build, local files, environment variables, clock, network, API responses, supplied metadata and caller are compromised. The verifier, trust roots, owner authorization authority, independent source services and final execution fence must be separate trust domains.

## 3. Closed evidence envelope

Every evidence artifact must use a versioned, closed schema. Required fields:

- immutable locator type and identifier, resolving only through a configured allowlisted evidence store/API;
- artifact type, schema identifier and schema version;
- repository, exact commit, root tree, path, Git blob identity, environment and target scope as applicable;
- exact subject/version and evidence purpose;
- issuer's immutable numeric identity, signing-key identifier, authority scope and provenance chain;
- issued-at, expiry, capture timestamp and freshness policy;
- unique package identifier and cryptographically random one-use nonce;
- canonical digest algorithm and digest value;
- signature algorithm, signature bytes and signed-payload canonicalization version;
- revocation/status reference and evidence-chain linkage.

Reject missing, unknown, duplicate, malformed or unsupported fields. Unknown fields must not be silently ignored. Reject duplicate JSON object keys before ordinary JSON parsing; ordinary `JSON.parse` last-key-wins behavior is not acceptable.

## 4. Immutable resolution and byte binding

Resolve locators only through allowlisted immutable storage/API identifiers. Reject arbitrary URLs, redirects, unapproved hosts, mutable branch/tag references, ambiguous lookups, path traversal, symlinks, normalization aliases and unsupported locator forms.

Fetch exact immutable bytes and enforce explicit size limits before parsing. Recompute digests locally over the exact fetched bytes using the declared algorithm. Never trust a caller-provided digest or `verified` / `complete` boolean.

For repository source records, bind the full chain:

`repository → commit → root tree → canonical path → Git blob SHA-1 → exact source bytes → SHA-256 → parsed filename/version/name`.

Canonical paths are repository-relative POSIX paths with normalized separators and Unicode NFC. Reject absolute paths, `.` and `..` segments, symlink aliases, duplicate canonical paths and normalization collisions. Byte-identical files at distinct canonical paths remain separate records.

## 5. Signature, issuer and trust-root validation

Verify signatures cryptographically against independently pinned trust roots. Trust roots and signer registry must be provisioned out-of-band through a separately approved trust-management process; they must not be accepted from the evidence package or caller. Bind each signing key to an immutable numeric issuer identity, permitted artifact types, repository/environment/target scope, authority and validity interval.

Reject unknown or unpinned keys, unsupported algorithms, malformed signatures, wrong issuer/authority, key expiry/revocation, invalid chain, wrong scope, future-issued or expired artifacts, and signatures over a different payload. Usernames, display names, issue URLs, unsigned JSON and caller-supplied flags are not proof of identity or authority.

If trust-root material, signer authority, revocation state or clock confidence is unavailable or ambiguous, fail closed. Do not invent keys, identities, algorithms, time tolerances or owner authority.

## 6. Source inventory and legacy/unversioned SQL

The source inventory is complete only when every tracked SQL migration source in the pinned migration directory is represented, with exact repository/commit/tree/path, Git blob SHA-1, canonical SHA-256, byte length, classification and inventory provenance.

Timestamp-versioned files require a canonical 14-digit version, canonical filename/path and unique version/path/name. The 37 legacy/unversioned SQL files are a separate class; never omit them, invent versions, or force them into timestamped migration reconciliation.

Legacy records use a closed `legacy_unversioned_sql` class, exact path/blob/digests/length, classification reason and inventory provenance. Their migration version and ledger identity are null/not applicable unless a separately authenticated and owner-approved mapping establishes a specific identity. All legacy records count toward inventory cardinality, digest coverage, path uniqueness, duplicate-content reporting and omission/orphan accounting; they do not enter the timestamped pending set by default.

Byte-identical legacy files at distinct canonical paths are retained as separate records. Emit non-fatal `DUPLICATE_CONTENT_DISTINCT_PATHS` grouped by `(canonical_sha256, byte_length)`, listing every path. Do not collapse records or infer aliases, migration identity or ledger matches from content equality. Duplicate canonical paths, path aliases, symlinks and normalization collisions are hard failures.

## 7. Complete raw-ledger capture

A raw-ledger attestation must bind the exact Supabase project reference **and** independently captured PostgreSQL system identifier, actual session principal, query/version, snapshot/transaction boundary, capture timestamp, complete pagination, row count and digest.

The capture must include every raw `schema_migrations` row and all native fields, including native checksum and statement payload. Reject partial pages, truncation, duplicate rows, conflicting checksums, mismatched project/system/session, stale or inconsistent snapshots, and any completeness claim not independently supported by the captured bytes and pagination evidence.

An 82-row version/name projection is not a complete ledger. Project metadata alone is not session identity. A capture digest is not the database's native migration checksum.

## 8. Disputed-version evidence and owner disposition

The versions `20261215063000`, `20261215083000` and `20261221020000` remain unresolved unless each has its own complete authenticated evidence binding.

For each version require exact source filename and commit/tree/blob/SHA-256, or authoritative proof of source absence; complete raw-ledger export plus exact raw row, or proof of absence from that complete export; and a signed Lenient disposition. The signed decision must bind repository, target/environment, exact version, closed disposition enum, source/ledger/evidence digests, decision ID, issue context, expiry and revocation.

Permitted dispositions must be explicitly enumerated in the implemented schema (including source-backed migration, ledger-only historical row and invalid/stale reference). A ledger-only or invalid disposition requires complete authenticated ledger evidence and authoritative proof-of-absence universe. No semantic supersession by timestamp proximity, filename guess, lexical order or content similarity. One version's evidence cannot be reused for another.

## 9. Bidirectional reconciliation and exact pending set

Reconcile one-to-one: unique timestamped source version/path/name; unique ledger version; exact approved native checksum column, algorithm, scope and normalization; exact statement payload canonicalization and byte parity; no missing, duplicate, orphan, unknown or cross-version evidence.

Keep the legacy inventory separate and complete. Derive the ordered pending set only as the exact timestamped source inventory minus the complete authenticated raw ledger, after disputed-version resolution and owner approval. Bind the result to the exact repository/commit/tree, inventory digest, ledger digest, manifest digest, ordered versions, and Lenient's signed decision.

No caller-set boolean, hand-entered list, five candidate rows, partial ledger or unsigned reference can establish the exact pending set.

## 10. Replay, freshness, revocation and concurrency

Use a durable one-use package/nonce registry. The consume operation must be linearizable: concurrent duplicate submissions have exactly one winner. Reject replay, cross-repository/environment replay, changed payload under a reused ID, stale/future/expired evidence, revoked key/decision and retry after consumption.

Specify atomic ordering for evidence acceptance and revocation. A revocation intent must become visible in the same serialization domain before the source acknowledges pending revocation. If revocation, trust service, registry, clock, network, or durable storage is unavailable, remain fail-closed. Do not invent numeric clock tolerances; they require explicit owner-approved policy and independent clock-health evidence.

## 11. Machine-readable result and execution separation

The verifier returns a deterministic report with closed status and machine-readable rejection codes. It must not echo secrets, connection strings or sensitive payloads. Evidence validation can produce only `EVIDENCE_VALIDATED_ONLY`; it cannot create an execution permit.

Execution remains a separate future authorization boundary. It must require a signed, exact-scope, one-use Lenient GO bound to target/project and DB system identity, exact commit/tree, manifest/source digests, exact ordered pending set, workflow/job identity, named operator/session, bounded quiet window/expiry, witnesses, backup/restore evidence and postflight conditions. This specification does not implement or grant that authorization.

## 12. Required adversarial and positive-control tests

Tests must be deterministic, offline and incapable of network, secret, DB, dispatch or migration operations. Include at least:

- forged non-empty placeholders, whitespace, fake/missing locators, arbitrary URLs, redirects, mutable refs, wrong host, traversal and symlink aliases;
- digest mismatch, changed bytes under same locator, wrong commit/tree/blob/path/version/name, abbreviated/malformed hashes and incorrect canonicalization;
- unsigned/forged signatures, unknown/unpinned/revoked/expired keys, wrong issuer/authority, unsupported algorithms, wrong-payload signatures, malformed envelopes, duplicate JSON keys, unknown fields and size/truncation;
- wrong source repo/head/tree, count mismatch, duplicate/omitted/orphan files, wrong timestamp/legacy classification and normalization collisions;
- missing/truncated ledger pages, false row count, duplicate/conflicting rows, absent native checksum, checksum or statement-byte mismatch, wrong project/system/session and stale snapshot;
- disputed-version cross-substitution, missing version, reused row/decision, unapproved disposition, and ledger-only/invalid disposition without authenticated proof-of-absence;
- forged/wrong-scope/expired/revoked owner approval or edited-after-signature decision;
- nonce replay, cross-environment replay, concurrent duplicate consume (one winner), changed payload under same ID, stale/future evidence and retry after consume;
- trust/revocation service outage, clock uncertainty, verifier crash, partial fetch/parse and mutation/revocation race;
- positive authenticated fixtures that pass evidence validation only and assert that `execution_authorized` remains false and no secret, DB, dispatch or migration operation is invoked;
- legacy positive fixture and duplicate-content positive fixture: two byte-identical distinct paths both count independently and emit exactly one non-fatal duplicate-content finding; neither enters timestamped pending set.

A test that merely supplies a non-empty reference string or caller-controlled `verified: true` is a shape test, not an authentication test.

## 13. Implementation and operational gates

Any future implementation requires a separate explicit owner authorization listing exact changed paths and base commit/tree. Trust-root provisioning and signer enrollment require separate owner approval and must never be smuggled into verifier code or fixtures. The verifier must default to rejection when no independently pinned trust roots are configured.

Implementation tests must prove no network/DB/secret/dispatch access. Exact-head CI, clean non-draft PR and independent formal approval by an identity different from the author are required before merge. Muse must confirm stack order and exact-head checks immediately before merge. This D2 document approval is not implementation, merge, Environment-policy acceptance, D6 authorization or permission to perform any staging/production operation.

## 14. Current known state (not upgraded by this specification)

- The three disputed versions remain unresolved.
- The current 82-row projection is not a complete raw ledger.
- Native checksum and statement-payload semantics remain unverified.
- Environment policy remains unverified until a sanitized, accepted evidence package exists.
- The exact pending set remains unproven; manifest `candidate_set_is_exact_pending_set` remains false and `execution_authorized` remains false.
- B1/B1.5 execution and dispatch remain NO-GO. D6 is not approved.
