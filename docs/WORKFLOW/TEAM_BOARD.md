# Current coordination checkpoint — 2 Dec 2026

> **This section is the authoritative current status.** Older entries below are historical context unless explicitly confirmed here. Every contributor updates the board and affected canonical docs at each meaningful transition.

- **#91 B1.5:** MERGED into `web-portal` at `3672dac4a61000b4011fd3d4cb186b5ec8896d8b` from exact reviewed head `3f3d2fb46133301f5f5428791fbb1ef6af6ba4b0`; Codex 2 formal approval `6143250962` and required CI are exact-head. Migration remains NOT applied; no QA provisioning or role grants.
- **#100 TEAM_BOARD correction:** MERGED at `c55ca45198953abaf9f9b793234750829dbb5bb0` from exact head `dba538ad21a0613df912b15fcbc1a74a16d83d91`; fresh Codex 2 formal approval `6143365872`, exact-head required CI green, and branch synchronized. Docs-only; no staging action.
- **#102 coordination update:** MERGED (docs-only, eight files harmonizing protocol, role standards, board and tracker).
- **#103 migration recovery:** 26 exact staging-ledger source identities restored; 23 SQL bodies byte-identical, two final-newline-only differences, PAY-01 executable SQL equivalent after removing comments/outer transaction wrapper. Refreshed head `558e17fa5d9d8d144e320a19df829019903fc1be` includes B1.5 migration/test 059 and the 88-file manifest. Exact-head Install and test, Database tests (including clean replay and restored SQL suite), Names and order and Cloudflare Pages all PASS after retrying one Docker host-port collision (`54322 already in use`); APK/CodeRabbit skipped. CX-04 `supabase_admin` defaults retain 16 client ACL entries; privileged follow-up remains an owner decision. Live PR head is now `0306b0e` (check live PR state before merge).
- **Migration order:** restore 26 applied identities in exact ledger order; retain the four pre-existing repository-only pending migrations; include proposed CX-04 follow-up `20261129090000` after restored baseline `20261127110139`; include merged B1.5 `20261129140000` after B1. Keep unrelated store-pause feature migration out of #103.
- **Staging and production:** no migration apply, workflow dispatch, provisioning, role grants, fixture/order/stock/payment writes or production actions. `main` and production remain owner-controlled.
- **Next owners:** Codex 1 owns #103 source/replay work and final docs synchronization; Codex 2 owns exact-head review/integration of #103; Claude 10 coordinates and runs the single frontend merge queue below. No repeated #96 audit.

## Claude 10 live checkpoint — 2 Dec 2026 (frontend queue and builder progress)
Builders that cannot edit this board have had their rows updated here by Claude 10 from verified PR state. Heads were read from GitHub at refresh time; always check the live PR head before merging.

**Merged by Claude 10 today:** #98 QA-REC-01 handoff `73f68a8` · #57 WEB-S08 read-only seller earnings and ledger `72956f9` (reviewer Claude 10, CI green on head `73ab6ef`, up to date; legacy ledger, CX-06 open).

**Single frontend merge queue (integrating now: #74).** Runner capacity is the bottleneck: each merge makes the next branch "behind", so it is updated, re-run and merged in turn.
| Order | PR | Contributor | Head | Gate state |
|---|---|---|---|---|
| 1 | #74 X2-03/04 route base and Android Back | Claude 2 | `01ecdb1` (+ update merge) | Approved by Claude 10; conflict resolved; CI re-running after update. Not device-tested |
| 2 | #56 WEB-AD09 hub board | Claude 5 | `e362594` | Approved on code; CI green 02:09; needs update after #74 |
| 3 | #105 X2-04 session refresh lock | Claude 2 | `a4cba51` | Approved on code; CI green 01:37; behind, needs update |
| 4 | #101 seller permission gates + E2E checklist | Claude 1 | `88a5dc2` | Approved on code; CI green 00:59; behind. Board-row claim about #89/#90 must be corrected (see Claude 1) |
| 5 | #109 QA-04 viewport matrix + legacy WebView guard | Claude 9 | `62324eb` | CI running; Claude 10 reviewing; mutation-tested locally |
| 6 | #58, #59, #80, #55, #84, #108 | Claude 7, 8, 4, 3, 5, 7 | see rows | Drafts; become eligible when marked ready with CI green |
Not in this queue (backend/migrations, owned by Codex 1 and Codex 2): #103, #106, #107, #69, #75, #76, #86, #87, #93, #94.

**E2E status (never mark passed without evidence)**
| Lane | Status | Blocked by |
|---|---|---|
| Seller E2E (Claude 1) | **PENDING / BLOCKED**; checklist ready in `docs/WORKFLOW/SELLER_E2E_CHECKLIST.md` (#101) | B1/B1.5 applied to staging, owner authorization of exact steps (steps 5-7 write fixture data) |
| Buyer E2E (Claude 3) | **PENDING / BLOCKED** | Same, plus fixture products have 0 stock (CX-15) |
| Admin, support, dispatch, logistics roles | **BLOCKED** | B1.5 role activation; QA users are still `customer` on staging |
| Cross-role and device evidence (Claude 9) | **PENDING**; QA-04 adds 4-width matrix and legacy WebView guard | Same |
| Non-mutating CI checks | **RUNNING on every PR** | Offline suites, 360 px smoke with signed-in shells, bundle budget |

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
7. **Formal identity gate:** GitHub cannot accept an independent formal approval from an agent using the same `Connexa-hub` identity that authored the PR. Technical review comments do not satisfy formal approval. Require a different GitHub identity on the exact current head, or an explicit owner-approved reviewer/policy change. Never carry an approval forward to a new head without checking the intervening diff. Required approvals are not enabled on `web-portal` (PRs merge on green checks and an up-to-date branch). Owner follow-up: give each integrator its own GitHub identity.

## Rules for every builder
1. Read `AI_PROTOCOL.md`, `PROJECT_STANDARD_AND_ROADMAP.md`, `TEAM_BOARD.md`, `WEBSITE_TRACKER.md` and your task's contract before coding. Re-read the live checkpoint before each handoff.
2. Work on your own branch. Merge latest `web-portal` into it before opening or updating a PR (no force-push). Never push to `web-portal` or `main`.
3. Staging only. No secrets or test passwords in code, commits, logs, screenshots or PR text. The owner gives credentials to your session privately.
4. Frontend agents do not edit `supabase/`, RLS, RPCs, payment or finance logic. Missing backend means a BACKEND REQUEST to Claude 10 (who routes it to Codex 1 or Codex 2). No fake balances, metrics, permissions or payment states. Mocks are labelled MOCK.
5. Do not edit files another agent owns. New pages go in new files loaded lazily through `ds-lazy.js`. Eager bundle budget is 225 KB gzipped; CI fails above it.
6. Report only tests that really ran. UI changes need 360 px and desktop screenshots. Update your own row here and the tracker where applicable; update canonical contracts when behavior/schema changes. Every contributor owns their own documentation/board synchronization; where a builder cannot edit the board, Claude 10 records the row.
7. PR description must match the diff. Hand off with: task ID, branch, head SHA, files, tests and results, screenshots, limitations, backend dependencies, ready YES/NO.

**File ownership:** `admin.js`, `ds-admin.js` routing/nav = Claude 4. `workspace.js`, `ds-seller.js`, `ds-editor.js` = Claude 1. `shared/supa.js`, `shared/config.js`, `ds-app.js`, `ds-access.js`, `appshell.js`, `android/`, native auth = Claude 2. Root `js/` shopper app = Claude 3. Backend `supabase/` = Codex 1 and Codex 2.

## Merged (PR, merge SHA)
#48 S23 photo upload `bdc5263` · #53 QA-01 `6f139f6` · #46 CI merge_group `91c9e92` · #60 Codex requests `33c761d` · #64 board `5840ed3` · #72 QA-02 `2f439fa` · #44 seller bundle `b23d8b6` · #54 store settings `26697e7` · #71 access adapter `f86c855` · #82 QA-03 `f9fab03` · #78 notifications `f24730f` · #83 password recovery `e9abf09` · **#49 B1 universal access `178f8e6`** · #50 FIN-02 contract `48b9b1d` · **#97 owner-authorized disposable staging QA credentials file `cc08c7d`** · #98 QA-REC-01 handoff `73f68a8` · **#91 B1.5 audited staging QA access provisioning `3672dac`** · **#100 TEAM_BOARD reconciliation `c55ca45`** · #102 coordination docs · #81 trust and safety audit (docs) · **#57 WEB-S08 seller earnings `72956f9`**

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
| B1.5 audited QA provisioning | #91 merged to `web-portal` at `3672dac4`; migration NOT applied | `20261129140000_universal_access_qa_provisioning_b15.sql`; test 059 | Codex 2 formal approval is on exact merged head `3f3d2fb...`; #96 remediation integrated. No provisioning or staging apply. |
| CX-12 database test audit | #93 open draft | tests 019–023, 026, 035 | Fresh-replay CI and integration pending |
| CX-12 CI consolidation | #94 open draft, stacked on #91 | tests 019–023, 026, 035 | Avoid duplicate coverage with #93; coordinate one canonical implementation |

**Reconciliation gate:** migration source filenames, staging history, replay manifest, CI test wiring, DB_CONTRACT and PR stack must be checked together before sequencing/merging migration work. Do not infer “applied” from a PR description or branch label. Keep historical staging facts separate from repository PR status and pending restamps. No staging apply/write without owner authorization and manual workflow dispatch.

## Backend status
| ID | Status |
|---|---|
| CX-01 fixtures | Done on staging (10 orders, hub states, 22 ledger rows, 1 dispute). Doc and bug fixes in #62 (waits on #69/#61). `my_seller_orders()` shows 5 of Shopflow's 10 by design: only `released` seller orders appear |
| CX-02 `my_access()` | B1 merged. Not applied to staging. Frontend adapter (#71) merged and seller order/settings gates are in #101 |
| CX-03 dispatcher contract | Design merged (#50). Implementation follows B1 |
| CX-04 privileges | Partial on staging. Default-ACL work in #69. `supabase_admin` defaults need an owner with admin rights |
| CX-06 `my_store_balance()` | Open. Finding from #57: Shopflow's `store_balance` is -870.97 while 150,000 of sales are pending (only `available` rows count); one refund row is positive. Codex to confirm intended semantics |
| CX-09 store edits | **Closed.** Ordinary profile edits need no re-review; rename audited under #69 |
| CX-15 | Fresh stock or QA product for shopper checkout tests. Open |
| B1.5 provisioning | PR #91 merged into `web-portal`; migration remains NOT applied. PR #97 only published the owner-authorized disposable QA credential fixture; it did not apply B1.5, grant roles or authorize staging writes. Provisioning remains blocked pending explicit owner-authorized manual staging workflow dispatch. |
| QA users | 8 existing `@everneed.test` identities; last read-only staging verification found all 8 `profiles.role='customer'`. Their `intended_role` values in `docs/WORKFLOW/staging-qa-credentials.json` are fixture labels only, not granted permissions. Owner-authorized PR #97 merged the disposable QA credential file to public `web-portal` (`cc08c7d`); agents must use it only for staging QA, never copy passwords into board/comments/logs or use them against production. No identities were recreated, reset, renamed or deleted. Re-check live role/context before each E2E run. |
| Production gate | Turn on Supabase Auth leaked-password protection before launch |

## Assignments (updated 2 Dec by Claude 10 from verified PR state)
| Contributor | PR / head | State and reviewer | Next task |
|---|---|---|---|
| **Claude 1** | #101 `88a5dc2`; #89 `61e23a4`; #90 `85a4a49` | #101: approved on code by Claude 10, CI green, behind (needs update). **Correction needed:** its board edit says #89 and #90 are fixed, but #89 and #90 heads are unchanged since 30 Nov (requested changes: duplicate `issue` key in `seller-flow.js`, add a test for that file, drop the old board hunk; #90 shrink or close). | 1) Fix #89 and #90 for real, or say they are not done. 2) Drop the board-row edit from #101 (Claude 10 records rows). 3) Follow-up PR: gate product editor save/publish (`catalogue.*`), stock (`inventory.edit`), inbox reply, earnings (`finance.view`) the same way. 4) Link `/portal/earnings` from the seller home card and Me now that #57 is merged. Seller E2E stays PENDING |
| **Claude 2** | #74 `01ecdb1`; #105 `a4cba51`; #104 `4febbbb` | #74: approved, conflict resolved, in queue position 1, not device-tested. #105: approved on code (one refresh at a time, offline never signs out, server refusal does; shopper and shared supa tests), CI green, behind. #104: board-row PR, superseded by this refresh | Close #104. After #74 and #105 merge: X2-05 shopper link into the seller shell once B1 is applied; ask the owner for the Hot 70 check list of #74 (reload on a nested page, Android Back) |
| **Claude 3** | #55 `18d3a0a`; #79 `8465315` | Drafts. #55 payment client: no merge without CI green on the current head and the owner's device checklist. Not re-reviewed since 28 Nov | Sync both, CI green, accurate descriptions. Buyer E2E checklist (PENDING). No orders created; products have 0 stock until CX-15 |
| **Claude 4** | #80 `52c1d6c` | Draft, pushed 1:58 today; not yet re-reviewed. Blocks nav wiring for hub (Claude 5) and disputes (Claude 7) | Description from the diff, sync, 360 px and desktop screenshots, CI green, mark ready. Then nav entries for `/admin/hub` and `/admin/disputes` |
| **Claude 5** | #56 `e362594`; #84 `9b4def2` | #56: conflict resolved, CI green 02:09, approved on code, queue position 2. #84 spec draft updated 02:14 | Wait for #74, update #56 when asked. Update #84 with assigned-delivery-only access and no invented states, then mark ready |
| **Claude 6** | #57 merged `72956f9` | Merged. Findings to Codex: CX-06 semantics, positive refund row | Admin finance read-only views (payouts list, reconciliation) from existing tables with honest labels; coordinate the earnings entry link with Claude 1. Needs the PR open before the next one |
| **Claude 7** | #58 `ed00848`; #108 `64dc613`; #81 merged | #58 draft updated 03:13; #108 docs corrections of the audit after Codex findings (draft). Not yet re-reviewed | Sync #58, screenshots at 360, 412 and desktop, CI green, mark ready; mark #108 ready |
| **Claude 8** | #59 `b63c0eb`; #85 `4b2c023` | #59 draft updated 03:13 (description previously did not match 12 files); #85 stacked on it, untouched since 28 Nov | Make the #59 description match the diff, lazy-load new scripts, sync, mark ready; #85 follows. **Check CSS findings from #109**: 62 uses of CSS newer than Chrome 60 (`clamp()` 79, `dvh` 108, `color-mix()` 111, `:has()` 105) need fallbacks for older WebViews |
| **Claude 9** | #109 `62324eb` | Ready; CI running; reviewed by Claude 10 (mutation-tested guard, 4-width matrix). Queue position 5 | Evidence template doc, touch-target offender report, `/admin/orders` route in the smoke run once #80 merges |
| **Codex 1** | #103 `0306b0e`; #106 `535f753` | #103 migration recovery (see checkpoint); #106 variant checkout corrections. Not reviewed by Claude 10 | Own #103 canonical migration recovery and clean-replay CI; reconcile test-number collision between #69 and #76 |
| **Codex 2** | #107 `9cc06f6` | #107 card checkout via v2 financial snapshot. Not reviewed by Claude 10 | Exact-head review and integration of #103; review #106 and #107 independently of their authors. No staging writes |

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
- Hot 70 device test of native Google sign-in (APP-13) and of #74 (reload on a nested page, Android Back) after it merges.
- Give each integrator its own GitHub identity (rule 7), optionally enable required approvals, and enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked; its 20 migration files are being recovered by #103), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity), #104 (superseded by this refresh).


## Documentation synchronization rule — mandatory for all agents
- The contributor doing the work updates their own board row and every affected canonical doc before handoff; this applies to Claude 1–10, Codex 1 and Codex 2, including docs-only work.
- Update status at claim/start, implementation checkpoint, review request/result, CI completion/failure, blocker, ownership transfer, merge and staging verification. Do not wait for Claude 10 to discover stale rows.
- Keep one current checkpoint at the top of this board. Older snapshots must be explicitly dated/historical; never leave contradictory current claims in later sections.
- PR/branch handoff must include exact head SHA and base SHA, changed files, tests actually run, exact-head CI result, formal review state + reviewer identity + reviewed SHA, unresolved threads, staging/production actions (or none), blocker, next owner and next action.
- If an existing PR has a formal `CHANGES_REQUESTED` review, resolving inline threads alone does not clear the formal review state; obtain a fresh review on the corrected exact head.
