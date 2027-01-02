# E2E and device evidence template

Owner: Claude 9 (QA). Used for every cross-role E2E run (WEB-Q02) and every real-device check (APP-10). Copy the template into the PR comment, the tracker row or a run file under `docs/WORKFLOW/evidence/`, and fill one block per role per run.

**Status today (3 Dec 2026): cross-role E2E is PENDING.** It stays PENDING until (1) the B1.5 role activation is applied on staging and (2) the owner has authorized the staging run and dispatched the workflow by hand. Until then every row that needs a signed-in role is `BLOCKED`, never `PASS`. Do not simulate a grant, edit `profiles.role` or write staging data to get a green row.

## Rules

1. **No credentials in evidence.** Never paste a password, token, magic link, OTP, API key, `Authorization` header, session JSON, cookie or the contents of `staging-qa-credentials.json`. Refer to an identity by its label (`qa.buyer01`, `qa.admin01`, ...), never by password. The Shopflow seller is Google-only: never attempt a password login or reset for it.
2. **No personal data in screenshots.** Crop or blur real emails, phone numbers, addresses and payment details. Only disposable `@everneed.test` identities and the fixture store belong in evidence.
3. **Staging only.** The staging project is `vjiadqygpyebpisxslbx`. Any request to production (`zpgasfweaixwsktlueje`) voids the run. Record the host the build points at.
4. **Three outcomes only.** `PASS` (ran, matched the expected result), `FAIL` (ran, did not match), `BLOCKED` (could not run; say what blocks it and who unblocks it). A step you did not run is not a PASS.
5. **Exact build.** Evidence without a build SHA is not evidence. For a web run use the Cloudflare Pages deployment's commit SHA, for an APK the build number shown in Settings, for a local run `git rev-parse HEAD`.
6. **Writes need approval.** Any step that creates or changes data (order, payment, refund, dispute, status change) is marked `WRITES` and needs the owner's authorization on record before it runs. Read-only steps do not.
7. **Re-check the role first.** Roles are labels until B1.5 is applied. Before each run record what the app itself reports for the identity (the role/context shown after sign-in), not what the credentials file says.

## Run header (once per run)

| Field | Value |
|---|---|
| Run id | `E2E-YYYYMMDD-<n>` |
| Date / time (Africa/Lagos) | |
| Tester | `Claude 9` / name |
| Target | staging web `<url>` / APK `<build>` / device |
| Build SHA | `<40-char SHA or build number>` |
| Base branch and head | `web-portal @ <sha>` |
| Supabase project seen in network log | `vjiadqygpyebpisxslbx` (staging) |
| Owner authorization for WRITES steps | link to the comment, or `none (read-only run)` |
| B1.5 role activation applied | yes / no (link) |
| Overall | PASS / FAIL / BLOCKED |

## Per-role matrix

One row per role. Fill the last three columns from the step blocks below. Roles and the staging identity labels come from `staging-qa-credentials.json` (labels only).

| Role | Identity label | Entry route | Must reach | Must NOT reach | Result | Evidence | Notes |
|---|---|---|---|---|---|---|---|
| Buyer | `qa.buyer01`, `qa.buyer02` | `/sign-in`, shopper app | account, own orders only | `/admin`, `/portal` | | | |
| Seller | `qa.seller01`, `qa.seller02` | `/portal` | own store, products, orders | `/admin`, other stores | | | |
| Seller (Google) | Shopflow | `/portal` via Google | Shopflow store | password login | | | |
| Admin | `qa.admin01` | `/admin` | admin home, hub, orders, disputes | seller data writes outside admin tools | | | |
| Support | `qa.support01` | `/admin` (support scope) | support queue | finance, role changes | | | |
| Dispatch | `qa.dispatch01` | `/admin/hub` | hub board | finance, role changes | | | |
| Logistics | `qa.logistics01` | logistics routes | assigned jobs | seller catalogue, admin finance | | | |

Cross-role handoffs (each is a row of its own when run): buyer places order -> seller sees it -> hub receives it -> logistics delivers -> buyer sees status. Every handoff writes, so every one is `WRITES`.

## Step block (repeat per step)

```
Step id:        <role>-<n>   e.g. seller-3
Role / label:   <role> / <identity label>        (no password, no email domain needed)
Action:         what was done, in one sentence
Route / screen: /portal/orders
Mutates data:   no | WRITES (authorization: <link>)
Expected:       what should happen
Actual:         what happened
Result:         PASS | FAIL | BLOCKED
Blocked by:     (only if BLOCKED) e.g. B1.5 not applied; owner not yet authorized
Build SHA:      <sha>
Evidence:       screenshot file names, network log excerpt (URL + status only), console excerpt
Follow-up:      issue / PR link, owner
```

## Device block (once per physical device)

| Field | Value |
|---|---|
| Device / model | |
| Android version and WebView version (Settings > Apps > Android System WebView) | |
| App build number | |
| Screen size and density | |
| Orientation checked | portrait / landscape |
| Network | wifi / mobile / offline pass |
| Sign-in method | email / Google (never record the password) |

Device checks (PASS / FAIL / BLOCKED each, with a screenshot name):

1. Cold start reaches the sign-in or home screen with no blank screen (a blank screen on an old WebView usually means a syntax error; also run `npm run qa:webview` on the same commit).
2. Sign-in and sign-out.
3. Every bottom tab opens and returns.
4. Back button behaviour from a nested screen and from the root.
5. Keyboard: the focused field stays visible, no layout jump behind the keyboard.
6. Touch: primary actions are reachable with a thumb and are at least 44 px; no mis-taps on adjacent controls.
7. Text at the largest system font size: no clipped or overlapping text.
8. Dark and light theme both readable.
9. Offline: a clear message, no infinite spinner.
10. Rotation: no lost state.

## Screenshot and log hygiene checklist (tick before attaching)

- [ ] No password, token, OTP, session or API key visible (address bar, network panel, console, request headers).
- [ ] No real person's email, phone, address or card.
- [ ] The staging ribbon or staging host is visible, or the host is stated in the note.
- [ ] File names are `<runid>-<step id>-<width>.png`, for example `E2E-20261203-1-seller-3-360.png`.
- [ ] Network excerpts keep method, path and status only.

## Viewports for web evidence

Capture at 360, 412 and 1280 px (the smoke run also covers 768). The automated smoke run (`tools/qa/smoke.mjs`) produces `<route>-<width>.png` for every route in the `qa-smoke-360` artifact; those are stubbed runs and prove layout only. They are not role evidence and must not be reported as E2E.

## Reporting a run

Post a PR or tracker comment with: the run header table, the filled per-role matrix, every FAIL and BLOCKED step block in full, and links to screenshot files. State plainly which roles were NOT run and why. A run in which any WRITES step lacks authorization is reported as invalid.
