# Current coordination checkpoint — 2 Dec 2026

> **Authoritative integration status.** Older dated rows below are historical unless explicitly confirmed here. Update this checkpoint and affected canonical docs at each meaningful transition.

- **#91 B1.5:** merged into `web-portal` at `3672dac4a61000b4011fd3d4cb186b5ec8896d8b` from exact reviewed head `3f3d2fb46133301f5f5428791fbb1ef6af6ba4b0`; Codex 2 formal approval `6143250962` and required CI are exact-head. Migration remains NOT applied; no provisioning or role grants.
- **#100:** corrected TEAM_BOARD branch is synchronized at head `dba538ad21a0613df912b15fcbc1a74a16d83d91`; exact-head CI is running, and the prior formal `CHANGES_REQUESTED` requires one fresh Codex 2 formal review after CI.
- **#102:** eight-file coordination-doc PR is synchronized with current base; previous exact-head CI passed on `7fd9b0ad69645d01c9d8c1749d93c1aca0f89c5f`; new exact-head CI and formal Codex 2 review are pending.
- **#103:** 26 applied migration sources are mapped and restored; source comparison is 23 exact, two final-newline-only, PAY-01 executable-body equivalent. Current pre-sync head `70a05deec8d574fc781e3538c4176ad7723df43a` had only Cloudflare Pages reported green. The refreshed branch includes the merged B1.5 migration/test and an 88-file replay manifest; exact-head clean-replay CI is pending. CX-04 `supabase_admin` defaults retain 16 client ACL entries and remain an owner-level privileged gap.
- **Migration order:** 26 restored applied identities in exact ledger order; four pre-existing repository-only pending migrations; proposed CX-04 follow-up `20261129090000` after restored `20261127110139`; merged B1.5 `20261129140000` after B1. Keep the unrelated store-pause feature migration out of #103.
- **Safety:** no staging apply, dispatch, provisioning, grants, fixture/order/stock/payment writes or production operations. `main` and production remain owner-controlled.
- **Owners:** Codex 1 owns migration recovery, exact SQL mapping, manifest and test numbering; Codex 2 owns independent review/integration of #100, #102 and #103 after exact-head CI; Claude 10 coordinates. No repeat #96 audit.

---

# Current migration recovery checkpoint — 2 Dec 2026

> This is an in-progress source-restoration PR, not a staging apply or a claim that clean replay has passed.

- **Owner:** Codex 1. **PR:** #103. **Branch:** `codex1/staging-migration-history-recovery-20261202`. **Base:** `web-portal` at `3672dac4a61000b4011fd3d4cb186b5ec8896d8b`; branch synchronization includes the already-merged #91 migration/test.
- **26 canonical migration files restored** using exact applied staging ledger version/name identities: 20 from PR #32, 2 from #69, 1 from #75, 3 from #76.
- **Manifest:** 88 expected migration files: 60 prior files + 26 restored applied sources + proposed CX-04 follow-up + merged B1.5. The B1.5 migration is not applied to staging.
- **Tests:** 24 domain-named SQL regression tests + FIN-02A concurrency shell test; provider-neutral 035, universal-access 039 and B1.5 059 are explicitly wired. Exact-head clean replay and complete Database tests remain pending on the refreshed branch.
- **CX-04 residual:** postgres default privileges and current-table MAINTAIN are addressed by the proposed follow-up, but 16 supabase_admin client default ACL entries remain because postgres is not a member of that superuser role. Keep the privileged follow-up as an owner decision.
- **Safety:** no staging SQL executed, no migration applied, no workflow dispatched, no role grants/provisioning, no data writes, and no production action.

 Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Updated 30 Nov 2026 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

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
- **26 staging-applied source mappings located and canonical files restored on Codex 1's recovery branch:** 20 from #32, 2 from #69, 1 from #75, 3 from #76. Canonical filenames use the exact staging ledger version+name. SQL comparison previously established 23 byte-identical bodies, CX-04/CX-01 newline-only differences, and PAY-01 executable-body equivalence after removing comments/outer transaction wrapper. Clean replay and regression-test wiring remain pending.
- The current staging head/version list above is historical evidence only; it is not authorization for new writes.

### Repository / PR state (pending integration; versions and test labels may require reconciliation)
| Work | PR / state | Migration / tests | Notes |
|---|---|---|---|
| B1 Universal Access | #49 merged | `20261129070000_universal_access_catalog_and_my_access`; test 039 | Pending staging apply; introspection only, not authorization |
| R24/R25 + CX-04 default ACL | #69 open; `20261129090000_cx04_public_table_default_privilege_hardening.sql` is now proposed in #103; `20261129080000` store-pause/name remains separate | `cx04_public_table_privilege_trim_checks.sql` (domain name) | CI exposed existing MAINTAIN grants; follow-up revokes on existing tables and postgres defaults. Staging read confirms `supabase_admin` defaults remain because postgres is not a member; privileged follow-up still required. No staging apply. |
| CX-16 moderation | #86 open draft | proposed `20261129100000`; test 044 | Restamp/stack and CI/review pending |
| PAY-01B shared core guard | #87 open draft | `20261129110000_payment_core_manual_bank_guard.sql`; test 045 | Stacked on #75; not staging-applied; P1 search_path review issue must be resolved |
| CX-17 variant-options schema | #88 merged into #87 branch | migration pending; test 058 | Not staging-applied; reconcile wider variant migration (#32) history |
| B1.5 audited QA provisioning | #91 merged | `20261129140000_universal_access_qa_provisioning_b15.sql`; test 059 | Codex 2 formal approval on exact merged head; NOT applied to staging; provisioning remains separately owner-authorized. |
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
| B1.5 provisioning | PR #91 merged into `web-portal`; migration remains NOT applied. PR #97 did not apply B1.5, grant roles or authorize staging writes. Provisioning remains blocked pending explicit owner-authorized manual staging workflow dispatch. |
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
| **Codex 1** | Equal full-stack contributor/integrator; #96 audit complete | Own #103 source recovery, 26 exact ledger identities, 88-file manifest, 24 domain SQL tests + concurrency test, test 035/039/059 wiring and exact-head clean-replay CI. Resolve/record CX-04 privileged ACL gap; no staging writes. |
| **Codex 2** | Full-stack contributor/integrator; #91 merged | Independently review #100, #102 and #103 on final synchronized heads after exact-head CI; own one-at-a-time integration sequencing. No staging writes without explicit owner authorization. |

## QA-REC-01 handoff — 30 Nov 2026
- **Credential source:** `docs/WORKFLOW/staging-qa-credentials.json` on `web-portal`, added by owner-authorized PR #97 (merge `cc08c7d`). It contains the existing eight disposable staging identities. This is a deliberately narrow exception for this exact owner-authorized fixture file; do not reproduce its passwords in other files, comments, chat handoffs, logs or screenshots. Do not use these credentials against production.
- **Identity preservation:** reuse the eight existing Auth users. No password reset, recreation, rename, deletion or identity replacement. Last verified staging snapshot: all eight email-confirmed and `profiles.role='customer'`; intended-role labels are not actual authorization.
- **Shopflow seller:** existing `connexabot@gmail.com` Google OAuth identity; do not attempt password login or reset. Its seller context comes from the existing merchant profile/store ownership and still needs an actual authenticated UI E2E session.
- **B1.5 gate:** #91 is merged into `web-portal`; Codex 2 formal approval and required CI were recorded on exact merged head. #96 audit is complete and integrated. PR #97 did not apply a migration or change staging roles. No staging workflow dispatch, migration apply, role assignment, provisioning, fixture/order/stock/payment mutation until the owner explicitly authorizes that exact staging operation.
- **Next sequence:** (1) finish #103 migration restoration, manifest and exact-head clean replay; (2) obtain explicit owner authorization for the exact six-file staging batch and approved manual dispatch before any apply/provisioning; (3) verify actual access contexts read-only; (4) Claude 1 runs buyer/seller E2E using existing identities/data, Claude 9 records cross-role/device evidence. If access is not authorized/available, keep E2E blocked rather than simulate permissions.

## Owner actions outstanding
- Confirm the next staging workflow dispatch and its exact scope before any provisioning or data writes.
- S23 phone check: after a failed photo upload run `JSON.stringify(EVUpload.last)` in the console and send it.
- Confirm the staging email template shows the 6-digit code (needed for #83 recovery).
- Hot 70 device test of native Google sign-in (APP-13).
- Give each integrator its own GitHub identity (rule 7), and enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity).
