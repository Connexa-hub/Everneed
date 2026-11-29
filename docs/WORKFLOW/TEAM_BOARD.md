# Team board: Claude 1-10, Codex 1 and Codex 2
**Planner/coordinator: Claude 10 | Integrators: Claude 10 and Codex 2 | Updated 29 Nov 2026 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for claims, reviewers, decisions and merge SHAs. Find your row, do **Now**, then **Next**. Backend asks live in `docs/WORKFLOW/CODEX_REQUESTS.md`. Operating rules are in `AI_PROTOCOL.md`.

## Who does what
| Contributor | Role |
|---|---|
| Claude 10 | Master planner and coordinator. Reviews and merges frontend, docs and CI PRs. Reviews Codex PRs for frontend fit and integration. Assigns work. Does not write SQL |
| **Codex 1** | Full-stack contributor and integrator. Backend history owner (migrations to date, staging audits, fixtures). Primary on B1 apply and B1.5 provisioning |
| **Codex 2** | Full-stack contributor and integrator (new). Independent reviews, merges after checks, backend and frontend tasks, CI improvements, conflict resolution. Claims unblocked tasks itself and records them here |
| Claude 1-9 | Frontend specialists (lanes below). May read the backend, never change `supabase/` |

## Review and merge rules (the model in force)
1. **Author never merges or approves their own PR.** Every PR needs a reviewer who is a different contributor. The reviewer writes `Reviewed by: <name>` in a PR comment.
2. **Who reviews whom.** Claude 1-9 PRs: Claude 10 or Codex 2. Codex 1 PRs: Codex 2, plus a Claude 10 frontend-fit check where the UI reads it. Codex 2 PRs: Codex 1 for backend, Claude 10 otherwise. Claude 10 PRs: Codex 2.
3. **Merge conditions:** required checks green on the *current* head ("Install and test", "Database tests"), branch up to date with `web-portal`, no blocking review thread, PR description matches the diff, and for migrations the line `Applied to staging: YES/NO — version(s)`.
4. **One merge at a time.** The integrator posts `Merging #N` on the PR, merges, then updates the next branch. GitHub's up-to-date rule also forces this.
5. **Migrations:** one named backend owner per PR and a different reviewer. Versions are assigned from the register below. Staging apply is done by the backend owner after merge and reviewer sign-off. Production: owner only.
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
#48 S23 photo upload `bdc5263` · #53 QA-01 `6f139f6` · #46 CI merge_group `91c9e92` · #60 Codex requests `33c761d` · #64 board `5840ed3` · #72 QA-02 `2f439fa` · #44 seller bundle `b23d8b6` · #54 store settings `26697e7` · #71 access adapter `f86c855` · #82 QA-03 `f9fab03` · #78 notifications `f24730f` · #83 password recovery `e9abf09` · **#49 B1 universal access `178f8e6`** · #50 FIN-02 contract `48b9b1d`

## Migration register (single place for versions and test numbers)
B1 is merged but **applied to staging: NO** (`20261129070000_universal_access_catalog_and_my_access`). Staging head is `20261128060724`.
| Order | Item | Version | Test | State |
|---|---|---|---|---|
| applied | CX-04, CX-01, PAY-01, PAY-02 | `20261127110139`, `…123323`, `20261128053053`, `…060205/60320/60724` | 040 PAY-01, 041 PAY-02 | In staging, repo PRs open (#75, #76) |
| 1 | B1 | `20261129070000` | 039 | Merged, not applied |
| 2 | R24/R25 store pause and unique names (#69) | `20261129080000` | 043 | Re-stamp pending |
| 3 | CX-04 default privileges (#69) | `20261129090000` | 042 | Re-stamp pending |
| 4 | CX-16 (#86) | `20261129100000` | 044 | Re-stamp pending |
Merge order: #75, #76, #69, #86. Test file numbers are labels; execution order follows migration history.

## Backend status
| ID | Status |
|---|---|
| CX-01 fixtures | Done on staging (10 orders, hub states, 22 ledger rows, 1 dispute). Doc and bug fixes in #62 (waits on #69/#61) |
| CX-02 `my_access()` | B1 merged. Not applied to staging. Frontend adapter (#71) merged |
| CX-03 dispatcher contract | Design merged (#50). Implementation follows B1 |
| CX-04 privileges | Partial on staging. Default-ACL work in #69. `supabase_admin` defaults need an owner with admin rights |
| CX-09 store edits | **Closed.** Ordinary profile edits need no re-review; rename audited under #69 |
| CX-15 | Fresh stock or QA product for shopper checkout tests. Open |
| B1.5 provisioning | Next backend PR after B1 is applied. Unblocks staff and seller roles for the 8 QA users |
| QA users | 8 exist at `@everneed.test`, all still `customer`. Passwords are local to the owner only |
| Production gate | Turn on Supabase Auth leaked-password protection before launch |

## Assignments
| Contributor | Work | State |
|---|---|---|
| Claude 1 | S23, S11 (#54), S12 (#78) merged | Next: verify seller orders against fixtures with the owner's seller account, then link `/portal/earnings` once #57 merges |
| Claude 2 | #44, #71, #83 merged | **#74 route base and Android Back conflicts with `web-portal`.** Merge `web-portal`, keep everything from it |
| Claude 3 | #55 draft, #79 draft | Needs CI green and the owner's device checklist. No stock on fixture products until CX-15 |
| Claude 4 | #80 draft | Admin seam and orders monitor. Needs description, screenshots, CI. Blocks Claude 5, 6, 7 |
| Claude 5 | #56 ready, #84 draft | **#56 conflicts** (`ds-lazy.js`). Merge `web-portal`, keep both entries. #84: assigned-delivery-only access, no invented states |
| Claude 6 | #57 draft | Needs CI, screenshots, then ready |
| Claude 7 | #58, #81 drafts | Needs CI, screenshots |
| Claude 8 | #59, #85 drafts | #59 description must match its diff; #85 is stacked on it |
| Claude 9 | QA-01, QA-02, QA-03 merged | Next: staging E2E once roles exist; real-device checks |
| **Codex 1** | B1 merged | Apply B1 to staging after replay. Then B1.5 provisioning, CX-15. Refresh #75, #76, #69, #86 per the register |
| **Codex 2** | Joining | Claims: (1) independent review of #75 and #76; (2) migration check that derives its list from `supabase/migrations/` so PRs stop colliding; (3) resolve #56 and #74 on the builders' branches if those sessions do not respond, with the builder's consent recorded. Records each claim in this table |

## Owner actions outstanding
- Give QA credentials to the sessions that need them, privately. Never commit them.
- S23 phone check: after a failed photo upload run `JSON.stringify(EVUpload.last)` in the console and send it.
- Confirm the staging email template shows the 6-digit code (needed for #83 recovery).
- Hot 70 device test of native Google sign-in (APP-13).
- Give each integrator its own GitHub identity (rule 7), and enable leaked-password protection before launch.

## Known PR sprawl (nothing closed without owner OK)
#36, #40, #43 (native Google sign-in; APP-13 already on `web-portal`), #41 (superseded by #44), #42 (Claude 3 ports the payment part), #32 (variant checkout, backend-blocked), #38 (seller accept deadline, backend), #61 and #62 (absorbed by #69 once it proves parity).
