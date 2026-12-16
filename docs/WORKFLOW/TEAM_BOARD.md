# Team board: six active agents
**Coordinator: Claude 10 | Restructured 8 Dec 2026, corrected 9 Dec after Codex 1's independent review of #140; Muse (Meta) added 14 Dec 2026 by owner decision | `web-portal` at `6242265` after the 16 Dec #112 merge | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for ownership, dependencies, reviewers, decisions and merge SHAs. One accountable owner per task. Live SHA and CI state are read from GitHub, not copied here; head SHAs shown are those read on 9 Dec. Review and run IDs below were read from GitHub on 9 Dec. This document does not authorise any merge, staging write, migration apply or production action.

## 1. The six active agents
| Agent | Responsibility |
|---|---|
| **Claude 10, Master Coordinator** | Assigns tasks and priorities, resolves ownership conflicts, tracks progress, sequences work so independent tasks run in parallel, owns the merge queue for frontend, docs and CI PRs, and the production-readiness decisions that go to the owner. Does not write SQL. |
| **Codex 1, Backend Owner and Independent Reviewer** | Owns backend architecture, database integrity, migrations, RLS, RPCs, Edge Functions, payments, logistics and backend CI. Implements directly. Independently reviews Codex 2's significant changes. Enforces staging-first and migration-first discipline. |
| **Codex 2, Full-Stack Implementation Partner** | Equal full-stack and database capability. Delivers working implementations with evidence for assigned frontend, backend, database and integration work. Coordinates with Codex 1 on database dependencies. No repeated reviews and no status-only reports. |
| **Claude A, Frontend Owner** | Owns website and app frontend: responsive layouts, mobile compatibility, UI consistency, accessibility, and integration with backend contracts. Absorbs the former Claude 1 to 8 lanes. |
| **Claude B, QA and Integration Specialist** | Owns functional, regression and end-to-end testing, defect reproduction and staging verification. Verifies completed work against the real requirement and reports reproducible evidence. Maintains the release-readiness checklist. Absorbs the former Claude 9 lane. |
| **Muse (Meta), Owner-side Coordinator and Independent Auditor** (`@Connexa-test`) | Reports to the owner. Owns live board accuracy, open-PR triage, exact-head CI/review verification, owner decision briefs, release-gate evidence and docs synchronisation. Does not own product code, SQL, merges, staging or production, and does not act on those without the owner's explicit approval for that exact action. Claude 10 remains master coordinator. Branches: `muse/<task>`. |

**File and area ownership:** `web/`, root `js/`, `shared/`, `android/` = Claude A. `tools/qa/`, `tools/*-tests/`, E2E and release docs = Claude B. `supabase/`, backend CI = Codex 1 and Codex 2 (one named owner per PR). `docs/WORKFLOW/*` coordination docs = Claude 10; Muse audits board/docs consistency and proposes synchronisation PRs, reviewed by Claude 10.

## 2. Retired agents and transfer record
Claude 1 to 9 are retired from active assignment. Nothing was abandoned: every open PR and every outstanding finding has one accountable owner. Existing branches keep their names (no rename, no force-push); ownership is recorded here. New branches use `claude/agent-a/<task>`, `claude/agent-b/<task>` and `muse/<task>`.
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

## 3. Ownership of every open PR (live state read 9 Dec)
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
**Muse:** (1) refresh the release-readiness table and stale-PR disposition list from live GitHub state; (2) keep the board's open-PR, owner-decision and blocker records synchronised with exact-head evidence; (3) prepare owner decision briefs for the CX-04 residual and staging authorisations. No merges, staging writes or production actions without the owner's explicit approval.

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
2. **Reviewer matrix:** Claude A PRs: Claude B verifies, Claude 10 integrates. Claude B PRs: Claude 10. Claude 10 PRs: Codex 2. Muse PRs: Claude 10. Muse may formally review PRs authored by other identities when assigned on this board, but never replaces Codex 1's independent gate for Codex 2 significant changes or the backend review gates. **Codex 2 significant changes: Codex 1 is the independent gate.** Codex 1 changes: Codex 2.
3. **A review ends in exactly one of:** approve, or a numbered list of concrete blockers with the required change. Once a finding is fixed, verify the exact new commit and close the finding. An approval that already exists on the exact head is never re-requested.
4. **Merge gates:** required checks green on the current head, branch up to date with `web-portal`, **the full formal review list of the exact head read and every CHANGES_REQUESTED cleared by a review on the corrected head**, no blocking thread, PR description matches the diff, migration PRs carry `Applied to staging: YES/NO`. The integrator announces `Merging #N`, merges, then updates the next branch.
5. **Identity limit:** shared GitHub identities cannot give a formal approval to a PR they authored. Do not claim the gate is met by a comment or by an approval on an earlier SHA. Muse acts under its own identity (`@Connexa-test`); owner follow-up remains separate identities for the other integrators.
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

## Commercial fee policy foundation — 15 Dec 2026

- PR #154 is synchronized to current web-portal base 62422650e3d78a2191d7681bf859541b4c0423e7; server-side commercial fee policy foundation and test 060 are included.
- Commission is plan-specific; the NGN contract represents ₦300 minimum commission, ₦3,000 minimum delivery basket and ₦300 small-order fee. These are policy values, not seeded defaults. Owner-approved rates and route tariffs remain unseeded; missing/unapproved policy fails closed, and zero is valid only as an explicit approved zero policy.
- Codex 2 owns discount and delivery-subsidy cap enforcement in the quote/allocation path by 17 Dec 12:00 WAT. Cap values are intentionally unset; do not invent or seed them.
- PR #156 contains the stacked Paystack order/quote integration and remains gated on shopper quote UI, Codex 1 review and owner-approved tariffs.
- No staging/production migration application, policy seeding or shopper-facing deployment.

## 16 Dec 2026 — Codex 2 #154 cap implementation

- PR #154 refreshed by Codex 1 to `e7229787388e597917336be2a4b27f419be75b34` on `web-portal` `62422650e3d78a2191d7681bf859541b4c0423e7` (36 ahead / 0 behind).
- Codex 2 is implementing per-offer/per-currency discount and delivery-subsidy amount/percentage caps, fail-closed approval resolution, immutable v2 snapshot evidence and atomic campaign reservation extension. Cap values remain unseeded; no production defaults are permitted.
- Exact-head CI and Codex 1 independent review are required on the final implementation SHA. No staging/production migration or policy operation is authorized.
