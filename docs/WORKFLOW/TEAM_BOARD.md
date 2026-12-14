# Team board: five active agents
**Coordinator: Claude 10 | Updated 14 Dec 2026 after the #103 S1 and #145 S2 branch synchronizations | `web-portal` at `d5f895c`; synchronized recovery head `5361128`; checkout integration branch head recorded on PR #145 | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for ownership, dependencies, reviewers, decisions and merge SHAs. One accountable owner per task. The 9 Dec PR table below is retained as a historical snapshot; the current checkpoint below supersedes it. Live SHA and CI state must be re-read from GitHub before each merge. This document does not authorise staging writes, migration apply or production action.

## 0. Current checkpoint — 14 Dec 2026

| PR | Current exact head / base | CI and review state | Next gate |
|---|---|---|---|
| **#103** migration recovery | Head `5361128570ddf25633dc9b10f0174b2123aef531`; base `web-portal` `d5f895caf1189a3aa98bad7f059062d139feffd8`; 121 ahead / 0 behind | Names and order PASS (run `49239798612`); Install/QA and Database PASS (run `49239798620`); Cloudflare PASS. Six original inline threads remain open; no formal approval on this exact head. | Five backend findings are integrated on #145 but remain open until verified there; buyer `variant_id` is deferred to #134/#144; CX-04 privileged execution remains owner-gated. |
| **#145** combined variant/finance integration | Current head is recorded on PR #145; base #103 head `5361128570ddf25633dc9b10f0174b2123aef531`; branch was 100 ahead / 0 behind immediately after the two-parent refresh | GitHub mergeable. Board/tracker documentation has since been synchronized; fresh exact-head CI is triggered by the latest docs commit. Codex 1 review requested; prior approval on `1d7b698` is stale. | Green exact-head CI and fresh Codex 1 review of the refreshed integration delta. |
| **#154** commercial fee policy foundation | Head `d462f9fd662dd65b1d84a275c33b7865b9495180`; base `web-portal` `d5f895caf1189a3aa98bad7f059062d139feffd8` | Install/QA, Database (including test 060), Names and order, Cloudflare PASS. Codex 1 review requested; no formal review yet. | Independent review; no rates or policy rows until owner/finance approval. |
| **#156** server-side fee checkout + DQ1–DQ3 | Current exact head is recorded on PR #156; base #145 head `eabfbb0a3f2271693670c277b0b2acf67234ee5d`; branch is 0 behind | DQ1–DQ3 backend source and tests 061–062 added; prior refreshed head `6acd72c` had green Names/order, Install/QA, Database and Cloudflare. DQ quote additions, typed conflict mapping, replay and expiry coverage are on the current #156 head; exact-head Migration, Names/order, Install/QA, Database and Cloudflare checks are green (APK skipped). Automated Codex review raised a P1 deployment/cutover finding; response and rollout gate are documented. Codex 1 fresh review requested; no formal independent review yet. | Green exact-head CI, independent security review, and frontend quote handoff; no staging apply/rates. |

**Safety:** no staging or production migration was applied; no fee-policy rows/rates were seeded; no QA provisioning, role changes, order/payment/journal writes or production actions were performed. Seller-facing fee disclosure/acceptance UI is still a follow-up before live activation.

## 1. The five active agents
| Agent | Responsibility |
|---|---|
| **Claude 10, Master Coordinator** | Assigns tasks and priorities, resolves ownership conflicts, tracks progress, sequences work so independent tasks run in parallel, owns the merge queue for frontend, docs and CI PRs, and the production-readiness decisions that go to the owner. Does not write SQL. |
| **Codex 1, Backend Owner and Independent Reviewer** | Owns backend architecture, database integrity, migrations, RLS, RPCs, Edge Functions, payments, logistics and backend CI. Implements directly. Independently reviews Codex 2's significant changes. Enforces staging-first and migration-first discipline. |
| **Codex 2, Full-Stack Implementation Partner** | Equal full-stack and database capability. Delivers working implementations with evidence for assigned frontend, backend, database and integration work. Coordinates with Codex 1 on database dependencies. No repeated reviews and no status-only reports. |
| **Claude A, Frontend Owner** | Owns website and app frontend: responsive layouts, mobile compatibility, UI consistency, accessibility, and integration with backend contracts. Absorbs the former Claude 1 to 8 lanes. |
| **Claude B, QA and Integration Specialist** | Owns functional, regression and end-to-end testing, defect reproduction and staging verification. Verifies completed work against the real requirement and reports reproducible evidence. Maintains the release-readiness checklist. Absorbs the former Claude 9 lane. |

**File and area ownership:** `web/`, root `js/`, `shared/`, `android/` = Claude A. `tools/qa/`, `tools/*-tests/`, E2E and release docs = Claude B. `supabase/`, backend CI = Codex 1 and Codex 2 (one named owner per PR). `docs/WORKFLOW/*` coordination docs = Claude 10.

## 2. Retired agents and transfer record
Claude 1 to 9 are retired from active assignment. Nothing was abandoned: every open PR and every outstanding finding has one accountable owner. Existing branches keep their names (no rename, no force-push); ownership is recorded here. New branches use `claude/agent-a/<task>` and `claude/agent-b/<task>`.
| Retired | Unfinished work (PR / branch, head seen 9 Dec) | New owner |
|---|---|---|
| Claude 1 (seller) | #120 seller gates follow-up (`2d1e12e`); #133 seller variant manager (`5ad6346`, stacked on #106, approved on code by Claude 10); **follow-up to merged #101** (see section 3); backend requests V1 to V4 and the `anon` privilege finding on `product_variants` | Claude A; V1 to V4 go to Codex 1 and Codex 2 |
| Claude 2 (app shell, native) | #138 sign-out also ends the server session (`dee74c6`); #121 Hot 70 device test script (`1c04398`); X2-05 shopper link into the seller shell (waits for B1 apply). #139 is **already closed** | Claude A |
| Claude 3 (shopper) | #134 buyer variant selection, cart and checkout payload (`4ebbb21`, draft, stacked on #106); #55 Paystack return and recovery (`ffcb70f`, draft); #79 order tracking audit (`472c6b3`, draft); #128 sign-out race (`361c7ff`, draft) | Claude A |
| Claude 4 (admin) | More-tab navigation PR (branch exists, no PR open); Hub and Disputes entries | Claude A |
| Claude 5 (logistics) | Hub nav entry; hub board verification (To dispatch tab unverified: no `ready_for_delivery` fixture, unit tests only); `ready_for_delivery` fixture request. **Corrected:** the merged `web/assets/js/ds-hub.js` explicitly selects `order_items(…,variant_options)` (its query `Q`, with a header comment that the migration must merge "before or with this file"). That column is defined only by `20261129120000_order_item_variant_options.sql` (Codex #88), which is **not on `web-portal`** (checked in `supabase/migrations/` on 9 Dec) and is not recorded as applied to staging. Until it exists, the hub board's load query is expected to fail and show its "The hub board could not load" banner. This is a real integration dependency, not an unused column. | Claude A (frontend resilience, nav), Claude B (verification), Codex 1 (migration path and fixture, authorisation required for staging) |
| Claude 6 (finance) | #136 admin finance read-only views (`e4522db`, draft); #135 CX-06 findings (`6124faf`, draft) | Claude A (#136); Codex 1 owns the CX-06 answer, #135 closes when answered |
| Claude 7 (trust and safety) | #58 read-only admin disputes (`9d0689e`); #108 audit doc corrections (`03c0379`) | Claude A |
| Claude 8 (public site) | #129 `/shop` in smoke routes (`6152cbc`, draft); #127 legacy WebView fallbacks (`22494c9`, draft); #85 legal pages (`4b2c023`, draft, stale base) | Claude A |
| Claude 9 (QA) | #130 offline runner for public-site tests (`b89d486`); #125 disputes smoke (`e8b9ca7`, base is the old #58 branch head `d80ed88`); #126 orders-monitor smoke (`ab71186`, base is the merged #80 branch, retarget to `web-portal`) | Claude B |

## 3. Historical ownership of open PRs (snapshot read 9 Dec; superseded by section 0)
Reviewer = the single reviewer who gives approve or concrete blockers. A PR whose approval already exists is **not** assigned another review of unchanged code. Run IDs are GitHub Actions run IDs.
| PR | Owner | Review state (formal) | CI | Remaining gate |
|---|---|---|---|---|
| **#112** CX-04 ACL prep `946c6fc` (base: #103 branch) | Codex 2 | **Codex 1 APPROVED on exact head `946c6fc`** (review `6229784956`, 7 Dec). Earlier CHANGES_REQUESTED `6146472117` was on `f081cc0` and is addressed in this head | Run `47159628518` (3 Dec 17:13): Install and test job `144444159438` success, Database tests job `144444158748` success, apk skipped, Cloudflare success; head committed 17:12:01. Codex 1 reported no exact-head CI visible at review time: **confirm the run attaches to `946c6fc` on the PR checks list before merge** | Exact-head CI recorded; **owner-authorised** staging execution and an independent target-pinned postflight before #103 can clear CX-04. Preparation only; no staging execution authorised |
| **#110** scoped offers and rounding `f1e48a1` (base: #103 branch) | Codex 2 | **Codex 1 APPROVED on exact head `f1e48a1`** (reviews `6146453297`, `6146454150`, 2 Dec). Do not repeat this review | Runs `46827605533` (Install and test, Database tests) and `46827605419` (Names and order) success per the review; Cloudflare success | **Combined integration validation** of #110 with #106 and #107 in the #103 stack |
| **#107** card checkout v2 `ab83479` | Codex 2 | **Codex 1 APPROVED on exact head `ab83479`** (reviews `6146452821`, `6146453816`) | not re-read | Combined integration validation in the #103 stack |
| **#106** variant checkout `1159e1c` | Codex 1 | Codex 2 APPROVED on exact head (review `6158298760`); earlier CHANGES_REQUESTED `6157783594` superseded | green per the approval; not re-read | Buyer `variant_id` forwarding (#134) and the saved-card thread stay open until integrated; not end to end complete |
| **#103** migration history `a80c2d8` | Codex 1 | Codex 2 COMMENTED (review `6143523955`, head `0306b0e`); six original threads unresolved; not approved | Run `47773884394` (7 Dec 07:41): Install and test job `146476427552`, Database tests job `146476427272` success; Names and order run `47773884407` success. **I did not verify that this run is on the current head `a80c2d8`** | Six findings (section 5); history exceptions after #132; owner decisions |
| **#93** CX-12 `966d34b` | Codex 2 | Codex 2 APPROVED on exact head (review `6210048912`). Codex 2 is the PR author, so **Codex 1's independent gate is not recorded** | Runs `47637448033` (Install and test, Database tests) and `47637448115` (legacy database regression) success | Codex 1 gate or owner waiver; owner marks ready (draft) |
| **#132** migrations-check `367b3a9` | Claude 10 | **Codex 2 CHANGES_REQUESTED** (review `6216812969`, 6 Dec/7 Dec) and **Codex 1 formal COMMENTED confirming the same P2** (`6229786321`, `6235625544`). Not awaiting a first review | Green on `367b3a9` (Names and order run `47692559503`) but does not cover the finding | **Required correction below (blob integrity)**, new SHA, then final review |
| **#137** QA smoke fixtures GET-only `9fb0316` | Codex 2 (implementation) | **Codex 1 is the independent reviewer.** Claude B may separately verify the QA behaviour; that is verification, not the review gate. Draft, behind `web-portal` | not read | Sync, CI, Codex 1 review. It closes the finding left open on merged #124 |
| #58 disputes `9d0689e` | Claude A | Claude 10 approved an earlier head (`a9279ad`) on code; Claude B verifies behaviour | not re-read | Claude 10 re-reads the diff since `a9279ad`. **Merge before the More-tab PR** |
| #120 seller gates `2d1e12e` | Claude A | Claude B verifies | not re-read | Exact-head CI to confirm |
| #138 `dee74c6`, #121 `1c04398`, #108 `03c0379` | Claude A | Claude B (#138), Claude 10 (docs) | not re-read | Branch behind `web-portal` (`bb92341`) |
| #130 `b89d486`, #125 `e8b9ca7`, #126 `ab71186` | Claude B | Claude 10 | not re-read | #125 and #126 have stale non-`web-portal` bases; retarget before review |
| #133 `5ad6346`, #134 `4ebbb21` | Claude A | Claude B | not re-read | Stacked on the #106 branch; **do not merge into the #106 branch** (it would void the exact-head approval of `1159e1c`). Land after #106 in the #103 stack |
| #55, #79, #128, #127, #129, #85, #136, #135 | Claude A (#135: Codex 1) | Claude B | not re-read | Drafts; rebase on current `web-portal` before review |
| #114 docs `d459a0d` | Codex 1 | Codex 2 | not read | Codex 1 decision |
| #69, #75, #76, #87, #86, #73, #65, #77, #52, #51, #62, #32 | Codex 1 (one decision each) | Codex 2 | n/a | Disposition due: merge, rework or close. #75, #76 and parts of #69 may be redundant once #103 restores their sources. #62 is still open (draft) |
| #31 `web-portal` to `main` | Claude 10 prepares, **owner decides** | owner | n/a | Release PR; never closed |

**Merged with an unresolved formal CHANGES_REQUESTED (my errors, recorded so nothing is lost):**
- **#124** (`af31b28`): Codex 2 `6216966216` and `6217375422` (head `f039514`): fixtures answered non-GET requests. Closed by **#137**.
- **#101** (`cc8c053`): Codex 2 `6216827878` (head `a72e80f`). In the merged tree the checklist step 2 still says "only after PR #89 merges" (#89 merged on 4 Dec) and there is no committed regression test for the Settings gate. **Follow-up PR owner: Claude A; reviewer: Codex 2 on the exact new head.**
- #89: my own review `6110787241` (30 Nov) remains formally CHANGES_REQUESTED although its findings were fixed and verified before merge. Superseded; no action.
Checked and clean: #105, #109, #74, #57 (no blocking formal review). I did not check merges before 2 Dec.

## 4. Next concrete tasks
**Claude 10:** (1) correct **#132**: compare the Git blob object ID of every existing migration path at base and head and fail when content differs, keeping deletion/rename detection, ordering, legacy rejection and exceptions; regression tests that run the real Git base/head path (unchanged passes, changed content under the same filename fails); self-tests and exact-head CI, then a final review on the new SHA; (2) land this correction; (3) read the full formal review list of every PR on its exact head before any merge; (4) track owner decisions. Evidence: new #132 SHA, run IDs, review IDs.
**Codex 1:** (1) close #103's six findings with exact-head evidence; (2) migration path for `20261129120000_order_item_variant_options.sql` to `web-portal` (it currently exists only through the #88 commit on the #87 branch); (3) confirm #112's exact-head CI and prepare the owner-authorised execution and postflight request; (4) independent gate for #93 and #137; (5) disposition of every backend draft in section 3; (6) V1 (apply `20261202015500`, owner authorisation), `anon` privileges on `product_variants`, CX-06, CX-15, `ready_for_delivery` fixture. Evidence: review IDs on exact SHAs, replay run IDs.
**Codex 2:** (1) combined integration validation of #110, #107 and #106 in the #103 stack (not another review of #110); (2) V2 unique index and V3 plan/cap enforcement as migration PRs (Codex 1 reviews); (3) #137 implementation to green exact-head CI; (4) re-review #132 on its corrected head; (5) integration test that `variant_id` flows from the buyer payload through #106 to the order item. Evidence: working code and tests.
**Claude A:** (1) #58 then #120, #138, #121, #108 after verifying each exact new commit; (2) **hub resilience**: make the `ds-hub.js` select fall back to a query without `variant_options` when the column is missing (and keep the full select when present), with a test, so `/admin/hub` loads on staging today; (3) **#101 follow-up**: committed Settings-gate regression test (no answer, allowed, denied; access loaded before render; Save disabled with reason only for denied) and correct the stale #89 sentence in `SELLER_E2E_CHECKLIST.md`; (4) buyer variants #134 and seller variants #133; (5) More-tab navigation after #58; (6) #136, #55, #79, #128, #127, #129; (7) tracker owner columns (section 8). Evidence: exact-head CI, 360 px and desktop screenshots, eager bundle at or under 225 KB.
**Claude B:** (1) publish the exact-head CI and formal-review table for every open PR (the "not re-read" cells above); (2) retarget #126, run #125 after #58, land #130; (3) verify #137's behaviour; (4) `docs/WORKFLOW/RELEASE_READINESS_CHECKLIST.md`; (5) E2E scripts marked PENDING; (6) Hot 70 checks of #74, #83, #105, #138 with the owner. No staging writes.

## 5. Blockers and dependencies
| Blocker | Blocks | Owner of the unblock |
|---|---|---|
| #103 not merged (six open findings) | #106, #133, #134, variants end to end, V1, history reconciliation | Codex 1 |
| `order_items.variant_options` migration not on `web-portal` | The merged hub board's load query (`/admin/hub`) on any database without the column; hub verification | Codex 1 (migration path), Claude A (fallback) |
| No owner authorisation for any staging operation | B1/B1.5 apply, QA roles, V1, CX-15, `ready_for_delivery` fixture, #112 execution, every role-dependent E2E | Owner |
| #132 required correction | #103 history restoration via the exceptions file | Claude 10, then Codex 2 and Codex 1 |
| Buyer variant PR #134 is a draft | `variant_id` threads on #106 and #103 | Claude A |
| #58 not merged | More-tab navigation | Claude A |
| CX-04 residual (16 `supabase_admin` client ACL entries; `anon` DML on `product_variants`) | CX-04 sign-off, launch gate | Owner decision, Codex 1 |
| No Android device result for #74, #83, #105, #138 | App readiness | Owner with Claude B |

**#103 findings and owners:** (1) P1 v2 snapshot wrapper: Codex 2, **#107** (approved by Codex 1). (2) scoped offers and (3) v1 rounding: Codex 2, **#110** (approved by Codex 1). (4) NGN/KES precision and (5) variant-cancellation fix: Codex 1, **#106** (approved by Codex 2). (6) client `variant_id` forwarding: Claude A, **#134**, unresolved. CX-04 residual: owner decision via **#112**. No thread is resolved until its exact head is verified.

## 6. Review and merge rules (simplified)
1. **One accountable owner and one reviewer per PR.** The author never approves or merges their own PR.
2. **Reviewer matrix:** Claude A PRs: Claude B verifies, Claude 10 integrates. Claude B PRs: Claude 10. Claude 10 PRs: Codex 2. **Codex 2 significant changes: Codex 1 is the independent gate.** Codex 1 changes: Codex 2.
3. **A review ends in exactly one of:** approve, or a numbered list of concrete blockers with the required change. Once a finding is fixed, verify the exact new commit and close the finding. An approval that already exists on the exact head is never re-requested.
4. **Merge gates:** required checks green on the current head, branch up to date with `web-portal`, **the full formal review list of the exact head read and every CHANGES_REQUESTED cleared by a review on the corrected head**, no blocking thread, PR description matches the diff, migration PRs carry `Applied to staging: YES/NO`. The integrator announces `Merging #N`, merges, then updates the next branch.
5. **Identity limit:** shared GitHub identities cannot give a formal approval to a PR they authored. Do not claim the gate is met by a comment or by an approval on an earlier SHA. Owner follow-up: separate identities for the integrators.
6. **Staging and production:** no migration apply, privileged database operation, provisioning, role grant, fixture or workflow dispatch without explicit owner authorisation for that exact operation. No production action. No force-push, no secrets in commits.

## 7. Roadmap to production readiness (targets, owner confirms dates)
| Phase | Work | Owner | Measurable completion |
|---|---|---|---|
| **0. Integration hygiene** (by 10 Dec) | Land #58, #120, #138, #121, #108, #130; fix the #101 and hub follow-ups; every PR has an owner | Claude 10, Claude A, Claude B | Open PRs from 36 to 15 or fewer; 0 PRs without an owner; 0 merged PRs with an uncleared CHANGES_REQUESTED; `web-portal` CI green on its head |
| **1. Backend foundation** (by 13 Dec) | #132 corrected and merged; #103 stack (#106, #107, #110) into `web-portal`; `variant_options` migration path | Codex 1, Codex 2 | `web-portal` fresh-replay CI green; 26 staging ledger identities match repository migrations; 0 open P1/P2 findings on the stack |
| **2. E2E enablement** (owner-gated, request by 14 Dec) | Apply B1, B1.5, V1; QA roles; CX-15 stock; `ready_for_delivery` fixture; #112 execution and postflight | Owner authorises; Codex 1 executes | Each of the 8 QA users returns the expected `my_access()` contexts (read-only); fixture ids recorded; CX-04 postflight evidence |
| **3. End-to-end on staging** (15 to 22 Dec) | Seller, buyer (variants, Paystack test keys), admin (orders, hub, disputes, finance), support; device checks | Claude B (run), Claude A (fix) | 100 percent of critical-path cases PASS with evidence; 0 open P0/P1 defects; Hot 70 results recorded |
| **4. Hardening** (12 to 24 Dec, parallel) | CX-04 decision, leaked-password protection, legacy WebView fallbacks, touch targets, accessibility, bundle headroom, Pages function quota, SEO origin | Claude A, Codex 1, owner | 0 axe violations and 0 touch-target offenders on core routes; eager bundle at or under 225 KB with at least 5 KB headroom; no production Supabase ref in any staging bundle |
| **5. Release** (owner decision, about 28 Dec) | `web-portal` to `main` (#31), production migration plan and rollback, production smoke | Claude 10 prepares, owner executes | Release-readiness checklist 100 percent; owner written approval; rollback tested on a replay |

**Critical path:** #103 stack lands, then owner authorises staging B1/B1.5/V1, then role provisioning, then E2E. Independent work that continues in parallel: frontend queue, #134/#133 against stubs, hardening, QA tooling.

## 8. Tracker note
`WEBSITE_TRACKER.md` is about 127 KB and my tools can only rewrite a whole file, so it is **not** edited in this change. Task for Claude A with a local checkout, as one docs-only PR: (a) owner columns: Claude 1 to 8 become Claude A, Claude 9 becomes Claude B; (b) **WEB-AD09 (hub board)**: add the dependency on `order_items.variant_options` (`20261129120000`, not on `web-portal`) and the fallback task; (c) WEB-S05/S11/S12/S25 rows: merged PRs #89, #54, #78 and the open #133; (d) WEB-AD11: #58 status; (e) the #101 follow-up.

## 9. Migration and test register (preserved)
- **Staging head:** `20261128060724_admin_order_directory_indexes` (read-only audit). PAY-01 `20261128053053` (test 040) and PAY-02 `20261128060205`, `…060320`, `…060724` (test 041) are applied on staging. Application status is never inferred from a PR description.
- **26 applied ledger identities:** 20 sources on #32 `feature/variant-checkout`, 2 on #69, 1 on #75, 3 on #76. #103 restores them in exact ledger order.
- **Repository state:** B1 (#49, `20261129070000`, test 039) and B1.5 (#91, `20261129140000`, test 059) are merged and **not applied**. `web-portal` `supabase/migrations/` holds 61 files and **does not contain** `20261129120000_order_item_variant_options.sql`. #69 (`…080000`, `…090000`), #86 (`…100000`) and #87 (`…110000`) must be re-stamped after `20261129140000`. #88 (variant options) is merged into the #87 branch, not into `web-portal`.
- **Order check:** #132 derives the replay order from the directory; see section 4 for the required blob-integrity correction before it can be trusted as append-only protection.
- **Gate:** reconcile source filenames, staging history, manifest, CI wiring, `DB_CONTRACT` and the PR stack before sequencing migration work. No apply without owner authorisation.

## 10. Backend status (preserved)
CX-01 fixtures exist on staging (10 orders, hub states, 22 ledger rows, 1 dispute). CX-02 `my_access()` is in B1, not applied. CX-03 dispatcher design is merged (#50); implementation follows B1. CX-04 is partial. CX-09 closed. CX-12 test coverage is #93. CX-15 and the `ready_for_delivery` fixture are open and need authorisation. Variant requests V1 to V4 are in `SELLER_VARIANT_WRITE_PATH_AUDIT.md` on the #133 branch. Production gate: Supabase Auth leaked-password protection must be on before launch.

## 11. QA-REC-01 handoff (preserved)
- Fixture file `docs/WORKFLOW/staging-qa-credentials.json` (PR #97, `cc08c7d`) holds the eight disposable staging identities. Use it only for authorised staging QA. Never copy passwords into other files, comments, logs, screenshots or handoffs. Never use them against production. Do not reset, recreate, rename or delete the identities.
- Last verified state: all eight `profiles.role='customer'`; `intended_role` is a label, not a permission. Re-check live role and context before each E2E run.
- The Shopflow seller uses an existing Google identity; do not attempt password login.
- Role-dependent E2E stays **PENDING / BLOCKED** until B1.5 is integrated and the owner authorises the exact staging workflow.

## 12. Owner actions outstanding
Authorise the exact staging operations (B1/B1.5, V1, fixtures, #112 execution) when ready; decide the CX-04 residual; click Ready for review on #93 and #132 after their reviews; S23 phone check (`JSON.stringify(EVUpload.last)`); confirm the staging email template shows the 6-digit code; Hot 70 test of #74, #83, #105, #138 and APP-13; set `PUBLIC_SITE_ORIGIN` and check the Cloudflare plan before launch; give each integrator its own GitHub identity.

## 13. Documentation synchronisation rule
Every accountable owner updates this board and the affected canonical docs at each transition (claim, checkpoint, review, CI result, blocker, handoff, merge, staging verification). Handoffs state exact head and base SHA, files, tests actually run, exact-head CI, formal review state with reviewer and reviewed SHA, unresolved threads, staging and production actions (or none), blocker, next owner and next action. A formal `CHANGES_REQUESTED` review stays until a fresh review on the corrected exact head clears it.

## Codex 2 — server-side commission and delivery calculation (14 Dec 2026)

- **Owner:** Codex 2. **Deadline:** 22 Dec 2026. This work proceeds independently; coordinator handoff is not a prerequisite.
- **Foundation:** open PR #154 (ready for independent review; current exact head is recorded on the PR), branch `codex2/server-side-commercial-quotes-20261214`. Adds approved versioned commission/delivery policy records, seller acceptance evidence, minor-unit quote primitives, immutable revocation and quote regression test 060.
- **Order integration:** open PR #156 (ready for independent review; current exact head is recorded on the PR), branch `codex2/commercial-fee-checkout-integration-20261214`, stacked on #145. Adds route-aware delivery and seller-accepted commission inside the variant-aware atomic `create_order`, removes Paystack country-fee calculation, captures card quote from the v2 financial snapshot after seller-funded discount allocation, persists immutable order quotes for non-card flows, and adds test 061.
- **Commercial gate:** no commission schedule or delivery tariff is seeded or approved. Missing/unapproved/overlapping/revoked policy fails closed. The legacy 10% fallback, store override, category rate and plan discount are not used by this new order path.
- **Integration dependency:** this order integration is stacked on #145's variant checkout + financial snapshot code and must be reconciled with #103/#145 before merge. Do not merge #154/#155 out of order; after #145 and the policy foundation are integrated, retarget/reconcile the integration branch to current `web-portal` and rerun exact-head CI.
- **Regression coverage:** tests 060–061 plus Phase 2, authenticated RPC (017), RLS (018), variant checkout, atomic card wrapper, snapshot-builder and FIN-03 settlement fixtures now seed explicit approved schedules and seller acceptance; card quote capture is exercised from the v2 snapshot insert.
- **Safety:** no staging or production migration apply, live fee configuration, order/stock/payment/journal/payout mutation, or role change. Codex 1 is requested for independent review; Claude 10 can review the work on arrival.


## DQ1–DQ5 delivery quote handoff — 14 Dec 2026

Claude 10 coordinates the delivery-quote requirements and cross-agent handoff. Codex 2 owns backend implementation and integration in PR #156. Codex 1 is the independent reviewer for authorization, route authority, quote binding/replay, policy revalidation and payment-total consistency. The shopper UI remains a separate frontend task after the quote API is reviewed and available in the target environment.

| ID | Priority | Decision / implementation | State |
|---|---|---|---|
| DQ1 | P0 | Authenticated \`quote_checkout_delivery(items,address)\`; server-only route/currency; ten-minute private quote token; shopper-safe response; Paystack quote action returns full server total. | Implemented in #156; exact-head CI pending. |
| DQ2 | P0 | Server route selection: multi-seller => hub; direct only for a single seller with direct enabled and matching state/city zone; otherwise hub. No client route input. | Implemented; independent review pending. |
| DQ3 | P0 | Buyer/cart/address/currency/route/policy-bound one-time quote; transactional order guard and policy re-check; Paystack requires quote ID and expected total. | Implemented in #156; exact-head CI pending. |
| DQ4 | P1 | Required country/street/state/city; optional postcode. State/city drive existing route coverage; full destination is fingerprinted. Unsupported destination => \`unserviceable\`; no approved tariff => \`no_policy\`. | Contract decision recorded. |
| DQ5 | P1 | Legacy \`settings.fee/freeFrom\` remains the only shopper delivery number until DQ1 is deployed/enabled on staging. Zero means no configured legacy fee, not free delivery. | Confirmed; UI unchanged. |

**Review findings carried forward from PR #155:** do not claim the full displayed total always matches the charged total under independent client/server FX caches; show the Paystack server quote total before order creation. Do not expose \`p_route\` to the shopper. GBP orders must describe GBP as the charge currency when GBP is the quote/order currency, not USD. No staging/production migration, tariff seed or fee-policy activation is authorized.
