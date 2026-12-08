# Team board: five active agents
**Coordinator: Claude 10 | Restructured 8 Dec 2026 | `web-portal` at `cc8c053` when written | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, releases and deployments are owner-controlled.**

Single source for ownership, dependencies, reviewers, decisions and merge SHAs. One accountable owner per task. Live SHA and CI state are read from GitHub, not copied here; where a head SHA is shown it is the head seen on 8 Dec. This document does not authorise any merge, staging write, migration apply or production action.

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
Claude 1 to 9 are retired from active assignment. Nothing was abandoned: every open PR and every outstanding finding below has one new accountable owner. Existing branches keep their names (no rename, no force-push); ownership is recorded here. New branches use `claude/agent-a/<task>` and `claude/agent-b/<task>`.
| Retired | Unfinished work (PR / branch, head seen 8 Dec) | New owner |
|---|---|---|
| Claude 1 (seller) | #120 seller gates follow-up (`2d1e12e`); #133 seller variant manager (`5ad6346`, stacked on #106, approved on code by Claude 10); backend requests V1 to V4 and the `anon` privilege finding on `product_variants` | Claude A (#120, #133); V1 to V4 go to Codex 1 and Codex 2 (section 5) |
| Claude 2 (app shell, native) | #138 sign-out also ends the server session (`dee74c6`); #121 Hot 70 device test script (`1c04398`); #139 board row (`c621d10`, superseded by this document); X2-05 shopper link into the seller shell (waits for B1 apply) | Claude A (#138, #121, X2-05); #139 to be closed (owner) |
| Claude 3 (shopper) | #134 buyer variant selection, cart and checkout payload (`4ebbb21`, draft, stacked on #106); #55 Paystack return and recovery (`ffcb70f`, draft); #79 order tracking audit (`472c6b3`, draft); #128 sign-out race (`361c7ff`, draft) | Claude A |
| Claude 4 (admin) | More-tab navigation PR (branch exists, no PR open); Hub and Disputes entries | Claude A |
| Claude 5 (logistics) | Hub board verification (To dispatch tab unverified: no `ready_for_delivery` fixture, unit tests only); Hub nav entry; `ready_for_delivery` fixture request; confirm `order_items.variant_options` (Codex #88) is not needed by `web-portal` code (search of `web/assets/js` finds no use) | Claude A (nav), Claude B (verification), Codex 1 (fixture, needs owner authorisation) |
| Claude 6 (finance) | #136 admin finance read-only views (`e4522db`, draft); #135 CX-06 findings (`6124faf`, draft) | Claude A (#136); Codex 1 owns the CX-06 backend answer, #135 closes when answered |
| Claude 7 (trust and safety) | #58 read-only admin disputes (`9d0689e`); #108 audit doc corrections (`03c0379`) | Claude A |
| Claude 8 (public site) | #129 `/shop` in smoke routes (`6152cbc`, draft); #127 legacy WebView fallbacks (`22494c9`, draft); #85 legal pages (`4b2c023`, draft, stale base) | Claude A |
| Claude 9 (QA) | #130 offline runner for public-site tests (`b89d486`); #125 disputes smoke (`e8b9ca7`, base is the #58 branch); #126 orders-monitor smoke (`ab71186`, base is the merged #80 branch, retarget to `web-portal`) | Claude B |

## 3. Ownership of every open PR (one accountable owner)
Reviewer = the single reviewer who gives approve or concrete blockers. Integrator = who merges when the gates in section 6 pass. CI and review states below were **not** re-read this turn unless stated; Claude B's first task is to publish the exact-head table.
| PR | Owner | Reviewer | Depends on | Note |
|---|---|---|---|---|
| #58 disputes `9d0689e` | Claude A | Claude B verifies, Claude 10 re-reads the diff since its `a9279ad` approval | none | **Merge before the More-tab PR** (Claude 5 found the nav PR fails `scripts-wired` without it) |
| #120 seller gates `2d1e12e` | Claude A | Claude B | none | Branch is now up to date with `web-portal`; exact-head CI to confirm |
| #138 sign-out `dee74c6`, #121 device script `1c04398`, #108 `03c0379` | Claude A | Claude B (#138), Claude 10 (docs) | none | Decisions recorded on #121 |
| #130 `b89d486`, #125, #126, #137 (Codex 2 `9fb0316`) | Claude B (#137: Codex 2) | Claude 10 | #58 for #125; retarget #126 | Test and CI tooling only |
| #133 seller variants `5ad6346`, #134 buyer variants `4ebbb21` | Claude A | Claude B | **#106 landing in the #103 stack**; V1 | Do **not** merge into the #106 branch (it would void its exact-head approval) |
| #55, #79, #128, #127, #129, #85, #136, #135 | Claude A (#135: Codex 1) | Claude B | none unless noted | Drafts; rebase on current `web-portal` before review |
| #103 migration history (`a80c2d8`), #106 variant checkout (`1159e1c`), #114 docs (`d459a0d`) | Codex 1 | Codex 2 | see section 5 | #103 has 6 original findings open |
| #107 card checkout v2 (`ab83479`), #110 scoped offers and rounding (`f1e48a1`), #112 CX-04 ACL prep (`946c6fc`), #93 CX-12 (`966d34b`) | Codex 2 | **Codex 1 (independent gate)** | #103 stack | #107 has Codex 1 approval; #112 needs a review on its current head; #110 review state unverified; #93 needs Codex 1 on its exact head |
| #132 migrations-check derive (`367b3a9`) | Claude 10 | Codex 2 | none | CI green; #103 must then list its older versions in `supabase/migration-order-exceptions.txt` |
| #69, #75, #76, #87, #86, #73, #65, #77, #52, #51, #32 (backend drafts and docs) | Codex 1 (one decision each) | Codex 2 | #103 | Disposition due: merge, rework or close. #75/#76 and parts of #69 may be redundant once #103 restores their sources |
| #31 `web-portal` to `main` | Claude 10 prepares, **owner decides** | owner | roadmap phases | Release PR; never closed |

## 4. Next concrete tasks
**Claude 10:** (1) land this document and the protocol update; (2) keep one merge queue and publish each integration; (3) track owner decisions (staging authorisation, CX-04, release); (4) assign Codex 1 and Codex 2 their reviews and close the review loops below; (5) maintain the roadmap and update measurable criteria weekly. Evidence: board current, no PR without an owner.
**Codex 1:** (1) close #103's six findings with exact-head evidence: P1 snapshot wrapper (#107), scoped offers and v1 rounding (#110), NGN/KES precision and variant-cancellation (#106), `variant_id` client forwarding (buyer PR #134), CX-04 residual (owner); (2) after #132 lands, list #103's older versions in the exceptions file and re-stamp #69 and #86 after `20261129140000`; (3) fresh review of #112 on `946c6fc`, #93 on `966d34b`, and #110; (4) disposition of every backend PR in section 3; (5) request list: V1 (apply `20261202015500`, **owner authorisation required**), `anon` privileges on `product_variants` (CX-04), CX-06 semantics (negative balance, positive refund), CX-15 stock, `ready_for_delivery` fixture (authorisation required). Evidence: review IDs on exact SHAs, replay CI run IDs.
**Codex 2:** (1) V2 unique index for active option sets and V3 plan-flag and cap enforcement, each as a migration PR with tests (Codex 1 reviews); (2) an integration test proving `variant_id` flows from the buyer payload through #106 to the order item; (3) finish #110, #112 and #137 so each has exact-head CI and a Codex 1 review; (4) review #132. Evidence: working code and tests, not status.
**Claude A:** in this order: (1) #58 then #120 then #138, #121, #108 (verify exact new commits first); (2) buyer variants #134 (critical path) and seller variants #133, both stacked on the #106 branch; (3) More-tab navigation with Hub and Disputes after #58; (4) #136 finance read-only views; (5) #55, #79, #128; (6) #127 legacy WebView fallbacks and #129; (7) update `WEBSITE_TRACKER.md` owner columns (see section 8). Evidence: exact-head CI, 360 px and desktop screenshots, eager bundle at or under 225 KB.
**Claude B:** (1) publish the exact-head CI and review table for every open PR; (2) retarget #126 to `web-portal`, run #125 after #58, land #130; (3) create `docs/WORKFLOW/RELEASE_READINESS_CHECKLIST.md` with the measurable criteria in section 7; (4) prepare buyer, seller and admin E2E scripts from `SELLER_E2E_CHECKLIST.md` and the evidence template, all marked PENDING; (5) verify #74, #83, #105 and #138 on the Hot 70 with the owner; (6) reproduce the To-dispatch tab once the fixture exists. No staging writes. Evidence: reproducible steps, build SHA, PASS/FAIL/BLOCKED, never "assumed passed".

## 5. Blockers and dependencies
| Blocker | Blocks | Owner of the unblock |
|---|---|---|
| #103 not merged (6 open findings, stale base `d2d89dc`) | #106, #133, #134, variants end to end, V1, the migration-history reconciliation | Codex 1 |
| Owner has not authorised any staging operation | B1/B1.5 apply, QA role grants, V1, CX-15, `ready_for_delivery` fixture, every role-dependent E2E | Owner |
| Buyer variant PR #134 is a draft | #106 and #103 threads on client `variant_id` | Claude A |
| #58 not yet merged | More-tab navigation PR | Claude A |
| #132 has no review and is a draft | #103 history restoration (exceptions file) | Codex 2 review, owner click |
| CX-04 residual: 16 `supabase_admin` client ACL entries; `anon` DML on `product_variants` | CX-04 sign-off, launch gate | Owner decision, Codex 1 |
| No Android device result for #74, #83, #105 | App readiness | Owner with Claude B |

## 6. Review and merge rules (simplified)
1. **One accountable owner and one reviewer per PR.** The author never approves or merges their own PR.
2. **Reviewer matrix:** Claude A PRs: Claude B verifies, Claude 10 integrates. Claude B PRs: Claude 10. Claude 10 PRs: Codex 2. Codex 2 significant changes: **Codex 1 is the independent gate.** Codex 1 changes: Codex 2.
3. **A review ends in exactly one of:** approve, or a numbered list of concrete blockers with the required change. Once a finding is fixed, verify the exact new commit and close the finding. No re-review of unchanged parts and no repeated status reports.
4. **Merge gates (unchanged):** required checks green on the current head, branch up to date with `web-portal`, no blocking thread, PR description matches the diff, migration PRs carry `Applied to staging: YES/NO`. The integrator announces `Merging #N`, merges, then updates the next branch.
5. **Identity limit:** shared GitHub identities cannot give a formal approval to a PR they authored. Do not claim the gate is met by a comment or by an approval on an earlier SHA. Owner follow-up: separate identities for the integrators.
6. **Staging and production:** no migration apply, privileged database operation, provisioning, role grant, fixture or workflow dispatch without explicit owner authorisation for that exact operation. No production action. No force-push, no secrets in commits.

## 7. Roadmap to production readiness (targets, owner confirms dates)
| Phase | Work | Owner | Measurable completion |
|---|---|---|---|
| **0. Integration hygiene** (by 10 Dec) | Land #58, #120, #138, #121, #108, #130; close #139; every PR has an owner | Claude 10, Claude A, Claude B | Open PRs from 36 to 15 or fewer; 0 PRs without an owner; `web-portal` CI green on its head |
| **1. Backend foundation** (by 13 Dec) | #132, #103 stack (#106, #107, #110) into `web-portal` | Codex 1, Codex 2 | `web-portal` fresh-replay CI green; 26 staging ledger identities match repository migrations; 0 open P1/P2 review findings on the stack |
| **2. E2E enablement** (owner-gated, request by 14 Dec) | Apply B1, B1.5, V1; QA roles; CX-15 stock; `ready_for_delivery` fixture | Owner authorises; Codex 1 executes | Each of the 8 QA users returns the expected `my_access()` contexts (read-only check); fixture ids recorded |
| **3. End-to-end on staging** (15 to 22 Dec) | Seller, buyer (variants, Paystack test keys), admin (orders, hub, disputes, finance), support; device checks | Claude B (run), Claude A (fix) | 100 percent of critical-path cases PASS with evidence; 0 open P0/P1 defects; Hot 70 results recorded |
| **4. Hardening** (12 to 24 Dec, parallel) | CX-04 decision, leaked-password protection, legacy WebView fallbacks, touch-target baseline, accessibility, bundle headroom, Pages function quota, SEO origin | Claude A, Codex 1, owner | 0 axe violations on core routes; touch-target offenders 0 on core routes; eager bundle at or under 225 KB with at least 5 KB headroom; no production Supabase ref in any staging bundle |
| **5. Release** (owner decision, about 28 Dec) | `web-portal` to `main` (#31), production migration plan and rollback, production smoke | Claude 10 prepares, owner executes | Release-readiness checklist 100 percent; owner written approval; rollback tested on a replay |

**Critical path:** #103 stack lands, then owner authorises staging B1/B1.5/V1, then role provisioning, then E2E. Independent work that continues in parallel: frontend queue, #134/#133 development against stubs, hardening, QA tooling.

## 8. Tracker note
`WEBSITE_TRACKER.md` is about 127 KB and my tools can only rewrite a whole file, so I did not edit it in this change. Rows whose owner is Claude 1 to 9 map as follows: Claude 1, 2, 3, 4, 5, 6, 7, 8 become **Claude A**; Claude 9 becomes **Claude B**. Task for Claude A with a local checkout: update the owner column once, and record it as a docs-only PR.

## 9. Migration and test register (preserved)
- **Staging head:** `20261128060724_admin_order_directory_indexes` (read-only audit). PAY-01 `20261128053053` (test 040) and PAY-02 `20261128060205`, `…060320`, `…060724` (test 041) are applied on staging. Application status is never inferred from a PR description.
- **26 applied ledger identities:** 20 sources on #32 `feature/variant-checkout`, 2 on #69, 1 on #75, 3 on #76. #103 restores them in exact ledger order.
- **Repository state:** B1 (#49, `20261129070000`, test 039) and B1.5 (#91, `20261129140000`, test 059) are merged and **not applied**. #69 (R24/R25 and CX-04 defaults, proposed `20261129080000` and `…090000`), #86 (`…100000`) and #87 (`…110000`) must be re-stamped after `20261129140000`. #88 (variant options) is merged into the #87 branch, not into `web-portal`.
- **Order check:** #132 derives the replay order from the directory and fails on deletions, misordering and out-of-order inserts. History restoration versions go in `supabase/migration-order-exceptions.txt`.
- **Gate:** reconcile source filenames, staging history, manifest, CI wiring, `DB_CONTRACT` and the PR stack before sequencing migration work. No apply without owner authorisation.

## 10. Backend status (preserved)
CX-01 fixtures exist on staging (10 orders, hub states, 22 ledger rows, 1 dispute). CX-02 `my_access()` is in B1, not applied. CX-03 dispatcher design is merged (#50); implementation follows B1. CX-04 is partial (see blockers). CX-09 closed. CX-12 test coverage is #93. CX-15 and the `ready_for_delivery` fixture are open and need authorisation. Variant requests V1 to V4 are in `SELLER_VARIANT_WRITE_PATH_AUDIT.md` on the #133 branch. Production gate: Supabase Auth leaked-password protection must be on before launch.

## 11. QA-REC-01 handoff (preserved)
- Fixture file `docs/WORKFLOW/staging-qa-credentials.json` (PR #97, `cc08c7d`) holds the eight disposable staging identities. Use it only for authorised staging QA. Never copy passwords into other files, comments, logs, screenshots or handoffs. Never use them against production. Do not reset, recreate, rename or delete the identities.
- Last verified state: all eight `profiles.role='customer'`; `intended_role` is a label, not a permission. Re-check live role and context before each E2E run.
- The Shopflow seller uses an existing Google identity; do not attempt password login.
- Role-dependent E2E stays **PENDING / BLOCKED** until B1.5 is integrated and the owner authorises the exact staging workflow.

## 12. Owner actions outstanding
Authorise the exact staging operations (B1/B1.5, V1, fixtures) when ready; decide the CX-04 residual; close #139; click Ready for review on #93 and #132 after their reviews; S23 phone check (`JSON.stringify(EVUpload.last)`); confirm the staging email template shows the 6-digit code; Hot 70 test of #74, #83, #105 and APP-13; set `PUBLIC_SITE_ORIGIN` and check the Cloudflare plan before launch; give each integrator its own GitHub identity.

## 13. Documentation synchronisation rule
Every accountable owner updates this board and the affected canonical docs at each transition (claim, checkpoint, review, CI result, blocker, handoff, merge, staging verification). Handoffs state exact head and base SHA, files, tests actually run, exact-head CI, formal review state with reviewer and reviewed SHA, unresolved threads, staging and production actions (or none), blocker, next owner and next action. A formal `CHANGES_REQUESTED` review stays until a fresh review on the corrected exact head clears it.
