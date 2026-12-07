# Current coordination checkpoint — 7 Dec 2026

> **Authoritative integration status.** Older dated rows below are historical unless explicitly confirmed here. Every contributor updates the board and affected canonical docs at each meaningful transition.

- **#91 B1.5:** MERGED at `3672dac4a61000b4011fd3d4cb186b5ec8896d8b` from exact reviewed head `3f3d2fb46133301f5f5428791fbb1ef6af6ba4b0`; Codex 2 formal approval `6143250962` and required CI are exact-head. Migration remains NOT applied; no provisioning or role grants.
- **#100 TEAM_BOARD correction:** MERGED at `c55ca45198953abaf9f9b793234750829dbb5bb0` from exact head `dba538ad21a0613df912b15fcbc1a74a16d83d91`; fresh Codex 2 formal approval `6143365872`, exact-head required CI green. Docs-only; no staging action.
- **#102 coordination update:** MERGED at `d6cfa196dcf8ab39a24d3fabe88cc557bea11680` from exact head `e33145730daf6b42d5414ddbaa7f73dad5d7eea4`; Codex 2 formal approval `6143434786`, exact-head Install and test, Database tests and Cloudflare Pages passed. The eight-file docs-only update establishes equal full-stack Codex 1/2 scope, contributor-owned documentation sync and formal review identity rules.
- **#103 migration recovery — live integration checkpoint (7 Dec):** PR #103 branch `codex1/staging-migration-history-recovery-20261202`; code-bearing exact head `655151e2b6cff33aa8029a3582928ffc05dfe96d`; base `web-portal` `d2d89dc1d4809db7f16c0c3bcbe691088b8a3e48` (107 ahead / 0 behind at that code commit). Subsequent branch commits only synchronize the canonical docs. The 88-file manifest exactly matches the migration directory and replay order. All 26 provenance rows have unique versions and matching canonical filenames; 23 source bodies are exact, two differ only by final newline, and PAY-01 executable SQL matches after comment/transaction-wrapper normalization. CI verifies all 26 source Git blob fingerprints and all 26 replayed version/name identities. All 24 restored domain tests are wired, as are original policy tests 019–023 and payment lifecycle test 026. Exact-head Build `47772193374` PASS (Install/test and Database tests; APK skipped by policy); Migration files `47772193356` PASS. The Database job completed clean local replay and all SQL regression steps successfully. Six original review threads and the separate CX-04 privileged ACL gate remain open. #103 is NOT merge-ready; no staging/production operation.
- **Migration order:** restore 26 applied identities in exact ledger order; retain the four pre-existing repository-only pending migrations; include proposed CX-04 follow-up `20261129090000` after restored baseline `20261127110139`; include merged B1.5 `20261129140000` after B1. Keep unrelated store-pause feature migration out of #103.
- **Staging and production:** no migration apply, workflow dispatch, provisioning, role grants, fixture/order/stock/payment writes or production actions. `main` and production remain owner-controlled.
- **Next owners:** Codex 1 owns #103 migration-source provenance, replay manifest, regression-test wiring and clean-replay CI. Codex 2 coordinates #103 integration and owns the separate #112/#124/#132 lanes; Codex 1 must not edit or duplicate those reviews. Claude 10 owns/coordinates the buyer storefront `variant_id` delivery. Finance/variant corrective source PRs remain separate until the coordinator defines a safe combined integration sequence. #91, #100 and #102 are complete. CX-04 privileged execution remains owner-authorized only.

## Current migration recovery checkpoint — 7 Dec 2026

> This is a source-restoration PR, not a staging apply. Exact-head CI passes, but six review findings and the CX-04 privileged ACL decision block merge.

- **Owner:** Codex 1 (source recovery, replay and regression-test integrity); Codex 2 (integration/coordination). **PR:** #103. **Branch:** `codex1/staging-migration-history-recovery-20261202`. **Exact reviewed code head:** `655151e2b6cff33aa8029a3582928ffc05dfe96d`; later commits are docs-only. **Base:** `web-portal` at `d2d89dc1d4809db7f16c0c3bcbe691088b8a3e48`; 107 ahead / 0 behind.
- **26 canonical migration files restored** using exact applied staging ledger version/name identities: 20 from PR #32, 2 from #69, 1 from #75, 3 from #76.
- **Manifest:** 88 expected migration files: 60 prior files + 26 restored applied sources + proposed CX-04 follow-up + merged B1.5. B1.5 and the CX-04 follow-up are NOT staging-applied.
- **Tests/replay:** 24 restored domain-named SQL tests + FIN-02A concurrency are wired; original regional policy tests 019–023 and payment schema test 026 are now invoked and pass, alongside 035, 039 and 059. CI checks all 26 restored source Git blob fingerprints and all 26 replayed version/name identities. Exact-head Build `47772193374` and Migration files `47772193356` both pass; Database job includes clean local replay and the full SQL suite. Six original review findings and CX-04 privileged ACL remain blockers.
- **CX-04 residual:** postgres defaults and current-table MAINTAIN are addressed by the proposed follow-up, but 16 supabase_admin client default ACL entries remain because postgres is not a member of that superuser role. Keep this as an owner decision.
- **Safety:** no staging SQL executed, no migration applied, no workflow dispatched, no role grants/provisioning, no data writes and no production action.

## B1.5 staging execution handoff — prepared, NOT authorized/executed

- **Environment verified read-only:** `Everneed-staging` ref `vjiadqygpyebpisxslbx`, ACTIVE_HEALTHY. Ledger currently ends at `20261128060724_admin_order_directory_indexes`. Pending sequence: `20261123030000_official_store_public_visibility` → `20261123040000_authenticated_rpc_acl_final_hardening` → `20261123050000_restrict_seller_catalog_rpcs` → `20261129070000_universal_access_catalog_and_my_access` (B1) → `20261129090000_cx04_public_table_default_privilege_hardening` (proposed CX-04) → `20261129140000_universal_access_qa_provisioning_b15` (B1.5). The 26 restored source identities are already recorded in the ledger and must not be replayed as new applications.
- **Preflight facts:** 12 Auth users and 12 linked profiles; all four fixed B1.5 allowlisted QA identities exist. B1 tables, B1.5 audit table, `my_access()` and provisioner are absent. `postgres` is not a member of `supabase_admin`; current `supabase_admin` public-table default ACL has 8 entries each for `anon`, `authenticated` and `service_role` (24 exploded grantee/privilege entries total; the 16 anon/authenticated entries remain the documented client privilege gap). No role grants performed.
- **Prerequisites:** after owner approval, verify the three Nov-23 prerequisite migrations' exact manifest identity/order and clean replay; apply B1 and confirm fixed role templates/permission catalogue/assignment schema and `my_access()`; settle CX-04 disposition without role grants; apply B1.5 and confirm immutable audit table, private audit context, service-role-only provisioner ACL and fixed identity allowlist. Check four QA users remain the exact staging identities; never create, rename, delete or substitute them.
- **Authorized test sequence (only after explicit approval):** invoke the fixed provisioner once through its service-role path; assert expected idempotent assignment count/expiry; verify role assignments and audit rows; verify `my_access()` returns intended scopes; negative tests for anon/authenticated execute, caller-supplied identity/role/scope, unauthorized assignment mutation, cross-scope access and expired grants; rerun test 059 and full Database CI. Capture project ref, migration ledger before/after, workflow run IDs, provisioner result, assignment/audit counts, `my_access()` redacted assertions and negative-test results. Do not paste credentials or user identifiers into evidence.
- **Rollback/stop:** stop on any project-ref mismatch, unexpected ledger entry, missing/duplicate QA identity, role-template mismatch, ACL drift, non-idempotent provision result, unexpected audit actor, failed negative test or any production/main target. Do not manually delete audit rows or reverse role grants ad hoc. Use a reviewed compensating migration/authorized rollback plan; pause and escalate on partial application or failed transactional migration. No rollback SQL should be improvised during execution.
- **Current status:** HANDOFF PREPARED; staging migrations NOT applied; provisioner NOT invoked; zero grants/writes; owner authorization still required for each migration-apply/provisioning action.

---

# Team board:---

# Team board: Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Current checkpoint: 7 Dec 2026 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for claims, reviewers, decisions and merge SHAs. Find your row, do **Now**, then **Next**. Backend asks live in `docs/WORKFLOW/CODEX_REQUESTS.md`. Operating rules are in `AI_PROTOCOL.md`.

## Who does what
| Contributor | Role |
|---|---|
| Claude 10 | Master planner and coordinator. Reviews and merges frontend, docs and CI PRs. Reviews Codex PRs for frontend fit and integration. Assigns work. Does not write SQL |
| **Codex 1** | Equal full-stack contributor/integrator with Codex 2. Own #103 canonical source recovery, exact ledger fingerprints, 88-file manifest, domain test numbering and clean-replay CI; keep DB_CONTRACT/board/tracker synchronized. No staging writes. |
| **Codex 2** | Equal full-stack contributor and integrator. #91, #100 and #102 merged; independently review #103's SQL/source recovery and CX-04 ACL disposition on final exact head, then coordinate the next merge. No staging writes. |
| Claude 1-9 | Frontend specialists (lanes below). May read the backend, never change `supabase/` |

## Review and merge rules (the model in force)
1. **Author never merges or approves their own PR.** Every PR needs a reviewer who is a different contributor. The reviewer writes `Reviewed by: <name>` in a PR comment.
2. **Who reviews whom.** Claude 1-9 PRs: Claude 10 or Codex 2. Codex 1 PRs: Codex 2, plus a Claude 10 frontend-fit check where the UI reads it. Codex 2 PRs: Codex 1 for backend, Claude 10 otherwise. Claude 10 PRs: Codex 2.
3. **Merge conditions:** required checks green on the *current* head ("Install and test", "Database tests"), branch up to date with `web-portal`, no blocking review thread, PR description matches the diff, and for migrations the line `Applied to staging: YES/NO — version(s)`.
4. **One merge at a time.** The integrator posts `Merging #N` on the PR, merges, then updates the next branch. GitHub's up-to-date rule also forces this.
5. **Migrations:** one named backend owner per PR and a different reviewer. Versions are assigned from the register below. Staging apply/write requires explicit owner authorization and the authorized manual staging workflow dispatch; merge/reviewer/CI alone is not permission. Production, `main`, releases and deployments are owner-controlled.
6. **Record every merge here** (PR, merge SHA, reviewer) so decisions survive lost context.
7. **Formal identity gate:** GitHub cannot accept an independent formal approval from an agent using the same `Connexa-hub` identity that authored the PR. Technical review comments do not satisfy formal approval. Require a different GitHub identity on the exact current head, or an explicit owner-approved reviewer/policy change. Never carry an approval forward to a new head without checking the intervening diff. Owner follow-up: give each integrator its own GitHub identity.

## Rules for every builder
1. Read `AI_PROTOCOL.md`, `PROJECT_STANDARD_AND_ROADMAP.md`, `TEAM_BOARD.md`, `WEBSITE_TRACKER.md` and your task's contract before coding. Re-read the live checkpoint before each handoff.
2. Work on your own branch. Merge latest `web-portal` into it before opening or updating a PR (no force-push). Never push to `web-portal` or `main`.
3. Staging only. No secrets or test passwords in code, commits, logs, screenshots or PR text. The owner gives credentials to your session privately.
4. Frontend agents do not edit `supabase/`, RLS, RPCs, payment or finance logic. Missing backend means a BACKEND REQUEST to Claude 10 (who routes it to Codex 1 or Codex 2). No fake balances, metrics, permissions or payment states. Mocks are labelled MOCK.
5. Do not edit files another agent owns. New pages go in new files loaded lazily through `ds-lazy.js`. Eager bundle budget is 225 KB gzipped; CI fails above it.
6. Report only tests that really ran. UI changes need 360 px and desktop screenshots. Update your own row here and the tracker where applicable; update canonical contracts when behavior/schema changes. Every contributor owns their own documentation/board synchronization.
7. PR description must match the diff. Hand off with: task ID, branch, head SHA, files, tests and results, screenshots, limitations, backend dependencies, ready YES/NO.

**File ownership:** `admin.js`, `ds-admin.js` routing/nav = Claude 4. `workspace.js`, `ds-seller.js`, `ds-editor.js` = Claude 1. `shared/supa.js`, `shared/config.js`, `ds-app.js`, `ds-access.js`, `appshell.js`, `android/`, native auth = Claude 2. Root `js/` shopper app = Claude 3. Backend `supabase/` = Codex 1 and Codex 2.

## Merged (PR, merge SHA)
#48 S23 photo upload `bdc5263` · #53 QA-01 `6f139f6` · #46 CI merge_group `91c9e92` · #60 Codex requests `33c761d` · #64 board `5840ed3` · #72 QA-02 `2f439fa` · #44 seller bundle `b23d8b6` · #54 store settings `26697e7` · #71 access adapter `f86c855` · #82 QA-03 `f9fab03` · #78 notifications `f24730f` · #83 password recovery `e9abf09` · **#49 B1 universal access `178f8e6`** · #50 FIN-02 contract `48b9b1d` · **#97 owner-authorized disposable staging QA credentials file `cc08c7d`** · **#91 B1.5 audited staging QA access provisioning `3672dac`** · **#100 TEAM_BOARD reconciliation `c55ca45`**

## Migration and test register

### Staging-applied facts (read-only evidence; do not treat PR-open as pending application)
- **Staging migration head:** `20261128060724_admin_order_directory_indexes` (reported by the current migration-history audit).
- **PAY-01:** `20261128053053`, test 040; PR #75 describes it as applied to staging. Full replay/CI and positive provider settlement E2E still remain.
- **PAY-02:** `20261128060205`, `20261128060320`, `20261128060724`, test 041; PR #76 reports these applied and smoke-checked. The old PR test filename is now domain-prefixed in #103 (`admin_order_directory_rpc_checks.sql`).
- **Test ordinal reconciliation:** PAY-01 = 040; PAY-02 = 041; CX-04 = 042; R24/R25 = 043. The #69 body/older comment that called R24/R25 test 041 was stale. #103 uses domain-prefixed test filenames and invokes them explicitly; do not recreate colliding `040`/`041`/`042`/`043` filenames.
- **26 applied ledger source mappings verified and restored in PR #103:** 20 sources from #32 `feature/variant-checkout`; 2 from #69; 1 from #75; 3 from #76. 23 SQL bodies match byte-for-byte; CX-04/CX-01 differ only by final newline; PAY-01 executable SQL matches after stripping comments and the outer transaction wrapper. Canonical filenames, domain-prefixed tests, 88-file manifest and post-#102 exact-head clean replay are complete; this docs-only status refresh requires a fresh exact-head CI run. No staging apply.
- The current staging head/version list above is historical evidence only; it is not authorization for new writes.

### Repository / PR state (pending integration; versions and test labels may require reconciliation)
| Work | PR / state | Migration / tests | Notes |
|---|---|---|---|
| B1 Universal Access | #49 merged | `20261129070000_universal_access_catalog_and_my_access`; test 039 | Pending staging apply; introspection only, not authorization |
| R24/R25 store pause/unique name | #69 open, non-mergeable | proposed `20261129080000`; test 043 | Intentionally excluded from #103; remains a separate feature PR and must be reconciled on its own fresh base |
| CX-04 public default-ACL follow-up | #69 historical migration proposal / #112 privileged preparation | proposed `20261129090000`; test 042 attribution | Migration only handles privileges executable by its authorized migration role; 16 `supabase_admin` client defaults remain and require separate authorized privileged remediation/postflight |
| CX-16 moderation | #86 open draft | proposed `20261129100000`; test 044 | Restamp/stack and CI/review pending |
| PAY-01B shared core guard | #87 open draft | `20261129110000_payment_core_manual_bank_guard.sql`; test 045 | Stacked on #75; not staging-applied; P1 search_path review issue must be resolved |
| CX-17 variant-options schema | #88 merged into #87 branch | migration pending; test 058 | Not staging-applied; reconcile wider variant migration (#32) history |
| B1.5 audited QA provisioning | #91 merged to `web-portal` at `3672dac4`; migration NOT applied | `20261129140000_universal_access_qa_provisioning_b15.sql`; test 059 | Codex 2 formal approval is on exact merged head `3f3d2fb...`; #96 remediation integrated. No provisioning or staging apply. |
| CX-12 database test audit | #93 open draft | tests 019–023, 026, 035 | #103 now wires 019–023 and 026 plus 035 in its clean-replay CI; avoid duplicate test implementations and reconcile #93 against this canonical coverage |
| CX-12 CI consolidation | #94 open draft, stacked on #91 | tests 019–023, 026, 035 | #103 now invokes these legacy suites; compare before adding duplicate CI steps or duplicate SQL assertions |

**Reconciliation gate:** migration source filenames, staging history, replay manifest, CI test wiring, DB_CONTRACT and PR stack must be checked together before sequencing/merging migration work. Do not infer “applied” from a PR description or branch label. Keep historical staging facts separate from repository PR status and pending restamps. No staging apply/write without owner authorization and manual workflow dispatch.

## Backend status
| ID | Status |
|---|---|
| CX-01 fixtures | Done on staging (10 orders, hub states, 22 ledger rows, 1 dispute). Doc and bug fixes in #62 (waits on #69/#61) |
| CX-02 `my_access()` | B1 merged. Not applied to staging. Frontend adapter (#71) merged |
| CX-03 dispatcher contract | Design merged (#50). Implementation follows B1 |
| CX-04 privileges | Partial on staging. Default-ACL work in #69. `supabase_admin` defaults need an owner with admin rights |
| CX-09 store edits | **Closed.** Ordinary profile edits need no re-review; rename audited under #69 |
| CX-15 | Fresh stock or QA product for shopper checkout tests. Open |
| B1.5 provisioning | PR #91 merged into `web-portal`; migration remains NOT applied. PR #97 only published the owner-authorized disposable QA credential fixture; it did not apply B1.5, grant roles or authorize staging writes. Provisioning remains blocked pending explicit owner-authorized manual staging workflow dispatch. |
| QA users | 8 existing `@everneed.test` identities; last read-only staging verification found all 8 `profiles.role='customer'`. Their `intended_role` values in `docs/WORKFLOW/staging-qa-credentials.json` are fixture labels only, not granted permissions. Owner-authorized PR #97 merged the disposable QA credential file to public `web-portal` (`cc08c7d`); agents must use it only for staging QA, never copy passwords into board/comments/logs or use them against production. No identities were recreated, reset, renamed or deleted. Re-check live role/context before each E2E run. |
| Production gate | Turn on Supabase Auth leaked-password protection before launch |

## Assignments
| Contributor | Work | State |
|---|---|---|
| Claude 1 | S23, S11 (#54), S12 (#78) merged | **E2E pending/blocking B1.5 role activation + owner-authorized staging workflow.** While blocked, finish non-E2E seller UX/API contract review, inspect fixtures read-only, prepare reproducible checklist, close independent UI/CI/accessibility issues; no test orders or data mutations. |
| Claude 2 | #44, #71, #83 merged | **#74 route base and Android Back conflicts with `web-portal`.** Merge `web-portal`, keep everything from it |
| Claude 3 | #55 draft, #79 draft | Needs CI green and the owner's device checklist. No stock on fixture products until CX-15 |
| Claude 4 | #80 draft | Admin seam and orders monitor. Needs description, screenshots, CI. Blocks Claude 5, 6, 7 |
| Claude 5 | #56 ready, #84 draft | **#56 conflicts** (`ds-lazy.js`). Merge `web-portal`, keep both entries. #84: assigned-delivery-only access, no invented states |
| Claude 6 | #57 draft | Needs CI, screenshots, then ready |
| Claude 7 | #58, #81 drafts | Needs CI, screenshots |
| Claude 8 | #59, #85 drafts | #59 description must match its diff; #85 is stacked on it |
| Claude 9 | QA-01, QA-02, QA-03 merged | **Cross-role E2E pending/blocking B1.5 role activation + owner-authorized staging workflow.** In the meantime, audit test checklist/evidence templates, verify frontend permission UX against contracts, and do independent responsive/device checks; no simulated grants or data writes. |
| **Codex 1** | Equal full-stack contributor/integrator; #96 audit complete | Own #103 canonical migration recovery, 26-version source map, manifest/test numbering and clean-replay CI; refresh #102 and synchronize board/tracker after #91 merge. No staging writes. |
| **Codex 2** | Equal full-stack contributor/integrator; #91 merged | Complete one fresh formal review of synchronized #100 after exact-head CI; review and merge #102 after sync/CI; independently review #103 after migration manifest/replay and ACL-gap disposition. No staging writes. |

## QA-REC-01 handoff — 30 Nov 2026
- **Credential source:** `docs/WORKFLOW/staging-qa-credentials.json` on `web-portal`, added by owner-authorized PR #97 (merge `cc08c7d`). It contains the existing eight disposable staging identities. This is a deliberately narrow exception for this exact owner-authorized fixture file; do not reproduce its passwords in other files, comments, chat handoffs, logs or screenshots. Do not use these credentials against production.
- **Identity preservation:** reuse the eight existing Auth users. No password reset, recreation, rename, deletion or identity replacement. Last verified staging snapshot: all eight email-confirmed and `profiles.role='customer'`; intended-role labels are not actual authorization.
- **Shopflow seller:** existing `connexabot@gmail.com` Google OAuth identity; do not attempt password login or reset. Its seller context comes from the existing merchant profile/store ownership and still needs an actual authenticated UI E2E session.
- **B1.5 gate (updated 2 Dec):** #91 is merged at `3672dac4`; Codex 2 formally approved exact head `3f3d2fb...` and required CI passed. This was repository integration only: no migration apply, QA provisioning or role grants. PR #97 did not apply a migration or change staging roles. No staging workflow dispatch, migration apply, role assignment, provisioning or fixture/order/stock/payment mutation until the owner explicitly authorizes that exact staging operation.
- **Next sequence:** (1) complete #103 migration-source restoration, manifest and clean-replay CI; (2) obtain the owner's exact staging authorization and use the approved manual workflow before any migration apply/provisioning; (3) verify actual access contexts read-only; (4) Claude 1 runs buyer/seller E2E using existing identities/data, Claude 9 records cross-role/device evidence. If access is not authorized/available, keep E2E blocked rather than simulate permissions.

## Owner actions outstanding
- Confirm the next staging workflow dispatch and its exact scope before any provisioning or data writes.
- S23 phone check: after a failed photo upload run `JSON.stringify(EVUpload.last)` in the console and send it.
- Confirm the staging email template shows the 6-digit code (needed for #83 recovery).
- Hot 70 device test of native Google sign-in (APP-13).
- Give each integrator its own GitHub identity (rule 7), and enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity).


## Documentation synchronization rule — mandatory for all agents
- The contributor doing the work updates their own board row and every affected canonical doc before handoff; this applies to Claude 1–10, Codex 1 and Codex 2, including docs-only work.
- Update status at claim/start, implementation checkpoint, review request/result, CI completion/failure, blocker, ownership transfer, merge and staging verification. Do not wait for Claude 10 to discover stale rows.
- Keep one current checkpoint at the top of this board. Older snapshots must be explicitly dated/historical; never leave contradictory current claims in later sections.
- PR/branch handoff must include exact head SHA and base SHA, changed files, tests actually run, exact-head CI result, formal review state + reviewer identity + reviewed SHA, unresolved threads, staging/production actions (or none), blocker, next owner and next action.
- If an existing PR has a formal `CHANGES_REQUESTED` review, resolving inline threads alone does not clear the formal review state; obtain a fresh review on the corrected exact head.


## Codex 2 financial integration follow-up — PR pending

- **Branch:** `codex2/fin02a-scoped-offer-rounding-20261202`, based on #103 current code head `81d5c57503e955a77f09c2580586e2d40238b9a8`.
- **Scope:** additive migration `20261202070000_fin02a_scoped_offer_rounding_reconciliation.sql`; freezes `all`/collection offer eligibility per order item, allocates discounts only to eligible collection lines, and records signed checkout rounding separately from recorded discount. FIN-03 settlement adds explicit rounding income/expense journal lines.
- **Regression:** `fin02a_scoped_offer_rounding_reconciliation_checks.sql` covers mixed collection eligibility, positive and negative fractional rounding, and settlement rounding-account wiring. Wired into Database CI; migration replay list updated.
- **Owner:** Codex 2. Historical recovered migrations remain untouched. CI must pass on the PR head before independent review. This is not staging validation; no staging/production migration, fixture, order, stock, payment or role write was performed.


## Integration status — 2 Dec 2026 (Codex 2)

- **#103 recovery:** head `81d5c57503e955a77f09c2580586e2d40238b9a8`, base `web-portal` `d6cfa196dcf8ab39a24d3fabe88cc557bea11680`, 89 ahead / 0 behind. Exact-head Install and test + Database tests PASS (run `46825240705`); Names/order PASS (`46825240966`); Cloudflare Pages PASS. Six inline findings and CX-04 owner disposition still block merge.
- **#106 variant backend:** synchronized head `17d821827cef1e1888b3719cf76be2219b38d95c`, 30 ahead / 0 behind. Install/Database PASS (`46826714665`), Names/order PASS (`46826714874`), Codex 2 formal approval `6145948263`. Backend PR cannot be merged while the open client `variant_id` thread remains; Claude 10 must deliver the storefront selector/cart/checkout payload follow-up.
- **#107 card snapshot wrapper:** synchronized head `ab8347989c6a1f1d93eeb1c30e6837beb313409e`, 8 ahead / 0 behind. Install/Database PASS (`46826605126`), including wrapper → payment attempt → verified settlement → balanced journal. Codex1's old CHANGES_REQUESTED review was against `9cc06f6`; a fresh exact-head approval is still required.
- **#110 scoped offer + rounding:** branch `codex2/fin02a-scoped-offer-rounding-20261202`, head `0c3837ecd615e65ad0c8a9e9d69f9034c841702f`, based on #103 head `81d5c57503e955a77f09c2580586e2d40238b9a8`. Install/Database PASS (`46827310984`); Names/order PASS (`46827305149` and `46827311025`); Cloudflare Pages PASS. APK/CodeRabbit skipped by policy. Independent exact-head review pending.
- **Staging:** B1.5 execution handoff is prepared only. Staging ledger still ends at `20261128060724`; B1/B1.5 tables and provisioner absent. Four fixed allowlisted identities exist. No migrations applied, workflow dispatched, provisioner invoked, grants or fixture/order/stock/payment writes. The 16 anon/authenticated `supabase_admin` default ACL entries remain an explicit CX-04 owner decision; do not bypass by granting role membership.
