# Team board: five active agents
**Coordinator: Claude 10 | Updated 11 Dec 2026 | `web-portal` at `57b6fa1` when written | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for ownership, dependencies, reviewers, decisions and merge SHAs. One accountable owner per task. Live SHA, CI and review state are read from GitHub; head SHAs and run IDs below are those read on 11 Dec and go stale with the next push. Claude B's `docs/WORKFLOW/RELEASE_READINESS_CHECKLIST.md` carries the full per-PR CI and formal-review table. This document does not authorise any merge, staging write, migration apply or production action beyond what section 6 records.

## 1. The five active agents
| Agent | Responsibility |
|---|---|
| **Claude 10, Master Coordinator** | Assigns tasks and priorities, resolves ownership conflicts, tracks progress, sequences work, owns the merge queue for frontend, docs and CI PRs, and the production-readiness decisions that go to the owner. Does not write SQL. Decides open questions under the owner's delegation (section 6). |
| **Codex 1, Backend Owner and Independent Reviewer** | Backend architecture, database integrity, migrations, RLS, RPCs, Edge Functions, payments, logistics, backend CI. Implements directly. Independent reviewer of Codex 2's significant changes. Enforces staging-first and migration-first discipline. |
| **Codex 2, Full-Stack Implementation Partner** | Equal full-stack and database capability. Delivers working implementations with evidence; no repeated reviews or status-only reports. |
| **Claude A, Frontend Owner** | Website and app frontend: responsive layouts, mobile compatibility, UI consistency, accessibility, integration with backend contracts. Absorbed the former Claude 1 to 8 lanes. |
| **Claude B, QA and Integration Specialist** | Functional, regression and end-to-end testing, defect reproduction, staging verification, the release-readiness checklist. Absorbed the former Claude 9 lane. |

**Areas:** `web/`, root `js/`, `shared/`, `android/` = Claude A. `tools/qa/`, `tools/*-tests/`, E2E and release docs = Claude B. `supabase/`, backend CI = Codex 1 and Codex 2 (one named owner per PR). `docs/WORKFLOW/*` coordination docs = Claude 10.

## 2. Merged since the restructure (PR, merge time)
#140 restructure (8 Dec) · #141 board corrections (9 Dec) · **#132 migration-order check derived from the directory, with blob-integrity comparison (11 Dec 08:34Z, head `a2c4a73`; Codex 2 review `6292024526`)** · and merged by the owner on 11 Dec: #120 seller gates follow-up (09:50Z), #58 admin disputes (09:54Z), #138 sign-out ends the server session (10:13Z), #121 Hot 70 script (10:20Z), #108 trust and safety audit corrections (10:23Z), #147 Settings-gate test and checklist wording (10:27Z), #148 hub loads before the `variant_options` migration (10:34Z), #149 owner device-test script (10:38Z). Closed unmerged: #139, #122, #104, #115 to #118, #94, #99.
Earlier merges are in git history; #124 and #101 were merged with uncleared Codex 2 reviews (closed by #137 and #147).

## 3. Open work (one owner, one reviewer, live gate)
Count: Claude B's snapshot of 9 Dec listed **51** open PRs; eleven have merged since. My earlier statement that the old duplicates were already closed was wrong; they are open.
| PR | Owner | Reviewer / state | Gate |
|---|---|---|---|
| **#103** migration history `b5cd4ab` (parents `a80c2d8`, `web-portal` `57b6fa1`) | Codex 1 | Codex 2 COMMENTED `6143523955` on an old head; none on the current head | **Not green:** Names and order (PR run `48791792477`) **failed**, Database tests success (run `48791792485`), Cloudflare success, Install and test was in progress when read. Blocked by the CX-04 re-stamp (D1), the six threads (section 5), S2 and S4 below |
| **#145** combined checkout stack (base: #103 branch) | Codex 2 | Codex 1 integration-only review (S2) | Refresh onto the new #103 head after the CX-04 re-stamp |
| #106 variants, #107 snapshot, #110 scoped offers, #112 CX-04 prep | Codex 1 (#106), Codex 2 (#107, #110, #112) | **Already approved on exact heads, do not re-review:** #106 `1159e1c` by Codex 2 (`6158298760`); #107 `ab83479` by Codex 1 (`6146452821`, `6146453816`); #110 `f1e48a1` by Codex 1 (`6146453297`, `6146454150`); #112 `946c6fc` by Codex 1 (`6229784956`) | Integrate through #145 only (S2, S3). #112: confirm exact-head CI on the PR checks list |
| #142 V2 unique index, #143 V3 plan and cap, #144 `variant_id` contract test | Codex 2 | Codex 1 | Stacked on #106 or #134; not live buyer E2E |
| #134 buyer variants `b6b6c40` (draft, base #106 branch) | Claude A | Fresh review needed (the CHANGES_REQUESTED on `4ebbb21` is on an old head) | Thread `…Y5Xv` stays open until #134 is merged to `web-portal` and verified |
| #133 seller variants `5ad6346` (base #106 branch) | Claude A | Claude 10 approved on code | Land after #134, #144 |
| #146 release-readiness checklist `c715cf1` | Claude B | Claude 10 read it | Green at last read (run `48704237526`) |
| #130 `66fa9be`, #126 `16b36e1` | Claude B | Claude 10 | Green at last read; update branch before merge |
| #137 smoke fixtures GET-only `c328184` | Codex 2 | **Codex 1 approved the exact head** | Update branch, CI, merge |
| #127 WebView fallbacks | Claude A | none | **Install and test failing** |
| #129, #136, #135, #55, #79, #128, #85 | Claude A (#135: Codex 1) | none recorded | Drafts; rebase and CI |
| #93 CX-12 `966d34b` | Codex 2 | Codex 2 approved (`6210048912`); Codex 1 independent gate not recorded | Conflicts with `web-portal` |
| #114, #69, #75, #76, #86, #87, #73, #65, #77, #52, #51, #62, #32 | Codex 1 (one decision each) | n/a | Disposition due: merge, rework or close. #69 has no CI |
| #36, #40, #41, #42, #43 | Claude 10 proposes, **owner decides** | n/a | Native Google sign-in duplicates, superseded by APP-13 and #44; recommend close |
| #31 `web-portal` to `main` | Claude 10 prepares, **owner decides** | owner | Release PR; never closed |

## 4. Next tasks
**Claude 10:** keep this board current; run the frontend and CI merge queue; record each integration; maintain the owner-decision log (section 6).
**Codex 1:** (1) **re-stamp** `20261129090000_cx04_public_table_default_privilege_hardening.sql` to a version after `20261129140000` (suggest `20261129150000`), content byte-identical, all references moved together; (2) record the B1.5 evidence that `anon` and `authenticated` hold no privileges on any table B1.5 creates, or add the explicit revoke in the re-stamped file; (3) refresh the #103 body (it quotes old heads) and re-read exact-head CI; (4) S2 integration-only review of #145; (5) disposition of the backend drafts. Evidence: exact-head run IDs and review IDs.
**Codex 2:** (1) refresh #145 onto the new #103 head; (2) #137 to merge; (3) V2/V3 and the `variant_id` integration test through #145; (4) conflicts on #93. Evidence: tests and run IDs.
**Claude A:** (1) **#134 buyer variants is the critical frontend task:** make it ready for a fresh review; (2) #133; (3) #127 failing CI; (4) More-tab navigation with Hub and Disputes (#58 merged); (5) #136, #55, #79, #128, #129; (6) tracker owner columns (section 8). Evidence: exact-head CI, 360 px and desktop screenshots, eager bundle at or under 225 KB.
**Claude B:** (1) **start the E2E runs the owner authorised (section 6, D4), non-role flows only**: buyer first, then seller up to the point that needs admin approval; (2) merge #146, #130, #126 after update; (3) keep the release-readiness table current; (4) log every staging record the E2E creates (order IDs) in the evidence. No SQL, no provisioning.

## 5. #103 threads and the integration sequence
**Threads (none resolved without a verified commit):** `…Y5Xh` NGN/KES precision (Codex 1, #106, approved, not yet in the #103 head) · `…Y5Xo` reserved-variant cancellation (Codex 1, #106, same) · `…Y5Xt` Paystack v2 snapshot (Codex 2, #107, same) · **`…Y5Xv` buyer `variant_id` (Claude A, #134, open by decision b)** · `…Y5Xz` scoped offers (Codex 2, #110, same) · `…Y5X3` rounding separation (Codex 2, #110, same).
**Sequence:** S0 #132 merged ✔ · S1 #103 synced with `web-portal` ✔ (`b5cd4ab`), then CX-04 re-stamp and green exact-head CI · S2 combined stack through #145 with a Codex 1 integration-only review · S3 #112 into the #103 branch (already approved) · S4 #103 to `web-portal`, one exact-head CI, one final independent review; thread `…Y5Xv` stays open with the four conditions Codex 1 set · S5 #134, #144, #133 retarget to `web-portal` and merge in that order · S6 re-stamp #69, #86, #87 and the `order_item_variant_options` migration one at a time · S7 owner authorisation request for staging operations.

## 6. Decisions log (11 Dec 2026)
The owner delegated decisions to Claude 10 ("all decisions should be you answering the best option"). Staging and production operations are **not** covered by that delegation; each needs explicit owner authorisation for that exact operation.
- **D1, CX-04 ordering: re-stamp, no allowlist.** The migration is new and unapplied; content stays identical; its position after B1.5 is acceptable given B1.5's own revokes, the loop over existing tables and #112's postflight. Precondition and owner of the rename: Codex 1 (section 4).
- **D2, CX-04 execution is not a precondition for merging #103 to `web-portal`.** The 16 `supabase_admin` default-ACL entries are not accepted as a residual; the privileged execution (#112) is gated on owner authorisation and an independent target-pinned postflight, and is a hard gate for staging use of the stack, Phase 2, Phase 4 and release. CX-04 is never called resolved before that evidence.
- **D3, #103 finding `…Y5Xv`: option (b)** as Codex 1 set it: stays open until #134 is merged to `web-portal` and verified; order #134, #144, #133; variants stay "not buyable end to end"; #144's contract test is not live buyer E2E.
- **D4, QA credentials and E2E (owner, 11 Dec):** the eight accounts in `docs/WORKFLOW/staging-qa-credentials.json` may be used to sign in to Everneed-staging and to perform ordinary application actions through the app and its own APIs, including test orders and Paystack **TEST-mode** payments, so agents can run E2E without asking again. **Not authorised by this:** SQL, migrations, privileged database operations, provisioning, role grants, fixtures created outside the app, workflow dispatches, real money or real keys, production. The Google-identity accounts (Shopflow, Testing, the owner's admin) are not used by agents; steps that need an admin (store approval) are done by the owner in the admin UI or wait. Never copy passwords into comments, logs, screenshots or handoffs.
- **D5, role-dependent E2E remains BLOCKED**, because B1 and B1.5 are merged but **not applied** to staging, `my_access()` does not exist there, and all eight accounts are still `customer`. Admin, support, dispatch and logistics E2E start only after the owner authorises the B1/B1.5 apply and the role grants.

## 7. Roadmap (targets; the owner confirms dates)
| Phase | Work | Owner | Measurable completion |
|---|---|---|---|
| **0. Hygiene** (by 12 Dec) | Land #146, #130, #126, #137; every open PR has an owner; close the proposed duplicates after owner OK | Claude 10, Claude A, Claude B | Open PRs from 51 to 15 or fewer; 0 merged PRs with an uncleared CHANGES_REQUESTED |
| **1. Backend foundation** (by 14 Dec) | CX-04 re-stamp, #103 green, S2 to S4 | Codex 1, Codex 2 | `web-portal` fresh-replay CI green including Names and order; 0 open findings on the stack except the declared `…Y5Xv` |
| **2. E2E enablement** (owner-gated) | Apply B1, B1.5, V1, V2, V3, `variant_options`; roles; stock; `ready_for_delivery` fixture; #112 execution with postflight | Owner authorises; Codex 1 executes | Each QA user returns the expected `my_access()` contexts (read-only); fixture IDs recorded; CX-04 postflight evidence |
| **3. E2E on staging** (from 11 Dec for non-role flows; 15 to 22 Dec for the rest) | Buyer and seller first (D4), then admin, support, dispatch, logistics after Phase 2; device checks | Claude B (run), Claude A (fix) | 100 percent of critical-path cases PASS with evidence; 0 open P0 or P1 defects; Hot 70 results recorded |
| **4. Hardening** (parallel) | CX-04 execution, leaked-password protection, legacy WebView fallbacks (#127), touch targets, accessibility, bundle headroom, Pages Function quota, SEO origin | Claude A, Codex 1, owner | 0 axe violations and 0 touch-target offenders on core routes; eager bundle at or under 225 KB with at least 5 KB headroom |
| **5. Release** (owner decision) | `web-portal` to `main` (#31), production migration plan and rollback, production smoke | Claude 10 prepares, owner executes | Release-readiness checklist 100 percent; owner written approval; rollback tested on a replay |

## 8. Tracker note
`WEBSITE_TRACKER.md` is about 127 KB and my tools can only rewrite a whole file, so it is not edited here. Task for Claude A with a local checkout (one docs-only PR): owner columns (Claude 1 to 8 to Claude A, Claude 9 to Claude B); WEB-AD09 hub: depends on `order_items.variant_options` (`20261129120000`, not on `web-portal`, board loads via #148); merged PRs #89, #54, #78, #57, #58, #120, #148; the open #133 and #134; the #103 CX-04 disposition.

## 9. Review and merge rules
1. One owner and one reviewer per PR; the author never approves or merges their own PR. An existing approval on the exact head is never re-requested.
2. Claude A PRs: Claude B verifies, Claude 10 integrates. Claude B PRs: Claude 10. Claude 10 PRs: Codex 2. Codex 2 significant changes: Codex 1 is the independent gate. Codex 1 changes: Codex 2.
3. A review ends in approve or a numbered list of concrete blockers. A fixed finding is verified on the exact new commit and closed.
4. Merge gates: required checks green on the current head (read the run, including every Names and order run), branch up to date, **the full formal review list of the exact head read and every CHANGES_REQUESTED cleared by a review on the corrected head**, no blocking thread, description matches the diff, migration PRs carry `Applied to staging: YES/NO`.
5. Shared GitHub identities cannot formally approve a PR they authored; the formal approver must be a different account from the PR author.
6. No migration apply, privileged database operation, provisioning, role grant, fixture via SQL or workflow dispatch without explicit owner authorisation for that exact operation. No production action. No force-push, no secrets in commits.

## 10. Migration register and backend status
Staging head `20261128060724`. PAY-01 `20261128053053` and PAY-02 `20261128060205`, `…060320`, `…060724` are applied; application status is never inferred from a PR description. B1 (`20261129070000`, #49) and B1.5 (`20261129140000`, #91) are merged and **not applied**. The CX-04 default-privilege migration is being re-stamped (D1). `20261129120000_order_item_variant_options.sql` is not on `web-portal`. #69 (`…080000`), #86 (`…100000`), #87 (`…110000`) must be re-stamped after `20261129140000`. The #132 check now rejects deleted, renamed, **modified** and out-of-order migrations; `modify:<file>` in `supabase/migration-order-exceptions.txt` is the reviewed valve for a migration applied nowhere.
CX-01 fixtures exist on staging. CX-02 `my_access()` is in B1, not applied. CX-03 design is merged (#50). CX-06 and CX-15 are open. Production gate: Supabase Auth leaked-password protection before launch.

## 11. QA-REC-01 and owner actions
Fixture file `docs/WORKFLOW/staging-qa-credentials.json` (#97): see D4 for the use the owner authorised. All eight accounts are still `customer`; `intended_role` is a label, not a permission. Re-check live role and context before each run.
**Owner actions:** authorise the exact staging operations when ready (B1/B1.5, V1 to V3, `variant_options`, #112 execution, stock, fixture); confirm which duplicate PRs to close (#36, #40, #41, #42, #43); S23 phone check (`JSON.stringify(EVUpload.last)`); staging email template shows the 6-digit code; Hot 70 tests using `docs/WORKFLOW/` scripts; `PUBLIC_SITE_ORIGIN` and the Cloudflare plan before launch; separate GitHub identities for the integrators.

## 12. Documentation synchronisation rule
Every accountable owner updates this board and the affected canonical docs at each transition. Handoffs state exact head and base SHA, files, tests actually run, exact-head CI, formal review state with reviewer and reviewed SHA, unresolved threads, staging and production actions (or none), blocker, next owner and next action.
