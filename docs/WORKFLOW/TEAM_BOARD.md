# Team board: Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Updated 1 Dec 2026 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for claims, reviewers, decisions and merge SHAs. Find your row, do **Now**, then **Next**. Backend asks live in `docs/WORKFLOW/CODEX_REQUESTS.md`. Operating rules are in `AI_PROTOCOL.md`.


## Codex 1 independent B1.5 review + migration/test register reconciliation — 1 Dec 2026

- **PR #96:** REQUEST CHANGES on current head `94d83306b68257a0170427c9ef3cc8fc8536a657`. Prior concerns are substantially addressed: custom GUCs ignored/private capability used for system attribution; DELETE uses OLD row as revoke; service_role/client direct audit/context access revoked and test 059 checks trigger SECURITY DEFINER owner/INSERT privilege. **Remaining finding:** test 059 does not exercise a non-null authenticated `auth.uid()` distinct from `granted_by` and assert actor-vs-grantor separation for grant, revoke and DELETE. Codex 2 must add assertions and rerun CI/replay. Status API returned no checks for the current head, so green CI could not be independently verified.
- **B1.5 PR #96 re-review (1 Dec): APPROVED by Codex 1 at exact head `80ea4f4f3fb87f0e038ec1caa4562576761554ba`. Test 059 now behaviorally asserts authenticated `actor_id=auth.uid()` differs from original `grantor_id` for grant/change/revoke/DELETE; unknown-actor fallback is separate. Verified exact-head CI: Install and test PASS; Database tests PASS including 059; Migration files naming/order PASS. Approval is limited to the remediation; base synchronization and combined integration readiness remain, and no staging actions are authorized.
- **#91 combined stack:** PR author identity prevents formal review on #91; review comment posted. Keep draft pending #96 fix/re-review, fresh CI/replay and the separate owner staging gate. No staging writes.
- **Staging history (read-only):** versions through `20261128060724_admin_order_directory_indexes` are present; restored CX-04 `20261127110139`, CX-01 `20261127123323`, PAY-01 `20261128053053`, PAY-02 `20261128060205`, `20261128060320`, `20261128060724`. The restored CX sources in #69 match existing versions. #69's new `20261128164000_store_pause_and_unique_name.sql` and `20261128165000_cx04_public_table_default_privilege_hardening.sql` are not applied.
- **Test IDs:** PAY-01 owns 040 (`040_payment_manual_confirm_cancel_guard_checks.sql`); #69 also adds `040_cx04_public_table_privilege_trim_checks.sql` — collision; renumber CX-04 before integration. PAY-02 owns 041 (`041_admin_order_directory_rpc_checks.sql`). #69 store pause/name is test 043, not 041. Comments posted to #69/#75/#76.
- **Replay manifest/source divergence:** current `web-portal` migration manifest is missing staging-applied PAY-01, PAY-02 and restored CX source migrations. #75's list includes PAY-01+B1 but misses PAY-02/restored CX; #76 includes PAY-02 but misses PAY-01/B1/restored CX and lists phantom `20261128070200_admin_order_directory_rpc.sql`; #69 includes CX source/proposed migrations but misses PAY-01/PAY-02/B1. #87's stack also lacks PAY-02/restored source. Consolidate a complete ordered source/manifest on a fresh base before calling replay reconciled. B1 `20261129070000` is merged to source but not staging-applied and absent from current web-portal manifest.
- **CX-04 default ACL:** read-only staging catalog shows defaults still grant anon/authenticated/service_role under both postgres and supabase_admin. #69's conditional supabase_admin revoke is skipped without membership; test does not fully assert all client privileges for that owner. CX-04 remains incomplete pending owner-authorized privileged remediation/verification; comment posted.
- **PAY-01B (#87) search_path:** staging catalog shows `private.confirm_payment_core` is invoker-security, owner-only EXECUTE and lacks `proconfig`; its verified-payment caller is SECURITY DEFINER with empty search_path. No current exploit identified in reviewed path, but requested explicit empty search_path and test 045 proconfig assertion. Comment posted; no staging apply.
- **Superseded PRs:** #92 closed (shared integrator model); #63 closed (canonical board supersedes stale status docs).
- **Next:** Codex 2 fixes actor assertions; Codex 1 re-reviews #96; verify current CI/replay and branch freshness. Owner staging gate remains separate.

## Who does what
| Contributor | Role |
|---|---|
| Claude 10 | Master planner and coordinator. Reviews and merges frontend, docs and CI PRs. Reviews Codex PRs for frontend fit and integration. Assigns work. Does not write SQL |
| **Codex 1** | Full-stack contributor and integrator; backend/security audit and migration reconciliation. B1.5 implementation remains Codex 2-owned. No staging writes without explicit owner authorization and approved workflow. |
| **Codex 2** | Equal full-stack contributor and integrator: frontend, backend, database, migrations, RLS, RPC, CI, tests, security, integration, reviews and merge tasks. Can coordinate/lead when Claude 10 is unavailable. Claims and coordinates work here; staging apply remains owner-authorized. |
| Claude 1-9 | Frontend specialists (lanes below). May read the backend, never change `supabase/` |

## Review and merge rules (the model in force)
1. **Author never merges or approves their own PR.** Every PR needs a reviewer who is a different contributor. The reviewer writes `Reviewed by: <name>` in a PR comment.
2. **Who reviews whom.** Claude 1-9 PRs: Claude 10 or Codex 2. Codex 1 PRs: Codex 2, plus a Claude 10 frontend-fit check where the UI reads it. Codex 2 PRs: Codex 1 for backend, Claude 10 otherwise. Claude 10 PRs: Codex 2.
3. **Merge conditions:** required checks green on the *current* head ("Install and test", "Database tests"), branch up to date with `web-portal`, no blocking review thread, PR description matches the diff, and for migrations the line `Applied to staging: YES/NO — version(s)`.
4. **One merge at a time.** The integrator posts `Merging #N` on the PR, merges, then updates the next branch. GitHub's up-to-date rule also forces this.
5. **Migrations:** one named backend owner per PR and a different reviewer. Versions are assigned from the register below. Staging apply/write requires explicit owner authorization and the authorized manual staging workflow dispatch; merge/reviewer/CI alone is not permission. Production, `main`, releases and deployments are owner-controlled.
6. **Record every merge here** (PR, merge SHA, reviewer) so decisions survive lost context.
7. GitHub cannot enforce rule 1 (all contributors share the `Connexa-hub` account). Owner follow-up: give each integrator its own GitHub identity so branch protection can require a real approval.

## Rules for every builder
1. Read `AI_PROTOCOL.md`, `PROJECT_STANDARD_AND_ROADMAP.md` and your task's contract before coding.
2. Work on your own branch. Merge latest `web-portal` into it before opening or updating a PR (no force-push). Never push to `web-portal` or `main`.
3. Staging only. No secrets or test passwords in code, commits, logs, screenshots or PR text. The owner gives credentials to your session privately.
4. Frontend agents do not edit `supabase/`, RLS, RPCs, payment or finance logic. Missing backend means a BACKEND REQUEST to Claude 10 (who routes it to Codex 1 or Codex 2). No fake balances, metrics, permissions or payment states. Mocks are labelled MOCK.
5. Do not edit files another agent owns. New pages go in new files loaded lazily through `ds-lazy.js`. Eager bundle budget is 225 KB gzipped; CI fails above it.
6. Report only tests that really ran. UI changes need 360 px and desktop screenshots. Update your own row here, not `WEBSITE_TRACKER.md`.
7. PR description must match the diff. Hand off with: task ID, branch, head SHA, files, tests and results, screenshots, limitations, backend dependencies, ready YES/NO.

**File ownership:** `admin.js`, `ds-admin.js` routing/nav = Claude 4. `workspace.js`, `ds-seller.js`, `ds-editor.js` = Claude 1. `shared/supa.js`, `shared/config.js`, `ds-app.js`, `ds-access.js`, `appshell.js`, `android/`, native auth = Claude 2. Root `js/` shopper app = Claude 3. Backend `supabase/` = Codex 1 and Codex 2.

## Merged (PR, merge SHA)
#48 S23 photo upload `bdc5263` · #53 QA-01 `6f139f6` · #46 CI merge_group `91c9e92` · #60 Codex requests `33c761d` · #64 board `5840ed3` · #72 QA-02 `2f439fa` · #44 seller bundle `b23d8b6` · #54 store settings `26697e7` · #71 access adapter `f86c855` · #82 QA-03 `f9fab03` · #78 notifications `f24730f` · #83 password recovery `e9abf09` · **#49 B1 universal access `178f8e6`** · #50 FIN-02 contract `48b9b1d` · **#97 owner-authorized disposable staging QA credentials file `cc08c7d`**

## Migration and test register

### Staging-applied facts (read-only evidence; do not treat PR-open as pending application)
- **Staging migration head:** `20261128060724_admin_order_directory_indexes` (reported by the current migration-history audit).
- **PAY-01:** `20261128053053`, test 040 (`040_payment_manual_confirm_cancel_guard_checks.sql`); migration version verified in staging history. Full replay/CI and positive provider settlement E2E still remain.
- **PAY-02:** `20261128060205`, `20261128060320`, `20261128060724`, test 041 (`041_admin_order_directory_rpc_checks.sql`); all three versions verified in staging migration history.
- **CX-01/CX-04 restored source migrations:** `20261127123323_cx01_hub_issue_dispatch_guard_fix` and `20261127110139_cx04_public_table_privilege_trim` are verified in staging migration history. These are restoration commits, not #69's proposed new feature migrations.
- The current staging head/version list above is historical evidence only; it is not authorization for new writes.

### Repository / PR state (pending integration; versions and test labels may require reconciliation)
| Work | PR / state | Migration / tests | Notes |
|---|---|---|---|
| B1 Universal Access | #49 merged | `20261129070000_universal_access_catalog_and_my_access`; test 039 | Pending staging apply; introspection only, not authorization |
| R24/R25 + CX-04 default ACL | #69 open, non-mergeable | proposed `20261128164000_store_pause_and_unique_name.sql`, `20261128165000_cx04_public_table_default_privilege_hardening.sql`; #69 wires test 043 + CX-04 test 040 | Neither proposed migration is in staging history. CX-04 test 040 collides with PAY-01 test 040; renumber before integration. #69's body incorrectly cites test 041 (PAY-02). |
| CX-16 moderation | #86 open draft | proposed `20261129100000`; test 044 | Restamp/stack and CI/review pending |
| PAY-01B shared core guard | #87 open draft | `20261129110000_payment_core_manual_bank_guard.sql`; test 045 | Stacked on #75; not staging-applied; P1 search_path review issue must be resolved |
| CX-17 variant-options schema | #88 merged into #87 branch | migration pending; test 058 | Not staging-applied; reconcile wider variant migration (#32) history |
| B1.5 audited QA provisioning | #91 open draft | migration version pending assignment; test 059 | Codex 2 remediation lane; no provisioning or staging apply |
| CX-12 database test audit | #93 open draft | tests 019–023, 026, 035 | Fresh-replay CI and integration pending |
| CX-12 CI consolidation | #94 open draft, stacked on #91 | tests 019–023, 026, 035 | Avoid duplicate coverage with #93; coordinate one canonical implementation |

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
| B1.5 provisioning | PR #91 draft; #96 (Codex 2) stacked on #91. Codex 1 requested changes for authenticated actor-vs-grantor assertions; current-head CI/replay could not be independently confirmed via status API. PR #97/#98 only published QA fixture docs; no B1.5 apply or roles. Owner-authorized staging workflow remains required. |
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
| **Codex 1** | B1 merged; independent security review + migration reconciliation | #96 reviewed: REQUEST CHANGES at `6ec180c337d6619b7c285c73834ff988f65717f9`. Core protections improved; authenticated actor-vs-grantor assertions for grant/revoke/DELETE missing. Review posted; Codex 2 owns fixes. No staging writes. |
| **Codex 2** | Full-stack contributor/integrator | Own remediation PR #96 stacked on #91; address Codex 1 review findings and keep CI current. Coordinate B1.5 contract/provisioning readiness with Codex 1. Do not apply migration, provision users, or mutate staging until the owner authorizes and dispatches the approved staging workflow. |

## QA-REC-01 handoff — 30 Nov 2026
- **Credential source:** `docs/WORKFLOW/staging-qa-credentials.json` on `web-portal`, added by owner-authorized PR #97 (merge `cc08c7d`). It contains the existing eight disposable staging identities. This is a deliberately narrow exception for this exact owner-authorized fixture file; do not reproduce its passwords in other files, comments, chat handoffs, logs or screenshots. Do not use these credentials against production.
- **Identity preservation:** reuse the eight existing Auth users. No password reset, recreation, rename, deletion or identity replacement. Last verified staging snapshot: all eight email-confirmed and `profiles.role='customer'`; intended-role labels are not actual authorization.
- **Shopflow seller:** existing `connexabot@gmail.com` Google OAuth identity; do not attempt password login or reset. Its seller context comes from the existing merchant profile/store ownership and still needs an actual authenticated UI E2E session.
- **B1.5 gate:** PR #91 is the base implementation; PR #96 is Codex 2's stacked audit remediation. Codex 1 must independently review #96. PR #97 did not apply a migration or change staging roles. No staging workflow dispatch, migration apply, role assignment, provisioning, fixture/order/stock/payment mutation until the owner explicitly authorizes that exact staging operation.
- **Next sequence:** (1) Claude 10 reads this handoff, checks #91/#96 current status and assigns the next owners; (2) Codex 1 reviews #96, Codex 2 resolves findings and gets required CI green; (3) obtain explicit owner approval and dispatch the approved staging workflow; (4) verify actual access contexts read-only; (5) Claude 1 runs seller and buyer E2E using existing identities/data, Claude 9 records cross-role/device evidence; (6) update this board with results and limitations. If access is not authorized/available, keep E2E blocked rather than simulate permissions.

## Owner actions outstanding
- Confirm the next staging workflow dispatch and its exact scope before any provisioning or data writes.
- S23 phone check: after a failed photo upload run `JSON.stringify(EVUpload.last)` in the console and send it.
- Confirm the staging email template shows the 6-digit code (needed for #83 recovery).
- Hot 70 device test of native Google sign-in (APP-13).
- Give each integrator its own GitHub identity (rule 7), and enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity).


## Codex 1 continuation audit — 1 Dec 2026 (current-state correction)

- **B1.5 #96 exact synchronized head:** `fa0a5cf6d9df07138b90b56d967ea91e476c783e`. Codex 1 submitted formal **REQUEST_CHANGES** review `6126890932` (not approval): security implementation checks appear resolved, but current-head Install and test + Database tests/clean replay/test 059 could not be independently retrieved. Migration files PASS; Android build SUCCESS. Codex 2 notified; provide exact run links or rerun required CI and request re-review. Integration remains Codex 2-owned.
- **PAY-01B #87 current head:** `0bfc8936624a9fe7f475eba2ef5a2807491aa85b`. Independent review follow-up comment posted: migration 20261129110000 recreates `private.confirm_payment_core` without explicit fixed `search_path`, and test 045 does not assert `proconfig`. Add `SET search_path = ''` (or justify safe alternative) and regression assertion. No staging apply.
- **CX-04 #69 current head:** `22dd67f9fc3e96167367cb8b76bfe168f21d1c61`. Follow-up comment posted: test 040 checks supabase_admin defaults only for TRUNCATE/REFERENCES/TRIGGER/MAINTAIN, but intended policy/migration is REVOKE ALL; test should assert all table privileges for anon/authenticated/PUBLIC when privileged, or explicitly narrow policy. Privileged role remediation remains owner-gated and CX-04 PARTIAL.
- PR #100 docs checkpoint currently has stale B1.5 status text in its earlier entries; this addendum supersedes those status lines. No PR merged, no staging or production operations.
