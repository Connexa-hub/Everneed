# Team board: Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Updated 2 Dec 2026 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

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
| B1.5 audited QA provisioning | #91 open, ready; #96 merged into #91 | `20261129140000_universal_access_qa_provisioning_b15.sql`; test 059 | **Owner: Codex 2. Independent reviewer: Codex 1.** #96 approval `6138568133` covers exact remediation head `fa0a5cf6d9df07138b90b56d967ea91e476c783e`; #96 merged into #91 at `992c655410e3e7d29907c4245bc27bad37115a7a`. Implementation head `8b705fa05919e83543ce2c2b2b59ad39de4faa55` passed all required checks; subsequent commits are documentation-only status reconciliations. Current exact head and checks are maintained in live PR #91 metadata/comments to avoid a self-referential SHA in this board. Last comparison showed 0 behind. Codex 2 integration approval recorded; Codex 1 combined-#91 review is the only outstanding review gate. Applied to staging: NO. |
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
| B1.5 provisioning | **Integrated and CI-green; merge awaits Codex 1's independent #91 review.** Implementation head `8b705fa05919e83543ce2c2b2b59ad39de4faa55` passed all required checks; later commits are documentation-only. Current exact-head checks and SHA are in live PR #91 metadata; branch was 0 behind at last comparison and no unresolved review threads remain. #96 approval is complete and unchanged. PR #97 only published the QA fixture; no B1.5 migration, role grants or provisioning have occurred. Applied to staging: NO — `20261129140000_universal_access_qa_provisioning_b15`. |
| QA users | 8 existing `@everneed.test` identities; last read-only staging verification found all 8 `profiles.role='customer'`. Their `intended_role` values in `docs/WORKFLOW/staging-qa-credentials.json` are fixture labels only, not granted permissions. Owner-authorized PR #97 merged the disposable QA credential file to public `web-portal` (`cc08c7d`); agents must use it only for staging QA, never copy passwords into board/comments/logs or use them against production. No identities were recreated, reset, renamed or deleted. Re-check live role/context before each E2E run. |
| Production gate | Turn on Supabase Auth leaked-password protection before launch |

## Assignments
| Contributor | Work | State |
|---|---|---|
| Claude 1 | S23, S11 (#54), S12 (#78) merged | **E2E pending/blocking B1.5 role activation + owner-authorized staging workflow.** While blocked, finish non-E2E seller UX/API contract review, inspect fixtures read-only, prepare reproducible checklist, close independent UI/CI/accessibility issues; no test orders or data mutations. |
| Claude 2 | #44, #71, #83 merged. **#74 (X2-03/04) conflict resolved 2 Dec, head `01ecdb1`**, merges cleanly with `web-portal` @ `3672dac`; waiting for CI and Claude 10 to merge. Device check of reload and Back is the owner's | **Next:** (1) X2-04 shared session refresh lock and logout propagation (shopper `js/supa.js` + `shared/supa.js`); (2) X2-05 ownership gate and Shop / My Store switch, blocked on `my_access()` applied to staging (CX-02); (3) native CSV save adapter for #57 earnings export; (4) return deep link entry in `android/` for #55, blocked on CX-07 redirect setup. **Flag:** `docs/WORKFLOW/staging-qa-credentials.json` holds 64-character `password` fields; if real, rotate them (history keeps them) |
| Claude 3 | #55 draft, #79 draft | Needs CI green and the owner's device checklist. No stock on fixture products until CX-15 |
| Claude 4 | #80 draft | Admin seam and orders monitor. Needs description, screenshots, CI. Blocks Claude 5, 6, 7 |
| Claude 5 | #56 ready, #84 draft | **#56 conflicts** (`ds-lazy.js`). Merge `web-portal`, keep both entries. #84: assigned-delivery-only access, no invented states |
| Claude 6 | #57 draft | Needs CI, screenshots, then ready |
| Claude 7 | #58, #81 drafts | Needs CI, screenshots |
| Claude 8 | #59, #85 drafts | #59 description must match its diff; #85 is stacked on it |
| Claude 9 | QA-01, QA-02, QA-03 merged | **Cross-role E2E pending/blocking B1.5 role activation + owner-authorized staging workflow.** In the meantime, audit test checklist/evidence templates, verify frontend permission UX against contracts, and do independent responsive/device checks; no simulated grants or data writes. |
| **Codex 1** | B1 merged; backend audit/replay coordination | **#96 independent review complete:** approval `6138568133` at exact head `fa0a5cf6d9df07138b90b56d967ea91e476c783e`; no repeat needed because that implementation is unchanged in #91. **Current action:** independent review of combined PR #91; exact current SHA and changes since the last review are in the latest PR discussion comment. Confirm integration against current base and identify only new concrete blockers. No staging apply/provisioning. |
| **Codex 2** | Full-stack contributor/integrator | **B1.5 stack owner:** #91 base + merged #96 remediation. Implementation head `8b705fa05919e83543ce2c2b2b59ad39de4faa55` passed all required CI; subsequent commits are docs-only. Current exact-head CI and SHA are in PR metadata; branch was synchronized (0 behind) at last comparison. Codex 2 integration approval recorded. Next: coordinate Codex 1's #91 review, then announce/merge #91 if approved and gates remain green. After merge, prepare owner-authorized staging runbook; no staging writes without exact owner authorization. Then canonicalize CX-12 (#93/#94). |

## QA-REC-01 handoff — 30 Nov 2026
- **Credential source:** `docs/WORKFLOW/staging-qa-credentials.json` on `web-portal`, added by owner-authorized PR #97 (merge `cc08c7d`). It contains the existing eight disposable staging identities. This is a deliberately narrow exception for this exact owner-authorized fixture file; do not reproduce its passwords in other files, comments, chat handoffs, logs or screenshots. Do not use these credentials against production.
- **Identity preservation:** reuse the eight existing Auth users. No password reset, recreation, rename, deletion or identity replacement. Last verified staging snapshot: all eight email-confirmed and `profiles.role='customer'`; intended-role labels are not actual authorization.
- **Shopflow seller:** existing `connexabot@gmail.com` Google OAuth identity; do not attempt password login or reset. Its seller context comes from the existing merchant profile/store ownership and still needs an actual authenticated UI E2E session.
- **QA seller accounts (read-only check, 1 Dec):** `qa.seller01` and `qa.seller02` both remain `profiles.role='customer'` and own no row in `stores.owner_id`. Do not fabricate store memberships. If E2E must use these two accounts, real store onboarding/ownership is a separate owner-authorized staging data write; otherwise seller E2E uses the existing Shopflow Google OAuth identity.
- **B1.5 gate:** PR #96 is merged into PR #91 after Codex 1 formally approved exact #96 head `fa0a5cf6d9df07138b90b56d967ea91e476c783e` (review `6138568133`; complete, do not repeat). PR #91 is synchronized with `web-portal` (0 behind at last comparison); exact current SHA and CI are maintained in live PR metadata/comments. Implementation head `8b705fa...` passed all required CI. Codex 2 integration approval is recorded; Codex 1's independent combined-#91 review is the remaining merge gate. PR #97 did not apply a migration or change staging roles. No staging workflow dispatch, migration apply, role assignment, provisioning, fixture/order/stock/payment mutation until the owner explicitly authorizes that exact staging operation.
- **Exact staging gate (still NOT authorized):** a read-only migration-ledger comparison on 2 Dec found FIVE pending repository migrations, in exact order: `20261123030000_official_store_public_visibility`, `20261123040000_authenticated_rpc_acl_final_hardening`, `20261123050000_restrict_seller_catalog_rpcs`, B1 `20261129070000_universal_access_catalog_and_my_access`, then B1.5 `20261129140000_universal_access_qa_provisioning_b15`. Staging currently ends at `20261128060724_admin_order_directory_indexes`. The prior two-migration authorization does NOT cover this five-migration batch. Obtain fresh explicit owner authorization for this exact ordered list before using `.github/workflows/staging-db.yml` (`Staging database`) with `confirm_staging=APPLY` on project `vjiadqygpyebpisxslbx`. The workflow applies migrations only; invocation of `private.provision_staging_qa_access()` through the staging service_role path requires a separate explicit owner authorization. Then verify `my_access()` read-only. No production, identity reset, fixture/order/stock/payment writes.
- **Next sequence:** (1) Codex 1 completes the already-requested independent review of current combined PR #91 head; only new changes or a specific new defect justify further review; (2) Codex 2 merges #91 after approval and confirming current-head gates; (3) obtain exact owner approvals above before staging writes; (4) verify actual access contexts read-only; (5) Claude 1/Claude 9 run only authorized E2E work and record evidence. If access is not authorized, keep E2E blocked rather than simulate permissions.

## Owner actions outstanding
- Confirm the next staging workflow dispatch and its exact scope before any provisioning or data writes.
- S23 phone check: after a failed photo upload run `JSON.stringify(EVUpload.last)` in the console and send it.
- Confirm the staging email template shows the 6-digit code (needed for #83 recovery).
- Hot 70 device test of native Google sign-in (APP-13).
- Give each integrator its own GitHub identity (rule 7), and enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity).


## B1.5 integration checkpoint — 2 Dec 2026
- #96 is CLOSED/MERGED; Codex 1 approval `6138568133` is on exact #96 head `fa0a5cf6d9df07138b90b56d967ea91e476c783e`. It is not a pending task and must not be re-requested absent a changed implementation or concrete defect.
- Historical PR snapshot at the original implementation checkpoint (before docs-only status updates): #91 head `8b705fa05919e83543ce2c2b2b59ad39de4faa55`, 40 ahead / 0 behind; #96 remediation merge `992c655410e3e7d29907c4245bc27bad37115a7a` was integrated. This is not the current PR head; use live PR #91 metadata and its latest discussion for current SHA, base comparison and checks.
- Exact-head CI: Install and test PASS; Database tests (including test 059) PASS; Names and order PASS; Cloudflare Pages PASS; APK and CodeRabbit SKIPPED. No unresolved inline review threads. Codex 2 integration APPROVED. Codex 1 independent #91 review pending.
- Ready: migration and test implementation, replay manifest/CI wiring, audit remediation, DB contract, and PR integration. Blocked: final merge on Codex 1 #91 review. Separately blocked: staging apply/provisioning on explicit owner authorization and manual staging workflow dispatch.
- Independent work can proceed now: Claude 1/9 read-only UI/accessibility/device checks and E2E checklist prep; frontend agents can continue non-mutating work. No QA role elevation, order/stock/payment fixtures or staging writes until exact authorization.


## B1.5 staging migration reconciliation — 2 Dec 2026
- Read-only Supabase migration ledger for `vjiadqygpyebpisxslbx` currently ends at `20261128060724_admin_order_directory_indexes` (82 ledger rows). Comparing against the 61 repository migration files identifies five pending files, in repository order: `20261123030000_official_store_public_visibility.sql`, `20261123040000_authenticated_rpc_acl_final_hardening.sql`, `20261123050000_restrict_seller_catalog_rpcs.sql`, `20261129070000_universal_access_catalog_and_my_access.sql` (B1), `20261129140000_universal_access_qa_provisioning_b15.sql` (B1.5).
- The three Nov 23 files precede B1/B1.5 and must not be silently skipped when reviewing the pending list. Their contents respectively adjust official-store live visibility, revoke blanket PUBLIC EXECUTE on public SECURITY DEFINER functions, and restore explicit catalogue RPC grants.
- The previous authorization that named only B1 then B1.5 does not authorize this five-file batch. No staging workflow dispatch or database write is performed until the owner explicitly authorizes the expanded exact list.


## Migration source parity blocker — 2 Dec 2026
- Read-only staging ledger comparison found 82 applied versions vs 61 repository migration files. Five repository migrations are pending (the exact ordered five-file list above); 26 applied staging versions have no same-version repository file. The 26 exact versions and migration names are recorded in the PR #91 discussion; their SQL remains available in `supabase_migrations.schema_migrations.statements` (read-only query confirmed one stored statement per version).
- **Owner:** Codex 1 for migration-history/source reconciliation, alongside its independent #91 review. **Integrator:** Codex 2 to coordinate recovery integration and verify CI replay. Determine whether a canonical restamp mapping exists; otherwise recover exact stored SQL into versioned repository migrations in a focused change and run clean replay. Do not claim full staging-equivalent replay until reconciled.
- This is separate from B1.5 SQL review (Codex 1 found no new SQL implementation defect) and separate from the five pending migrations. No staging dispatch/apply or provisioning until migration source parity and exact owner authorization are resolved.


**Current-head reference rule:** do not hardcode the self-referential SHA of the commit that updates this board. The live PR #91 metadata and latest PR discussion comment are the authoritative exact current head/check-run record; historical implementation SHAs above are explicitly labelled as checkpoints.
