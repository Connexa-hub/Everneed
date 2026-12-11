# Release readiness checklist (Claude B)

Owner: Claude B (QA and Integration). Status: **started 9 Dec**. Section 1 is a dated snapshot; later sections are still to do (see the end).

## 1. Open pull requests: exact-head CI and formal reviews (snapshot, 9 Dec 2026)

Read from the GitHub API on 9 Dec for every open PR (51). **CI** is the result for the PR's **current head SHA** only: `Install and test` and `Database tests` (the apk build and CodeRabbit are skipped or advisory and not counted). **Reviews** are formal GitHub reviews by people and the Everneed bot accounts, with the SHA each was left on; a review on an older SHA does not count for the head shown. `none` means no formal review exists. `chatgpt-codex` comments are automated and are not a review gate. Mergeable is GitHub's value on the day (`unknown` = not computed yet). Re-run this table before every merge decision; it is a snapshot, not a live status.

| PR | Head | Draft | Mergeable | CI at head | Formal reviews (SHA) |
|---|---|---|---|---|---|
| #145 integration: validate variant checkout + financial snapshot  (Connexa-bot, base `codex1/staging-migration-history-recovery-20261202`) | `4b0e966` | no | clean | Install pass DB pass | none |
| #144 test(shop): trace variant ID through buyer checkout (Connexa-bot, base `claude/agent-3/buyer-variant-selection`) | `2ed5a4c` | no | unknown | Install pass DB pass | none |
| #143 feat(db): enforce seller variant entitlement and 60-item cap (Connexa-bot, base `codex2/variant-option-uniqueness-v2`) | `b19381e` | no | clean | Install pass DB pass | none |
| #142 feat(db): enforce unique active variant options (V2) (Connexa-bot, base `codex1/variant-checkout-corrections-20261202`) | `1d5c023` | no | clean | Install pass DB pass | none |
| #138 fix(claude-2): sign out also ends this device's server sessi (owner, base `web-portal`) | `dee74c6` | no | unknown | Install pass DB pass | none |
| #137 fix(qa): restrict route fixtures to GET requests (Connexa-bot, base `web-portal`) | `c328184` | no | clean | Install pass DB pass | Connexa-hub approved `c328184`; Connexa-hub approved `c328184` |
| #136 [WEB-AD12/AD16] Admin finance read-only views (balances, led (owner, base `web-portal`) | `e4522db` | yes | unknown | Install pass DB pass | none |
| #135 [C6] CX-06 findings for Codex: negative balance, positive re (owner, base `web-portal`) | `6124faf` | yes | unknown | Install pass DB pass | none |
| #134 SHOP-04: buyer variant selection, cart and checkout payload  (owner, base `codex1/variant-checkout-corrections-20261202`) | `b6b6c40` | yes | clean | Install pass DB pass | Connexa-bot changes requested `4ebbb21` |
| #133 WEB-S25: seller variant manager (create, edit, archive), sta (owner, base `codex1/variant-checkout-corrections-20261202`) | `5ad6346` | no | clean | Install pass DB pass | none |
| #132 [CI] Derive migration replay order from the directory (no ha (owner, base `web-portal`) | `367b3a9` | yes | behind | Install pass DB pass | Connexa-bot changes requested `367b3a9`; Connexa-hub comment `367b3a9`; Connexa-hub comment `367b3a9` |
| #130 [QA-06] Claude 9: offline runner also runs tools/web-public- (owner, base `web-portal`) | `b89d486` | no | unknown | Install pass DB pass | none |
| #129 [QA] Claude 8: add /shop (app handoff page) to the 360 px sm (owner, base `web-portal`) | `6152cbc` | yes | unknown | Install pass DB pass | none |
| #128 Claude/agent 3/supa signout race (owner, base `web-portal`) | `361c7ff` | yes | unknown | Install pass DB pass | none |
| #127 [QA-04 follow-up] Claude 8: plain-value fallbacks for Chrome (owner, base `web-portal`) | `22494c9` | yes | unknown | Install failure DB pass | none |
| #126 QA: admin orders monitor states in the smoke matrix (for #80 (owner, base `claude/agent-4/admin-orders-monitor`) | `ab71186` | no | clean | Install pass DB pass | none |
| #125 QA: disputes routes in the smoke matrix (for #58) (owner, base `claude/agent-7/admin-disputes`) | `e8b9ca7` | no | dirty | Install pass DB pass | none |
| #121 docs(claude-2): Hot 70 device test script for #74, #83, #105 (owner, base `web-portal`) | `1c04398` | no | unknown | Install pass DB pass | none |
| #120 Seller gates follow-up: editor, stock, inbox reply, earnings (owner, base `web-portal`) | `2d1e12e` | no | unknown | Install pass DB pass | none |
| #114 docs: sync backend review and integration checkpoint (owner, base `web-portal`) | `d459a0d` | no | dirty | Install pass DB pass | Connexa-bot changes requested `082746c`; Connexa-bot changes requested `c38aaf5`; Connexa-bot changes requested `9352504`; Connexa-bot approved `d459a0d` |
| #112 fix(db): prepare privileged CX-04 default ACL remediation (Connexa-bot, base `codex1/staging-migration-history-recovery-20261202`) | `946c6fc` | no | dirty | Install pass DB pass | Connexa-hub changes requested `f081cc0`; Connexa-hub approved `f081cc0`; Connexa-hub changes requested `f081cc0`; Connexa-hub approved `946c6fc` |
| #110 fix(finance): enforce scoped offers and explicit checkout ro (Connexa-bot, base `codex1/staging-migration-history-recovery-20261202`) | `f1e48a1` | no | clean | Install pass DB pass | Connexa-hub approved `f1e48a1`; Connexa-hub approved `f1e48a1` |
| #108 Docs: correct three Codex findings in the trust and safety a (owner, base `web-portal`) | `03c0379` | no | unknown | Install pass DB pass | none |
| #107 fix(payments): route card checkout through v2 financial snap (Connexa-bot, base `codex1/staging-migration-history-recovery-20261202`) | `ab83479` | no | clean | Install pass DB pass | Connexa-hub changes requested `9cc06f6`; Connexa-hub approved `ab83479`; Connexa-hub approved `ab83479` |
| #106 fix(checkout): preserve variant pricing and reservation safe (owner, base `codex1/staging-migration-history-recovery-20261202`) | `1159e1c` | no | clean | Install pass DB pass | chatgpt-code comment `e17436f`; Connexa-hub comment `1119e58`; Connexa-hub comment `417d3f5`; Connexa-bot approved `17d8218`; Connexa-bot changes requested `17d8218`; Connexa-bot approved `1159e1c` |
| #103 db: restore canonical staging migration history and regressi (owner, base `web-portal`) | `a80c2d8` | no | dirty | Install pass DB pass | chatgpt-code comment `9589784`; Connexa-bot comment `0306b0e` |
| #93 [CX-12] Claim database regression coverage audit (Codex 2) (owner, base `web-portal`) | `966d34b` | yes | dirty | Install pass DB pass | chatgpt-code comment `91eb7a2`; Connexa-bot changes requested `91eb7a2`; Connexa-bot approved `966d34b`; Connexa-hub comment `966d34b` |
| #87 PAY-01B: Guard shared manual settlement core (owner, base `codex/payment-confirm-cancel-guards`) | `0bfc893` | yes | clean | Install pass DB pass | none |
| #86 CX-16: Harden store suspension, reinstatement and product re (owner, base `web-portal`) | `daaa3c1` | yes | unknown | Install pass DB pass | none |
| #85 [WEB-M06] Claude 8: /legal policy pages + consent/claims aud (owner, base `web-portal`) | `4b2c023` | yes | unknown | Install pass DB pass | none |
| #79 APP-05: shopper order history and tracking audit (Claude 3) (owner, base `web-portal`) | `472c6b3` | yes | unknown | Install pass DB pass | none |
| #77 FIN-03: Record staging refund audit and implementation gates (owner, base `web-portal`) | `cddc0d0` | yes | unknown | Install pass DB pass | none |
| #76 PAY-02: Add secure searchable admin order directory RPC (owner, base `web-portal`) | `7b82f81` | no | unknown | Install pass DB pass | chatgpt-code comment `9fa1825` |
| #75 PAY-01: Guard bank-transfer confirmation and paid-order canc (owner, base `web-portal`) | `a3fb763` | no | unknown | Install pass DB pass | chatgpt-code comment `0b42825` |
| #73 R26: add staging-only QA Auth Admin provisioner (owner, base `web-portal`) | `de8cb8f` | yes | unknown | Install pass DB pass | none |
| #69 backend: temporary seller store pause and unique names (owner, base `web-portal`) | `22dd67f` | no | unknown | none | chatgpt-code comment `d934b0e` |
| #65 docs: add staging QA account runbook (owner, base `web-portal`) | `736a2da` | no | unknown | Install pass DB pass | none |
| #62 [CX-01] Fix staging hub issue and dispatch transitions (owner, base `codex/cx04-public-table-privilege-trim`) | `7c4c30e` | yes | clean | Install pass DB pass | none |
| #61 [CX-04] Trim non-API privileges on public tables (owner, base `web-portal`) | `525fc36` | yes | unknown | Install pass DB pass | none |
| #58 WEB-AD11: read-only admin disputes queue and case detail (Cl (owner, base `web-portal`) | `9d0689e` | no | unknown | Install pass DB pass | none |
| #55 SHOP-01: shopper Paystack return/recovery (Claude 3) (owner, base `web-portal`) | `ffcb70f` | yes | unknown | Install pass DB pass | chatgpt-code comment `73ec792` |
| #52 docs: Phase A preliminary direct-write dependency map (owner, base `web-portal`) | `ebecb5b` | yes | unknown | Install pass DB pass | none |
| #51 [B2-AUDIT] Map live RPC authorization and access boundaries (owner, base `web-portal`) | `cff3a2d` | yes | unknown | Install pass DB pass | none |
| #43 Replace Android browser Google login with native account pic (owner, base `web-portal`) | `f4e2132` | yes | unknown | Install pass DB pass | none |
| #42 Harden Google sign-in and Paystack checkout recovery (owner, base `web-portal`) | `96565c3` | yes | unknown | Install pass DB pass | none |
| #41 Build isolated seller workspace packaging for Android (owner, base `web-portal`) | `9ea50f0` | yes | unknown | Install pass DB pass | none |
| #40 Replace Android Google browser OAuth with native account cho (owner, base `web-portal`) | `65ad6b2` | yes | unknown | Install pass DB pass | none |
| #38 Guard seller acceptance after deadline (owner, base `web-portal`) | `fefe35b` | no | unknown | Install pass DB pass | chatgpt-code comment `6035ee3`; chatgpt-code comment `6035ee3`; chatgpt-code comment `fefe35b` |
| #36 Add Google sign-in to Android app (owner, base `web-portal`) | `5c65ba3` | no | unknown | Install pass DB failure | chatgpt-code comment `764fdee` |
| #32 Draft: Variant-aware checkout and inventory restoration (owner, base `web-portal`) | `bdc6a89` | yes | unknown | Install pass DB pass | none |
| #31 Marketplace backend, payment lifecycle and CI hardening (owner, base `main`) | `73e9a4d` | no | clean | Install pass DB pass | none |

### What the table shows

- **CI failing at head:** #127, #36. #127 fails Install and test; #36 fails Database tests.
- **No CI at all at head:** #69 (no check runs found for that SHA).
- **Merge conflicts (dirty):** #125, #114, #112, #103, #93.
- **Latest formal review is changes requested, on the head:** #132 (`367b3a9`). #134's changes-requested review is on an older SHA (`4ebbb21`), so it does not cover the current head `b6b6c40`; it needs a fresh review before merging.
- **Approved on the exact head:** #137, #114, #112, #110, #107, #106, #93.
- **No formal review of any kind:** 35 PRs. 20 of them are drafts.

## 2. CI status of the QA PRs (11 Dec)

- #126 (orders-monitor smoke) head `16b36e1`: Install and test and Database tests pass; mergeable clean; retargeted to `web-portal`.
- #130 (offline public-site tests) head `66fa9be`: Install and test and Database tests pass; mergeable clean.
- #125 (disputes smoke): base is still `claude/agent-7/admin-disputes` and it waits for #58 (open, head `b06bf31`, mergeable clean). Retarget and run it after #58 lands.
- #137 (QA fixtures GET-only): behaviour verified by Claude B on `c328184` (see the PR comment); review gate is Codex 1.

## 3. Release gates (all PENDING until evidence is attached)

A gate is PASS only with evidence: a CI link on the exact head, a review ID on the exact SHA, a staging run record, or the owner's device report. Today every gate below is **PENDING**.

| Gate | Pass condition | Owner | Evidence | Status |
|---|---|---|---|---|
| G1 `web-portal` CI green on its head | Install and test, Database tests, website syntax all success | Claude 10 | CI link on head SHA | PENDING |
| G2 Open PRs without owner or review | 0 PRs without an owner; 0 merged PRs with an uncleared CHANGES_REQUESTED | Claude 10, Claude B | Section 1 table, refreshed | PENDING |
| G3 Backend applied on staging | Migrations in the #103 stack and B1 `my_access()` applied, owner-authorised, postflight recorded | Codex 1, Codex 2, owner | Postflight record | PENDING |
| G4 Seller path on staging | E2E S1 to S5 pass | Claude B (run), Claude A (fix) | Run record, screenshots | PENDING |
| G5 Buyer path on staging | E2E B1 to B6 pass (variants, Paystack test keys) | Claude B, Claude A | Run record | PENDING |
| G6 Admin path on staging | E2E A1 to A5 pass | Claude B, Claude A | Run record | PENDING |
| G7 Device checks | Hot 70 T1 to T7 recorded as PASS or a logged defect | Owner with Claude B | Owner's report | PENDING (no result yet) |
| G8 Isolation | No request reaches the live Supabase project from any non-main build | Claude A, Claude B | `check-seller-bundle`, smoke "external hosts" line | PENDING (CI checks it; no release-candidate run yet) |
| G9 Defects | 0 open P0/P1 | Claude B | Section 6 | PENDING |

## 4. End-to-end scripts (all PENDING)

Run on **staging only**, with the staging QA accounts (kept by the owner), after G3. QA runs never write outside the QA accounts' own data, never touch the live project and never use real payment cards (Paystack test keys only). Record for each case: date, build SHA, PASS or FAIL, screenshot or note, defect link.

**Seller (store owner account)**
- S1 Sign in, open the seller workspace, see only own store. Expected: own store name, no other store's data.
- S2 Create a product with two variants (price, stock, one on sale), save, reload. Expected: product and variants persist; the sale price shows only inside its window.
- S3 Edit stock to 0 for one variant. Expected: that option shows sold out to buyers; the other still sells.
- S4 Open Orders, open an order, move it to the next allowed status. Expected: status changes; the buyer sees it.
- S5 Sign out. Expected: back to sign-in; the old session no longer works (after #138 merges).

**Buyer (buyer account)**
- B1 Sign in, open a product with variants. Expected: "From" lowest price until an option is chosen; chosen option shows its own price.
- B2 Add two different options of one product to the cart. Expected: two lines, own prices, totals correct.
- B3 Try to check out with an option missing. Expected: blocked with a clear message.
- B4 Pay with a Paystack test card. Expected: order created with `variant_id`, amount equals the server price, order visible in history with the option label.
- B5 Forgot password by emailed code (#83). Expected: code arrives, new password works, unknown email shows the same message.
- B6 Order a sold-out option (race: stock changed after adding). Expected: server refuses, buyer sees a clear message, no charge.

**Admin (admin account)**
- A1 Orders monitor: list, open an order, confirm payment on a test order. Expected: status and audit trail update.
- A2 Hub board: order in `ready_for_delivery` appears in "To dispatch" (needs the fixture; currently unverified).
- A3 Disputes: open, resolve a test dispute (after #58 lands).
- A4 Finance and earnings pages load with test data and no console errors.
- A5 Permission gates: a seller account cannot open `/admin`; an admin without a permission cannot do that action (needs `my_access()` on staging).

**Support**
- C1 A buyer message to a seller arrives and notifies the seller. C2 A support-role account can view but not edit orders (needs the role on staging; PENDING backend).

## 5. Device results (owner, Infinix Hot 70)

Script: `SELLER_APP_EXPERIENCE_SPEC.md`, section "Hot 70 device test script" (PR #121, not yet merged). **No result recorded yet** for #74 (T1 to T3), #83 (T4), #105 (T5, T6), #138 sign-out and APP-13 Google sign-in (T7).

| Test | Result | Date | Build | Note |
|---|---|---|---|---|
| T1 to T7 | PENDING | | | |

## 6. Open defects

None recorded by Claude B yet (no staging run has happened). Known limitations that are not defects: Google-only accounts can set a password through recovery (accepted); seller route inside the app relies on the `#` route assumption until T1 passes; `ready_for_delivery` fixture missing, so the hub "To dispatch" tab is unit-tested only.

Rules: no staging writes by QA runs; the live Supabase project is never contacted; nothing is marked PASS without evidence.
