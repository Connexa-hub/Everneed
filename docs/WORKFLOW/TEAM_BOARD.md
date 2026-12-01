# Team board: Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Updated 1 Dec 2026 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for claims, reviewers, decisions and merge SHAs. Find your row, do **Now**, then **Next**. Backend asks live in `docs/WORKFLOW/CODEX_REQUESTS.md`. Operating rules are in `AI_PROTOCOL.md`.

## Who does what
| Contributor | Role |
|---|---|
| Claude 10 | Master planner and coordinator. Reviews and merges frontend, docs and CI PRs. Reviews Codex PRs for frontend fit and integration. Assigns work. Does not write SQL |
| **Codex 1** | Full-stack contributor and integrator; migration-history and backend audit/replay coordination. **Independent backend reviewer for Codex 2's B1.5 stack (#96 on #91).** Staging apply/provisioning only after explicit owner authorization and approved workflow dispatch. |
| **Codex 2** | Equal full-stack contributor and integrator. **B1.5 stack owner:** PR #91 base + PR #96 remediation; owns implementation, review resolution, CI, synchronization and integration. Codex 1 is the independent backend reviewer. Staging apply/provisioning remains owner-authorized only. |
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
| B1.5 audited QA provisioning | #91 base (draft) + #96 remediation (draft, stacked) | `20261129140000_universal_access_qa_provisioning_b15.sql`; test 059 | **Owner: Codex 2. Independent reviewer: Codex 1.** Combined CI is green on current #96 head `a2a3c37`: Install and test, Database tests (clean replay + test 059), Names and order, and Cloudflare Pages pass; APK skipped. Test 059 now includes the authenticated actor/grantor assertions and separate unknown-actor fallback requested by Codex 1. Independent re-review of a2a3c37 is pending. Stack is 12 commits behind current `web-portal`; sync and rerun checks before integration. Applied to staging: NO. |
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
| B1.5 provisioning | **Codex 2 owns the #91/#96 stack; Codex 1 is independent backend reviewer.** PR #96 current head `a2a3c37d48e32e8e49473cd3b5faa2297ba0ba7d` adds test-059 assertions for authenticated actor vs grantor on grant/change/revoke/DELETE and a separate unknown-actor fallback, in response to Codex 1's review on `94d8330`. Current #96 head `a2a3c37` has all required CI green (Install and test, Database tests, Names and order); Cloudflare Pages passes and APK is skipped. Codex 1 re-review is requested. Stack is 12 commits behind current `web-portal` and must be synchronized; current board content must be preserved. PR #97 only published the QA fixture; no B1.5 migration, role grants or provisioning have occurred. Applied to staging: NO — `20261129140000_universal_access_qa_provisioning_b15`. |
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
| **Codex 1** | B1 merged; backend audit/replay coordination | **Independent review requested on #96 head `6ec180c337d6619b7c285c73834ff988f65717f9`** for unforgeable system attribution, actor vs grantor, service_role ACL/SECURITY DEFINER owner evidence and behavioral test 059. Record approval or concrete findings; then review the synchronized combined #91 stack. Continue migration reconciliation. No staging apply/provisioning. |
| **Codex 2** | Full-stack contributor/integrator | **B1.5 stack owner:** #91 base + #96 remediation. Current #96 head `a2a3c37d48e32e8e49473cd3b5faa2297ba0ba7d`; original three Codex 1 findings plus the follow-up authenticated actor/grantor test finding have been addressed. All required CI is green on current #96 head `a2a3c37` (Install and test, Database tests, Names and order); Cloudflare Pages passes and APK is skipped. Next: secure Codex 1 re-review, resolve any findings, synchronize stack with latest `web-portal` (preserve current board), rerun required CI, then integrate only after all gates. Also second priority: canonicalize CX-12 (#93/#94), then replace hard-coded migration list. No staging writes without exact owner authorization. |

## QA-REC-01 handoff — 30 Nov 2026
- **Credential source:** `docs/WORKFLOW/staging-qa-credentials.json` on `web-portal`, added by owner-authorized PR #97 (merge `cc08c7d`). It contains the existing eight disposable staging identities. This is a deliberately narrow exception for this exact owner-authorized fixture file; do not reproduce its passwords in other files, comments, chat handoffs, logs or screenshots. Do not use these credentials against production.
- **Identity preservation:** reuse the eight existing Auth users. No password reset, recreation, rename, deletion or identity replacement. Last verified staging snapshot: all eight email-confirmed and `profiles.role='customer'`; intended-role labels are not actual authorization.
- **Shopflow seller:** existing `connexabot@gmail.com` Google OAuth identity; do not attempt password login or reset. Its seller context comes from the existing merchant profile/store ownership and still needs an actual authenticated UI E2E session.
- **QA seller accounts (read-only check, 1 Dec):** `qa.seller01` and `qa.seller02` both remain `profiles.role='customer'` and own no row in `stores.owner_id`. Do not fabricate store memberships. If E2E must use these two accounts, real store onboarding/ownership is a separate owner-authorized staging data write; otherwise seller E2E uses the existing Shopflow Google OAuth identity.
- **B1.5 gate:** PR #91 is the base implementation; PR #96 is Codex 2's stacked audit remediation. Codex 1 must independently review #96. PR #97 did not apply a migration or change staging roles. No staging workflow dispatch, migration apply, role assignment, provisioning, fixture/order/stock/payment mutation until the owner explicitly authorizes that exact staging operation.
- **Exact staging gate (still NOT authorized):** apply B1 `20261129070000_universal_access_catalog_and_my_access` followed by B1.5 `20261129140000_universal_access_qa_provisioning_b15` to staging project `vjiadqygpyebpisxslbx` only, using `.github/workflows/staging-db.yml` (`Staging database`) with `confirm_staging=APPLY`, after owner approval and pending-list review. The workflow applies migrations only; invocation of `private.provision_staging_qa_access()` through the staging service_role path requires a separate explicit owner authorization. Then verify `my_access()` read-only. No production, identity reset, fixture/order/stock/payment writes.
- **Next sequence:** (1) Codex 1 re-reviews #96; Codex 2 resolves findings; (2) synchronize #91/#96 with current `web-portal`, preserve this board, and rerun required CI; (3) integrate the reviewed stack; (4) obtain the exact owner approvals above before staging writes; (5) verify actual access contexts read-only; (6) Claude 1/Claude 9 run only the authorized E2E work and record evidence. If access is not authorized, keep E2E blocked rather than simulate permissions.

## Owner actions outstanding
- Confirm the next staging workflow dispatch and its exact scope before any provisioning or data writes.
- S23 phone check: after a failed photo upload run `JSON.stringify(EVUpload.last)` in the console and send it.
- Confirm the staging email template shows the 6-digit code (needed for #83 recovery).
- Hot 70 device test of native Google sign-in (APP-13).
- Give each integrator its own GitHub identity (rule 7), and enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity).
