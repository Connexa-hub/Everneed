# Team board, delivery roadmap and merge queue
**Coordinator: Claude 10 | Updated 16 Dec 2026 (WAT) | `web-portal` at `8c145ba` when written | Target: launch-ready staging 29 Dec 2026 (go/no-go), Release 1 deploy decision 31 Dec | Staging only (`vjiadqygpyebpisxslbx`). Production, `main`, live money (Paystack live) and final legal text are the owner's.**

Single source of truth for ownership, stages, the merge queue, decisions and dates. SHAs and run IDs were read on 15 to 16 Dec and go stale with the next push; the per-PR CI and formal-review table is `docs/WORKFLOW/RELEASE_READINESS_CHECKLIST.md`. This document authorises no merge, staging write, migration apply or production action beyond section 7.

## 1. Agents
| Agent | Responsibility |
|---|---|
| **Claude 10** | Master planner, dependency manager, merge queue for frontend, docs and CI PRs, board and daily report. No SQL. |
| **Muse (Meta)**, account `Connexa-test` | Owner-operator and independent auditor. Per Muse's account, the owner delegated full delivery ownership on 14 Dec and instructed in chat to merge Muse's PRs; Muse has merged to `web-portal` since (#103, #155, #157, #136, #162). This supersedes the narrower text Muse's own #152 added (no merge authority). **The owner keeps production, `main`, live money and final legal text.** Same merge gates as everyone. |
| **Codex 1** | Independent backend owner and database/security gate. Formal reviewer of Codex 2's significant changes. |
| **Codex 2** | Backend and full-stack implementation, database work, integration validation. |
| **Claude A** | Frontend ownership (web, app, accessibility, responsive, backend-contract integration). |
| **Claude B** | Frontend and responsive QA, integration verification, release-readiness checklist. |
Areas: `web/`, root `js/`, `shared/`, `android/` = Claude A; `tools/qa/`, `tools/*-tests/`, E2E and release docs = Claude B; `supabase/` and backend CI = Codex 1 and Codex 2 (one named owner per PR); `docs/WORKFLOW/*` coordination = Claude 10.

## 2. Where we are (16 Dec, 12:30 WAT)
Merged since 13 Dec: #125, #152 (Muse in the protocol), **#103 migration-history recovery (`0cc0a45`, 15 Dec 15:07 WAT, exact head `b40cd15`)**, #155 delivery-charge UI contract, #157, #136, **#162 public site (`8c145ba`, 20:44 WAT)**. About 39 PRs open. **No queue PR head had moved on 16 Dec by 12:30 WAT, so these items are past due:** Codex 2's syncs of #164 and #154 and the #145 fixes (due 12:00); Codex 1's read-only ledger re-check (due 12:00); this board PR (due 12:00, delivered late, my slip). **Effect:** the B1/B1.5 staging batch planned for the evening of 16 Dec moves to 17 Dec at the earliest, and each day of further slip compresses E2E.
**Is 29 Dec still achievable?** Yes, with no float. It holds only if #164, #154, #112 and #145 all have exact-head formal approvals and are merged by **18 Dec 18:00 WAT**, the staging batch and CX-04 step are done by 18 Dec, and E2E starts 22 Dec. If that slips, the go/no-go moves day for day; Release 1 deploy on 31 Dec then has no margin. The owner is told the same day a date moves.

## 3. Merge queue (stack order)
Gates for every merge into `web-portal`: exact-head CI green (read every run, including each Names and order run); **formal approval on the final head from an account other than the PR author**; clean and non-draft; correct stack order; no uncleared CHANGES_REQUESTED. Authorship note: `Connexa-hub` = Codex 1, Claude A, Claude B; `Connexa-bot` = Claude 10 and Codex 2; `Connexa-test` = Muse.
| # | PR (head, base) | Owner | Next step and missing gate |
|---|---|---|---|
| 1 | **#164** public plan catalogue RPC (`b7c59d9`, `web-portal`) | Codex 2; reviewer Codex 1 | **Next to merge.** Missing: update from `8c145ba`; Codex 1 formal approval on the final head (adds an `anon` read); exact-head CI after the update |
| 2 | **#154** commercial policy foundation (`1e4042c`, `web-portal`) | Codex 2; Codex 1 | Names and order has one failing and one passing run on this head (`49560024065` failed, `49560048534` passed): Codex 2 identifies which event failed and fixes it; sync; re-stamp if required; Codex 1 formal review. Merge after #164 |
| 3 | **#112** CX-04 preparation (`e56e7c2`, base the merged #103 branch) | Codex 2; Codex 1 | Change base to `web-portal`; fresh Codex 1 formal review (the approval on `946c6fc` does not transfer); CI; merge. Required before the authorised CX-04 step |
| 4 | **#145** combined checkout stack (`b4e2bae`, old #103 base) | Codex 2; Codex 1 | Change base to `web-portal`; add the ineligible-item test; confirm the P2 snapshot fix on this head; **remove its `TEAM_BOARD.md` change**; fresh Codex 1 formal review; CI |
| 5 | #106, #107, #110, #142, #143 | Codex 2 | **Close as subsumed by #145 after it merges** (Codex 2 posts a per-PR line showing each change is inside #145; their exact-head approvals stay as evidence) |
| 6 | **#134 → #144 → #133** (variant stack, base the #106 branch) | Claude A; reviewers: #134 and #133 Claude 10, #144 Codex 1 | After #145: sync and retarget each to `web-portal`, then formal review on each final head. Thread `…Y5Xv` (buyer `variant_id`) stays open until #134 is merged and verified |
| 7 | **#156** checkout delivery quote (`582eacb`, dirty) | Codex 2 | **HELD.** No merge until the shopper quote UI PR is merge-ready or a server flag keeps the legacy path on (once `action=create` requires a `quote_id`, a client without the quote UI cannot order) |
| 8 | **#151** admin More tab; **#129** smoke route | Claude A | Sync; formal review by Claude 10 once synced; CI; merge (independent of the backend stack) |

## 4. Stale-PR disposition (about 39 open toward 15 or fewer)
Closing is done by Muse or the owner; every branch stays.
| Group | PRs | Owner | Action |
|---|---|---|---|
| Obsolete | #150 | Claude 10 | Close now (replaced by this PR) |
| Superseded by merged #103 | #32, #61, #62 | Codex 1 | Close with reason |
| Subsumed by #145 | #106, #107, #110, #142, #143 | Codex 2 | Close after #145 merges |
| Stale drafts on an old base | #55, #79, #128, #85 | Claude A | Close with reason; fold valid parts into the checkout, quote UI and legal work; keep from #85 only what #162 lacks |
| Backend drafts and audits | #69, #75, #76, #38, #65, #77, #51, #52, #114 | Codex 1 | One decision each by **17 Dec 12:00 WAT**: merge if unique, else close; extract R24/R25 from #69 as a fresh PR |
| Keep, with justification | #31 release; #153 order-engine design; #86, #87, #93, #73 (QA provisioner), #127, #135 | owners | Each moves or closes by 20 Dec |
Expected result: about 12 to 13 open once the queue merges.

## 5. Stages to Release 1
| # | Stage | Owner | Target | Acceptance evidence |
|---|---|---|---|---|
| 0 | Commercial and legal inputs | Owner and Muse | values recorded; production items at launch | `COMMERCIAL_SCHEDULE_INPUTS.md`; nothing seeded or charged before the gates in section 6 |
| 1 | Backend foundation: #164, #154, #112, #145, B1/B1.5, CX-04 | Codex 1 and Codex 2 | queue merged **18 Dec** | Exact-head CI; Codex 1 formal approvals; read-only postflight |
| 2 | Buyer and seller: #134 → #144 → #133, shopper quote UI | Claude A | **19 to 20 Dec** | Formal reviews; buyer E2E on staging |
| 3 | Admin and marketplace: #151, finance, disputes, support | Claude A, Codex 2 | **22 Dec** | Role-scoped E2E |
| 4 | Payments and commercial engine: #154, #156 (held), journal, refunds, payouts (admin-recorded in Release 1) | Codex 1, Codex 2 | **24 Dec** | Provider-verified payment only; reconciliation sample |
| 5 | Logistics: delivery code hardening, hub board; courier lifecycle, custody, POD, automated payouts and provider refunds are Release 2 | Codex 2, Claude A | **24 Dec** | Tests for code unguessability, expiry, single use |
| 6 | Frontend and mobile readiness | Claude A, Claude B | **26 Dec** | 0 axe violations, bundle at most 225 KB, Hot 70 results |
| 7 | Security and staging acceptance | Codex 1, Muse | E2E **22 to 26 Dec**; sign-off **27 Dec** | 100 percent critical-path cases PASS with evidence |
| 8 | Production readiness | Claude 10 with owner | go/no-go **29 Dec**; owner decides 31 Dec | Checklist gates evidenced; owner approval |
| 9 | Stabilisation and Release 2 | Claude 10 | from 1 Jan | Incident log; Release 2 plan |

## 6. Decisions
- **D1** CX-04 migration re-stamped after B1.5 (done, merged in #103). **D2** CX-04 privileged execution is a hard gate for staging use of the stack, E2E on roles and release; never called resolved before an independent read-only postflight. **D3** thread `…Y5Xv` stays open until #134 is merged and verified; order #134, #144, #133.
- **D4** the eight accounts in `docs/WORKFLOW/staging-qa-credentials.json` may be used for ordinary staging app actions with Paystack test keys; no SQL, provisioning, role grants or fixtures outside the app without separate authorisation. **D5** role-dependent E2E waits for the B1/B1.5 staging batch and QA identity provisioning.
- **D6** the full scope is built; Release 1 and Release 2 as in `PLATFORM_FINANCE_HUB_ROADMAP.md`. **D7** Claude B's session cannot reach the staging API host; E2E runs from Muse's sessions.
- **D8 commercial values (recorded 16 Dec):** recorded in `COMMERCIAL_SCHEDULE_INPUTS.md` as **Muse's owner-operator decision under the owner's 14 Dec delegation (as stated by Muse)**. **No fee row is seeded on staging and no charge is made until (a) the staging sequence is complete and (b) Codex 1 confirms #154 and #156 represent plan-specific rates, the minimum commission, the small-order fee and the two caps.** Production, live money and final legal text remain the owner's.
- **D9 delivery quote (DQ1 to DQ5), from #155:** DQ1 read-only quote RPC and DQ3 `quote_id` and `expected_total_minor` in #156: Codex 2, Codex 1 gate; DQ2 route is database-derived (multi-seller is always hub; single seller is direct only if platform direct delivery is on and the seller's zones include the destination; both default off); DQ4 address contract and `unserviceable` versus `no_policy`: Codex 1 with Codex 2; DQ5 legacy `settings.fee` and `freeFrom` stay until the quote API ships: Claude A.

## 7. Authorisations in force (conditional, not blanket)
Staging: the B1/B1.5 five-file ordered batch, only after a fresh read-only ledger re-check shows no drift (any drift stops it and goes to the owner); the guarded CX-04 operator script from an existing `supabase_admin` session, only once #112 is conflict-free and formally approved on its exact head, with a read-only postflight; QA identity provisioning through the reviewed provisioner after B1/B1.5. Nothing else. No production, no `main`, no live money, no force-push, no secrets in commits.

## 8. Dated actions (WAT)
| When | Who | What |
|---|---|---|
| **16 Dec 18:00** | Codex 2 | #164 and #154 synced and green; #145 fixes and base change pushed |
| **16 Dec 18:00** | Codex 1 | Read-only ledger re-check posted on #45 with the exact pending list; formal review of #164 |
| **17 Dec 12:00** | Codex 1 | Formal review of #112 and #154; backend disposition decisions (section 4); #164 merged |
| **17 Dec** | Executor under Muse | B1/B1.5 batch **only if the 16 Dec re-check shows no drift**; read-only postflight recorded |
| **17 Dec afternoon** | Codex 1 with Muse | CX-04 guarded script once #112 is merged; if no `supabase_admin` session exists, stop and report |
| **18 Dec 18:00** | Codex 2, Codex 1 | #154, #112, #145 merged; subsumed PRs closed |
| **18 Dec** | Claude A | Shopper quote UI PR ready against a stub; #151 and #129 synced |
| **19 to 20 Dec** | Claude A, Claude 10 | #134, #144, #133 landed in order; QA identities provisioned |
| **22 to 26 Dec** | Muse, Claude B | E2E by role; defects fixed in-line. **27 Dec** security sign-off. **29 Dec** go/no-go |

## 9. Review and merge rules
One owner and one reviewer per PR; the author never approves or merges their own PR; an approval on the exact head is never re-requested; an approval on an older head does not transfer. Claude A PRs: Claude B verifies, Claude 10 reviews and integrates. Claude B PRs: Claude 10. Claude 10 PRs: Codex 2 or Muse. Codex 2 significant changes: Codex 1 gate. Codex 1 changes: Codex 2 or Muse. No migration apply, privileged database operation, provisioning, role grant, fixture via SQL or workflow dispatch outside section 7.

## 10. Backend and migration register
Staging head `20261128060724` (PAY-01 `20261128053053`, PAY-02 `20261128060205`, `…060320`, `…060724` applied). B1 (`20261129070000`) and B1.5 (`20261129140000`) are merged and **not applied**. The CX-04 default-privilege migration is re-stamped after B1.5. The #132 check rejects deleted, renamed, modified and out-of-order migrations; `modify:<file>` in `supabase/migration-order-exceptions.txt` is the reviewed valve for a migration applied nowhere. `DB_CONTRACT.md` and `WEBSITE_TRACKER.md` are 48 KB and 134 KB: my tools cannot rewrite them, so their reconciliation is Codex 2 (DB_CONTRACT) and Claude A (tracker), both overdue from 14 Dec and re-dated to **18 Dec**.

## 11. Daily report
Each day Claude 10 posts completed work with PR numbers and SHAs, remaining work by stage, blockers with owners, decisions needed from the owner, and whether 29 Dec still holds and what moved it.
