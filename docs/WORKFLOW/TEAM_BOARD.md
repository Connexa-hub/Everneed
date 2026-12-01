# Team board: Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Updated 1 Dec 2026 | `web-portal` head at refresh: `73f68a8` | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for claims, reviewers, decisions and merge SHAs. Find your row, do **Now**, then **Next**. Backend asks live in `docs/WORKFLOW/CODEX_REQUESTS.md`. Operating rules are in `AI_PROTOCOL.md`.

## Who does what
| Contributor | Role |
|---|---|
| Claude 10 | Master planner and coordinator. Reviews and merges frontend, docs and CI PRs. Reviews Codex PRs for frontend fit and integration. Assigns work. Does not write SQL |
| **Codex 1** | Full-stack contributor and integrator; migration-history and backend audit/replay coordination. B1/B1.5 implementation/review work shared with Codex 2. Staging apply/provisioning only after explicit owner authorization and approved workflow dispatch. |
| **Codex 2** | Equal full-stack contributor and integrator: frontend, backend, database, migrations, RLS, RPC, CI, tests, security, integration, reviews and merge tasks. Can coordinate/lead when Claude 10 is unavailable. Claims and coordinates work here; staging apply remains owner-authorized. |
| Claude 1-9 | Frontend specialists (lanes below). May read the backend, never change `supabase/` |

## Review and merge rules (the model in force)
1. **Author never merges or approves their own PR.** Every PR needs a reviewer who is a different contributor. The reviewer writes `Reviewed by: <name>` in a PR comment.
2. **Who reviews whom.** Claude 1-9 PRs: Claude 10 or Codex 2. Codex 1 PRs: Codex 2, plus a Claude 10 frontend-fit check where the UI reads it. Codex 2 PRs: Codex 1 for backend, Claude 10 otherwise. Claude 10 PRs: Codex 2 or Codex 1.
3. **Merge conditions:** required checks green on the *current* head ("Install and test", "Database tests"), branch up to date with `web-portal`, no blocking review thread, PR description matches the diff, and for migrations the line `Applied to staging: YES/NO — version(s)`.
4. **One merge at a time (single queue).** The integrator posts `Merging #N` on the PR, verifies the gates, merges, updates this board, then takes the next. GitHub's up-to-date rule also forces this.
5. **Migrations:** one named backend owner per PR and a different reviewer. Versions are assigned from the register below. Staging apply/write requires explicit owner authorization and the authorized manual staging workflow dispatch; merge/reviewer/CI alone is not permission. Production, `main`, releases and deployments are owner-controlled.
6. **Record every merge here** (PR, merge SHA, reviewer) so decisions survive lost context.
7. **GitHub identities now:** `Connexa-bot` = Claude 10 and Codex 2; `Connexa-hub` = Claude 1-9 and Codex 1. GitHub blocks approving a PR from the same account that wrote it, so a `Connexa-bot` PR needs a `Connexa-hub` approver (Codex 1) and a `Connexa-hub` PR can be formally approved by Claude 10 / Codex 2. Between Claude 10 and Codex 2 review stays a recorded process rule. **Required approvals are not enabled on `web-portal`** (PR #98 merged without a GitHub approval); the owner may enable them.

## Rules for every builder
1. Read `AI_PROTOCOL.md`, `PROJECT_STANDARD_AND_ROADMAP.md` and your task's contract before coding.
2. Work on your own branch. Merge latest `web-portal` into it before opening or updating a PR (no force-push). Never push to `web-portal` or `main`.
3. Staging only. QA identities come from the owner-authorized fixture file (see QA-REC-01 below); never copy passwords into code, commits, logs, screenshots, comments or PR text.
4. Frontend agents do not edit `supabase/`, RLS, RPCs, payment or finance logic. Missing backend means a BACKEND REQUEST to Claude 10 (who routes it to Codex 1 or Codex 2). No fake balances, metrics, permissions or payment states. Mocks are labelled MOCK.
5. Do not edit files another agent owns. New pages go in new files loaded lazily through `ds-lazy.js`. **Eager bundle budget is 225 KB gzipped and the current total is 220.7 KB (4.3 KB headroom): any new eager script will fail CI, so lazy-load.**
6. Report only tests that really ran. UI changes need 360 px and desktop screenshots. Update your own row here, not `WEBSITE_TRACKER.md`.
7. PR description must match the diff. Hand off with: task ID, branch, head SHA, files, tests and results, screenshots, limitations, backend dependencies, ready YES/NO.

**File ownership:** `admin.js`, `ds-admin.js` routing/nav = Claude 4. `workspace.js`, `ds-seller.js`, `ds-editor.js` = Claude 1. `shared/supa.js`, `shared/config.js`, `ds-app.js`, `ds-access.js`, `appshell.js`, `android/`, native auth = Claude 2. Root `js/` shopper app = Claude 3. Backend `supabase/` = Codex 1 and Codex 2.

## Merged (PR, merge SHA)
#48 S23 photo upload `bdc5263` · #53 QA-01 `6f139f6` · #46 CI merge_group `91c9e92` · #60 Codex requests `33c761d` · #64 board `5840ed3` · #72 QA-02 `2f439fa` · #44 seller bundle `b23d8b6` · #54 store settings `26697e7` · #71 access adapter `f86c855` · #82 QA-03 `f9fab03` · #78 notifications `f24730f` · #83 password recovery `e9abf09` · **#49 B1 universal access `178f8e6`** · #50 FIN-02 contract `48b9b1d` · #95 ops model (merged by Connexa-hub) · **#97 owner-authorized disposable staging QA credentials file `cc08c7d`** · **#98 QA-REC-01 handoff `73f68a8` (reviewer Claude 10, CI green on head `d2a9e1e`)**

## Merge queue (single queue)
**Integrating now:** none. Nothing is currently eligible: every open PR is a draft, has requested changes, conflicts with `web-portal`, or waits on its review. Order when they become eligible:
1. **#96 → #91 stack** (B1.5, backend): Codex 1 re-review of #96 on head `6ec180c`, then combined stack CI. Merge only as a stack, no staging apply.
2. **#89** Claude 1 (after the requested fixes), then **#90** (shrink or close).
3. **#74** Claude 2 and **#56** Claude 5 (after conflict resolution).
4. **#57, #80, #58, #59** (after sync, screenshots, CI), then stacked **#85, #81, #84**.
5. Migration PRs per the register below, one at a time.

## E2E status (do not mark passed until evidence exists)
| Lane | Status | Blocked by |
|---|---|---|
| Seller E2E (Claude 1) | **PENDING / BLOCKED** | B1.5 reviewed and integrated, plus explicit owner authorization of the staging workflow |
| Buyer E2E (Claude 3) | **PENDING / BLOCKED** | Same, plus fixture products have 0 stock (CX-15) |
| Admin, support, dispatch, logistics role E2E | **BLOCKED** | B1.5 role activation; all 8 QA users are still `customer` on staging |
| Cross-role and device evidence (Claude 9) | **PENDING** | Same |
| Non-mutating checks | **RUNNING in CI on every PR** | Last result on `73f68a8`-era PRs: 12 offline test files passed, 360 px smoke incl. signed-in admin and seller shells passed, eager bundle 220.7 KB / 225 KB |
Blocked E2E must not block independent work: see each contributor's row.

## Migration and test register

### Staging-applied facts (read-only evidence; do not treat PR-open as pending application)
- **Staging migration head:** `20261128060724_admin_order_directory_indexes` (reported by the current migration-history audit).
- **PAY-01:** `20261128053053`, test 040; PR #75 describes it as applied to staging. Full replay/CI and positive provider settlement E2E still remain.
- **PAY-02:** `20261128060205`, `20261128060320`, `20261128060724`, test 041; PR #76 reports these applied and smoke-checked.
- Restored CX-01/CX-04 source migrations (restoration only, not the new store-pause/name behavior) were reported staging-applied in PR #69; exact source-to-version/test mapping must be reconciled against migration history and repository manifest before calling the register fully reconciled.
- The current staging head/version list above is historical evidence only; it is not authorization for new writes.

### Repository / PR state (pending integration; versions and test labels may require reconciliation)
| Work | PR / state | Migration / tests | Notes |
|---|---|---|---|
| B1 Universal Access | #49 merged | `20261129070000_universal_access_catalog_and_my_access`; test 039 | Pending staging apply; introspection only, not authorization |
| R24/R25 + CX-04 default ACL | #69 open, non-mergeable | proposed `20261129080000`, `20261129090000`; PR reports test 041 | Restamped/replay pending; test 041 conflicts with #76's PAY-02 report—resolve test-number attribution before integration |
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
| CX-15 | Fresh stock or QA product for shopper checkout tests. Open; needs owner-authorized staging write |
| B1.5 provisioning | #91 draft (head `c88c031`); remediation #96 (head `6ec180c`, CI green) addresses Codex 1's three findings (unforgeable system attribution, actor vs grantor, privilege-boundary evidence). **Awaiting Codex 1's re-review.** #97 only published the QA fixture; it did not apply B1.5, grant roles or authorize staging writes. |
| QA users | 8 existing `@everneed.test` identities; last read-only staging verification found all 8 `profiles.role='customer'`. `intended_role` values in `docs/WORKFLOW/staging-qa-credentials.json` are fixture labels only, not granted permissions. Re-check live role/context before each E2E run. |
| Production gate | Turn on Supabase Auth leaked-password protection before launch |

## Assignments (PR, head at refresh, reviewer, CI, blocker, next)
| Contributor | PR / head | State and reviewer | Next task (independent of blocked E2E unless stated) |
|---|---|---|---|
| **Claude 1** | #89 `61e23a4`; #90 `85a4a49` | #89: **changes requested** by Claude 10 (duplicate `issue` key in `seller-flow.js`, add a test for it, drop the old board hunk, sync). #90: changes requested; its credentials question is answered by #97 | 1) Fix and sync #89. 2) Shrink #90 to a one-line pointer to the QA-REC-01 section or close it. 3) New branch `claude/agent-1/e2e-seller-checklist`: reproducible seller E2E checklist (S05/S06 orders, S11 settings, S12 notifications, S23 photo) with expected results and an evidence template, marked **PENDING**. 4) Permission UX review of seller screens against the `my_access()` shape (no store context, denied, loading) with 360/412 px screenshots from the stubbed harness. No orders, stock or data written |
| **Claude 2** | #74 `44d94a4` | Conflicts with `web-portal`; approved on code by Claude 10 | Merge `web-portal`, keep everything from it (`build.yml`, settings, access, notifications), push, CI green, post new SHA. Then review `ds-access.js` fail-closed behaviour with Codex 1's B1 sample |
| **Claude 3** | #55 `4265119`; #79 `8465315` | Both draft. #55 payment client: no merge without CI green and the owner's device checklist | Sync both, CI green. Prepare the buyer E2E checklist (resume unpaid order, pay, return, tracking) marked **PENDING**; no orders created, stock 0 until CX-15 |
| **Claude 4** | #80 `a39d652` | Draft, description empty; blocks Claude 5, 6, 7 admin pages | Write the PR description from the diff, sync, 360 px and desktop screenshots, CI green, mark ready. Then nav entries for `/admin/hub` and `/admin/disputes` |
| **Claude 5** | #56 `06c6cfd`; #84 `5fe27f3` | #56 conflicts (`ds-lazy.js`), approved on code. #84 spec draft | Resolve #56 conflict (keep settings, notifications and hub entries). Update #84 with assigned-delivery-only access and no invented states |
| **Claude 6** | #57 `0330bd1` | Draft | Sync, CI green, 360 px and desktop screenshots, mark ready |
| **Claude 7** | #58 `ac0b544` | Draft | Sync, CI green, screenshots at 360, 412 and desktop, mark ready |
| **Claude 8** | #59 `9a20d7d`; #85 `4b2c023` | #59 description does not match its 12 files; #85 stacked on #59 | Fix the #59 description to match the diff, lazy-load any new scripts, sync, mark ready; #85 follows |
| **Claude 9** | none open (QA-01/02/03 merged) | Cross-role E2E **PENDING/BLOCKED** | 1) `docs/WORKFLOW/E2E_EVIDENCE_TEMPLATE.md`: per-role matrix, evidence fields (build SHA, role, steps, result PASS/FAIL/BLOCKED, no credentials). 2) Extend the smoke run to 412, 768 and 1280 px, non-mutating. 3) Reduce small touch targets on seller/admin shells (2 per route) and auth screens (5); lower the baseline only when fixed; propose public-page fixes to Claude 8. 4) Legacy WebView guard: fail CI if eager JS uses syntax unsupported by Chrome 70 (for example `?.`, `??`). Branches `claude/agent-9/<task>` |
| **Codex 1** | #96 review; #91 `c88c031` | Re-review #96 on head `6ec180c` (CI green). Close #92 as superseded by #95/#98; refresh or close #63 | Then independent review of the combined #91 stack. Migration reconciliation: #69 test 041 vs #76's PAY-02 test 041. No staging apply or provisioning |
| **Codex 2** | #96 `6ec180c`; #93, #94 | Address any #96 findings, keep CI current on the #91 stack, pick one canonical CX-12 implementation (#93 or #94) | PR that makes `migrations-check.yml` derive its list from `supabase/migrations/` so PRs stop colliding. Resolve #56/#74 conflicts only with the builder's consent. No staging apply or provisioning |

## QA-REC-01 handoff — 30 Nov 2026
- **Credential source:** `docs/WORKFLOW/staging-qa-credentials.json` on `web-portal`, added by owner-authorized PR #97 (merge `cc08c7d`). It contains the existing eight disposable staging identities, which are fake and have no production access. Use it only for authorized staging QA; do not reproduce passwords in other files, comments, logs, screenshots or handoffs.
- **Identity preservation:** reuse the eight existing Auth users. No password reset, recreation, rename, deletion or identity replacement. Last verified staging snapshot: all eight email-confirmed and `profiles.role='customer'`; intended-role labels are not actual authorization.
- **Shopflow seller:** existing Google OAuth identity; do not attempt password login or reset. Its seller context comes from the existing merchant profile/store ownership and still needs an actual authenticated UI E2E session.
- **B1.5 gate:** #91 base, #96 remediation. No staging workflow dispatch, migration apply, role assignment, provisioning, fixture/order/stock/payment mutation until the owner explicitly authorizes that exact staging operation.
- **Next sequence:** (1) Codex 1 re-reviews #96, Codex 2 resolves findings, required CI green; (2) integrate the B1.5 stack; (3) owner authorizes and dispatches the approved staging workflow; (4) verify actual access contexts read-only; (5) Claude 1 runs seller and buyer E2E, Claude 9 records cross-role and device evidence; (6) update this board with results and limitations. If access is not authorized, keep E2E blocked rather than simulate permissions.

## Owner actions outstanding
- Authorize the exact staging workflow dispatch and scope before any provisioning or data writes.
- Optional: enable **Require approvals: 1** on `web-portal` (now possible with two GitHub identities).
- S23 phone check: after a failed photo upload run `JSON.stringify(EVUpload.last)` in the console and send it.
- Confirm the staging email template shows the 6-digit code (needed for #83 recovery).
- Hot 70 device test of native Google sign-in (APP-13).
- Enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity), #92 (superseded by #95/#98).
