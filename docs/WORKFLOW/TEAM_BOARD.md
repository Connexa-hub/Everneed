# Current coordination checkpoint — 2 Dec 2026

> **This section is the authoritative current status.** Older entries below are historical context unless explicitly confirmed here. Every contributor must update this checkpoint/own row and the relevant canonical document whenever ownership, status, reviewer, SHA, CI, blocker, migration mapping or next action changes. Do not rely on a later addendum to contradict stale statements elsewhere in this file.

- **#91 B1.5:** merged into `web-portal` at `3672dac4a61000b4011fd3d4cb186b5ec8896d8b` after Codex 2 formal approval on exact head `3f3d2fb46133301f5f5428791fbb1ef6af6ba4b0` and green required CI. #96 remediation is included. Merge was repository integration only: no B1.5 staging migration apply, QA provisioning, role grants or production action.

- **#100 TEAM_BOARD reconciliation:** open, docs-only, head `26331af46f813cf34ee832b38410a51162ccfc50`, mergeable; Codex 2 has a formal `CHANGES_REQUESTED` review on the PR. Its inline thread resolution does not clear the formal review state. Not ready until Codex 2 reviews a corrected exact-head diff and records a fresh review. Do not describe #100 as ready or mergeable-for-approval merely because its inline thread is resolved.
- **#102 coordination protocol/role-standard update:** open docs-only PR, 8 canonical files; CI passed on head `8713ff211f3f3c86e27321bf64acd837ecdf065d`; automated Codex review completed with no findings and its inline thread is resolved. Independent Codex 2 review is still requested before merge. The updated standards now explicitly give Codex 1/2 equal full-stack scope and require every contributor to keep docs/board current.
- **#103 migration-history recovery:** open; 26 exact staging-applied sources restored, one proposed CX-04 follow-up, 87-file replay manifest, 24 SQL tests plus concurrency test wired. Full Build/Database and migration-order checks passed on verification checkpoint `8ad95350561e99b40adb01ffcd081d3f53f278f8`; later DB_CONTRACT fingerprint-table update is docs-only and exact-head CI is running. Codex 2 independent review requested. Staging apply/dispatch/provisioning/grants and production actions remain prohibited.
- **#102 coordination protocol/role-standard update:** open docs-only PR; CI passed on verification head `7fd9b0ad69645d01c9d8c1749d93c1aca0f89c5f`; automated Codex review completed with no findings and inline thread resolved. Independent Codex 2 review pending. Branch is 46 commits behind current `web-portal` and needs base synchronization before merge.
- **#103 migration-history recovery:** open; 26 applied source files restored, 87-file manifest, 24 SQL tests plus concurrency test, one proposed CX-04 follow-up. CI passed on verification head `d09eb7ad5541174bb76c04c6c99381299d98e61d`; later docs-only updates followed. Independent review pending; branch is 46 commits behind current `web-portal` and needs base synchronization.
- **#96:** remediation changes have been integrated into #91; no separate repeat review is requested. Preserve the approval/evidence as historical review of the remediation; do not reopen absent new code defect.
- **Migration-history reconciliation:** all 26 staging-applied ledger records now have identified source candidates: 20 from #32's `feature/variant-checkout` branch, 2 from #69, 1 from #75 and 3 from #76. SQL comparison: 23 byte-for-byte matches; CX-04/CX-01 differ only by final newline; PAY-01 executable body matches after removing comments and outer transaction wrapper. This is source recovery, **not yet a canonical clean-replay restoration**. Next: create one focused recovery PR from current `web-portal`, use exact staging ledger version+name filenames, preserve SQL bodies and order, resolve test-number collisions, retain all existing CI regression tests, verify the five pending migrations' dependencies/order, and update DB_CONTRACT/register. Do not copy #32 wholesale or merge the migration PRs independently before coordination.
- **Staging and production:** read-only reconciliation only. No migration apply, workflow dispatch, QA provisioning, role grants, fixture/order/stock/payment writes or production operations. Staging writes still require explicit owner authorization and the authorized manual staging workflow dispatch. Production/`main` remain owner-controlled.
- **Next owners:** Codex 1 continues the focused migration recovery/replay plan and records exact mappings/dispositions; Codex 2 coordinates integration sequencing and independently re-reviews corrected docs/implementation where assigned; Claude 10 coordinates all agents and checks board/doc consistency. No agent should repeat a completed review without a new diff, failed check or specifically identified defect.

---

# Team board: Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Current checkpoint: 2 Dec 2026 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for claims, reviewers, decisions and merge SHAs. Find your row, do **Now**, then **Next**. Backend asks live in `docs/WORKFLOW/CODEX_REQUESTS.md`. Operating rules are in `AI_PROTOCOL.md`.

## Who does what
| Contributor | Role |
|---|---|
| Claude 10 | Master planner and coordinator. Reviews and merges frontend, docs and CI PRs. Reviews Codex PRs for frontend fit and integration. Assigns work. Does not write SQL |
| **Codex 1** | Equal full-stack contributor/integrator with Codex 2: frontend, backend, database, security, migrations, CI, tests, reviews and integration. Current focus: migration-history recovery/replay reconciliation and independent backend audit. Staging writes only after explicit owner authorization and approved workflow dispatch. |
| **Codex 2** | Equal full-stack contributor and integrator: frontend, backend, database, migrations, RLS, RPC, CI, tests, security, integration, reviews and merge tasks. Can coordinate/lead when Claude 10 is unavailable. Claims and coordinates work here; staging apply remains owner-authorized. |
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
#48 S23 photo upload `bdc5263` · #53 QA-01 `6f139f6` · #46 CI merge_group `91c9e92` · #60 Codex requests `33c761d` · #64 board `5840ed3` · #72 QA-02 `2f439fa` · #44 seller bundle `b23d8b6` · #54 store settings `26697e7` · #71 access adapter `f86c855` · #82 QA-03 `f9fab03` · #78 notifications `f24730f` · #83 password recovery `e9abf09` · **#49 B1 universal access `178f8e6`** · #50 FIN-02 contract `48b9b1d` · **#97 owner-authorized disposable staging QA credentials file `cc08c7d`**

## Migration and test register

### Staging-applied facts (read-only evidence; do not treat PR-open as pending application)
- **Staging migration head:** `20261128060724_admin_order_directory_indexes` (reported by the current migration-history audit).
- **PAY-01:** `20261128053053`, test 040; PR #75 describes it as applied to staging. Full replay/CI and positive provider settlement E2E still remain.
- **PAY-02:** `20261128060205`, `20261128060320`, `20261128060724`, test 041; PR #76 reports these applied and smoke-checked.
- **26 applied ledger source mappings verified read-only:** 20 source files on #32 `feature/variant-checkout`; 2 on #69; 1 on #75; 3 on #76. 23 SQL bodies byte-for-byte match ledger statements; CX-04/CX-01 differ only by final newline; PAY-01 executable SQL matches after stripping comments and the outer transaction wrapper. Canonical recovery filenames, test-number collision resolution and clean replay remain pending.
- The current staging head/version list above is historical evidence only; it is not authorization for new writes.

### Repository / PR state (pending integration; versions and test labels may require reconciliation)
| Work | PR / state | Migration / tests | Notes |
|---|---|---|---|
| B1 Universal Access | #49 merged | `20261129070000_universal_access_catalog_and_my_access`; test 039 | Pending staging apply; introspection only, not authorization |
| R24/R25 + CX-04 default ACL | #69 open, non-mergeable | proposed `20261129080000`, `20261129090000`; PR reports test 041 | Restamped/replay pending; test 041 conflicts with #76's PAY-02 report—resolve test-number attribution before integration |
| CX-16 moderation | #86 open draft | proposed `20261129100000`; test 044 | Restamp/stack and CI/review pending |
| PAY-01B shared core guard | #87 open draft | `20261129110000_payment_core_manual_bank_guard.sql`; test 045 | Stacked on #75; not staging-applied; P1 search_path review issue must be resolved |
| CX-17 variant-options schema | #88 merged into #87 branch | migration pending; test 058 | Not staging-applied; reconcile wider variant migration (#32) history |
| B1.5 audited QA provisioning | #91 open; exact-head CI green; independent formal review gate unresolved under shared PR-author GitHub identity | `20261129140000_universal_access_qa_provisioning_b15.sql`; test 059 | #96 remediation integrated; Codex 2 approved implementation checkpoint `8b705fa...`; later commits are docs-only. No provisioning or staging apply. See current checkpoint above. |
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
| B1.5 provisioning | PR #91 open; exact-head CI green; #96 remediation integrated and already audited/approved at its implementation checkpoint. Codex 1 cannot formally approve #91 using the shared PR-author GitHub identity; independent identity or explicit owner-approved reviewer-policy change remains the formal gate. PR #97 only published the owner-authorized disposable QA credential fixture; it did not apply B1.5, grant roles, or authorize staging writes. Provisioning remains blocked pending review gate closure and explicit owner-authorized manual staging workflow dispatch. |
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
| **Codex 1** | Full-stack contributor/integrator; B1 merged; #96 remediation audit complete and integrated into #91 | Continue focused 26-version source recovery, canonical migration filename/order mapping, clean-replay/CI recovery PR. Do not repeat #96 review. Formal #91 self-approval is unavailable under shared GitHub identity; independent identity/owner gate decision required. No staging writes. |
| **Codex 2** | Equal full-stack contributor/integrator; B1.5 integration approval recorded | Coordinate #91 integration sequencing; do not repeat #96 remediation. Review #100's corrected docs-only diff and record a fresh formal review after the existing CHANGES_REQUESTED state is addressed. Coordinate migration recovery sequencing with Codex 1. No staging writes without explicit owner authorization. |

## QA-REC-01 handoff — 30 Nov 2026
- **Credential source:** `docs/WORKFLOW/staging-qa-credentials.json` on `web-portal`, added by owner-authorized PR #97 (merge `cc08c7d`). It contains the existing eight disposable staging identities. This is a deliberately narrow exception for this exact owner-authorized fixture file; do not reproduce its passwords in other files, comments, chat handoffs, logs or screenshots. Do not use these credentials against production.
- **Identity preservation:** reuse the eight existing Auth users. No password reset, recreation, rename, deletion or identity replacement. Last verified staging snapshot: all eight email-confirmed and `profiles.role='customer'`; intended-role labels are not actual authorization.
- **Shopflow seller:** existing `connexabot@gmail.com` Google OAuth identity; do not attempt password login or reset. Its seller context comes from the existing merchant profile/store ownership and still needs an actual authenticated UI E2E session.
- **B1.5 gate (updated 2 Dec):** #96 remediation is integrated into #91 and its audit is complete; do not repeat it. #91 exact-head required CI is green, but the stated Codex 1 formal review cannot be supplied by the shared PR-author GitHub identity. Obtain review from a different GitHub identity or an explicit owner-approved reviewer-policy change. PR #97 did not apply a migration or change staging roles. No staging workflow dispatch, migration apply, role assignment, provisioning, fixture/order/stock/payment mutation until the owner explicitly authorizes that exact staging operation.
- **Next sequence:** (1) resolve the independent #91 reviewer-identity gate; (2) after owner authorization and approved staging workflow dispatch, verify actual access contexts read-only; (3) Claude 1 runs seller and buyer E2E using existing identities/data, Claude 9 records cross-role/device evidence; (4) update this board with exact results and limitations. If access is not authorized/available, keep E2E blocked rather than simulate permissions.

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
