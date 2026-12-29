# B1/B1.5 Evidence Authority and Completeness Implementation Notes

**Status:** fail-closed implementation contract; not an authorization, runbook, owner disposition, or D6 approval.

## Binding and precedence
This implementation is subordinate to D2's approved design at `docs/ops/B1_B15_AUTHORIZATION_EVIDENCE_PROTOCOL_SPEC.md`. It does not amend, replace, reinterpret, or rebind that document. The implementation baseline remains repository `Connexa-hub/Everneed`, source commit `732ef33a664ee524b274eabdd6193772e25b8a75`, root tree `27bc186df96a50aad545f91ffcf65ba189d70a17`. Any different source commit/tree requires a separate written Lenient rebind. This file is an implementation companion only.

## Authority separation
No publisher, signing identity, numeric issuer ID, signing key, key-enrollment authority, revocation authority, or trust service is configured by this change. No such identity or key is inferred from GitHub usernames, commit authors, bot accounts, issue comments, workflow identities, or test fixtures. The production pinned trust-root registry remains empty and caller-supplied trust roots are ignored. Evidence verification therefore remains NO-GO.

A future trust enrollment is a separate owner-controlled process. It must identify the immutable issuer, key ID, public key, permitted artifact types and exact scopes, validity interval, revocation source, key custody, rotation, compromise response, and independent evidence proving enrollment. This implementation does not perform enrollment or select the trust source.

## Manifest completeness
The manifest validator applies the D2 evidence classes and cardinalities as a closed implementation check: one source inventory; one complete raw-ledger capture; one Environment attestation; one exact pending-set derivation; three per-version source-evidence records; three per-version ledger-evidence records; three per-version Lenient disposition records; and one owner authorization record. The three disputed versions are exactly `20261215063000`, `20261215083000`, and `20261221020000`. Each per-version artifact must bind exactly one of those versions. This cardinality check proves only structural completeness; it does not authenticate issuers, prove the underlying evidence, resolve a disputed version, accept Environment policy, or authorize execution.

Manifest publication requires an explicitly supplied publisher adapter and signature operation. No default publisher exists. A locally generated or unsigned manifest is never trusted by the verifier. An absent publisher fails closed.

## Durable replay and revocation state
No durable backend, database, KV service, Actions cache, file store, or provisioning target is selected or configured. The state-store module is an adapter contract only. Its default state is UNCONFIGURED and all consume/revocation operations fail closed. Adapter capability labels and returned receipt bytes are not independently authenticated by this module; a receipt is explicitly returned as BACKEND_RECEIPT_UNVERIFIED. The included in-memory adapters are unit-test doubles only, not evidence of durability, cross-run atomicity, or an approved backend. A future adapter must independently demonstrate cross-run durability, linearizable one-use compare-and-set, authenticated monotonic revocation snapshots, serialization between revocation and consumption, retention, recovery, and non-production concurrency tests. In-memory maps, local files, caches, process locks, and unauthenticated booleans are not accepted substitutes.

## Exact-byte source inventory
The v2 inventory is split into timestamp-versioned and legacy/unversioned SQL classes. The verifier checks the exact pinned commit-to-root-tree relationship, enumerates every tracked SQL file under `supabase/migrations`, compares exact path cardinality, rejects symlink/non-blob entries and omissions/orphans, and recomputes Git blob SHA-1, raw-byte SHA-256, and byte length from local exact bytes. Filename/version/name and legacy classification are checked. Identical content at distinct paths remains separate and is reported across both classes. Legacy records do not enter the timestamped pending set.

The pinned Git objects and files must be locally available. If not, verification fails closed; no branch-name substitution, current-file guess, or network fallback is performed.

## Parser and CLI
All JSON input consumed by the gate is scanned for duplicate object keys before JSON.parse. The CLI accepts v2 inventory and reconciles timestamped records with the raw ledger; legacy rows remain counted and separately reported, never assigned synthetic versions. Existing v1 fixtures may remain usable only in isolated unit tests; the operational CLI must receive v2 evidence and exact pinned tree objects.

## Result and operational boundary
The strongest possible successful result in this scope is evidence validation/reconciliation only. This code does not read secrets, connect to a database, dispatch workflows, provision services, write staging or production, apply migrations, set `execution_authorized` true, or create an execution permit. D3 remains UNVERIFIED; D4 remains UNRESOLVED; D6 remains NOT APPROVED. #154 remains NO-GO and #156 remains HELD.
