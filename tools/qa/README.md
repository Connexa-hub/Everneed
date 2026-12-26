# QA-01: 360 px smoke, accessibility and bundle budget

Runs in CI inside **Install and test** through the composite action `.github/actions/qa-smoke`. Owner: Claude 9.

| Check | File | Fails when |
|---|---|---|
| Smoke at 360 px | `smoke.mjs` | uncaught page error, console error, blank or error screen, horizontal overflow, any request reaching the production Supabase ref, touch targets under 44 px or axe violations **above the baseline** |
| axe canary | `axe-canary.mjs` | axe does not flag known-bad markup (so a blind axe can never report a false "0 violations") |
| Bundle budget | `bundle-budget.mjs` | eager JS+CSS (gzipped) over `budget.json` |
| Report | `report.mjs` | never; writes the Markdown that CI posts as one updating PR comment |

Supabase is stubbed (REST `[]`, RPC `null`); no real project is contacted.

## Run locally
```
mkdir -p web/assets/css web/assets/js && cp css/tokens.css css/fonts.css web/assets/css/ && cp -r fonts web/assets/fonts && cp js/theme.js web/assets/js/ && cp shared/*.js web/assets/js/
npm install            # playwright-core + axe-core (axe is skipped, with a notice, if missing)
node tools/qa/bundle-budget.mjs --site web
node tools/qa/smoke.mjs --site web        # screenshots and report.json land in tools/qa/out/
```

## Viewport matrix (QA-04) and per-route fixtures
Every route runs at 360, 412, 768 and 1280 px (`--widths 360,768` narrows it). Touch-target and axe baselines apply at 360 px only; the other widths fail on overflow, page errors, console errors, the boot overlay, a missing shell and blank or error screens, and appear as `<route>@<width>` in `report.json`. A route may carry `stub: { <table>: [rows] }`, answered for GET `/rest/v1/<table>` only (never writes). A route may also set `hang: [table]` (never answered: loading state), `fail: [table]` (answered with a 500: error state) and `expect: 'text'` (must be on screen, so a state that was not reached fails). Any write attempt (non-GET REST call, or an RPC that sounds like a write such as `admin_confirm_payment` or `cancel_order`) fails the run and is answered 403, so the smoke can never change data. `--only a,b` runs just those routes locally. `report.json` keeps `touchDetail` (exact small elements) for the 360 px run; see `docs/WORKFLOW/QA_TOUCH_TARGET_REPORT.md`.

## Legacy Android WebView guard (QA-04)
`node tools/qa/legacy-webview-guard.mjs` parses web and app JS as ES2017 and counts JS APIs and CSS features newer than Chrome 60 (Capacitor 6, minSdk 22). `--list` shows everything, `--update-baseline` locks in fixes; only new findings fail. Needs `acorn` (devDependency).

## Baseline
`baseline.json` holds the counts of known issues per route. The run fails only when a count goes up. When you fix issues, lower the numbers with `--update-baseline` in the same PR. axe is baselined at zero violations per route.

## When the budget fails
Do not raise `budget.json` first. Code used by one screen belongs behind `ds-lazy.js`, not in `index.html`. Raise the limit only with a reason in the PR.

## Not covered yet
The root shopper app (`index.html` at the repo root), staging E2E (WEB-Q02, needs test accounts), real-device checks (APP-10).

## Blank-input E2E (`blank-input.mjs`)
Opens every reachable form in Chromium at 360 px, then submits it **empty** and then **whitespace only**, for each submit-like button, with every Supabase call stubbed and recorded. Fails (exit 1) when a blank submit sends a write, an auth request (`/auth/v1/token`, `/signup`, `/otp`, `/user`) or a function call; on an uncaught page error; on a blank screen; or on any request to the production ref. A blank submit that gives no visible feedback (no message, no invalid field, no scroll, no disabled button) is listed as SILENT and fails only with `--strict`. Multi-step flows (sign-in, create account) are walked step by step with plausible values and each step is tested blank. Screenshots of every silent or failing attempt land in `tools/qa/out/`.
```
node tools/qa/blank-input.mjs --site web [--only sign-in,create-account] [--strict] [--list]
```
Not covered: the shopper app screens in the Android app (root `js/`, e.g. checkout address, profile, recovery code step), and any seller or admin form that only appears with real data. Needs a staging run for those.

## Shopper-app QA (root `index.html`, the Android app)
- `node tools/qa/app-viewport.mjs [--scheme light|dark|both] [--widths 360,390,412] [--update-baseline]`: onboarding, Home and empty Home at Hot 70 widths, in light and dark (default both). Fails on page or console errors, horizontal overflow, tab bar not fixed and inside the viewport, a write to Supabase, and a staging ribbon that intercepts taps. It also counts touch targets under 44 px per screen and width (light only) and fails when a count goes **up** past `tools/qa/app-touch-baseline.json`; `--update-baseline` rewrites that file after a reviewed change. Needs Playwright with Chromium; not part of CI yet.
- `node tools/qa/app-bundle-budget.mjs`: gzip size of every eager script and stylesheet in `index.html`, against `tools/qa/app-bundle-budget.json` (JS and CSS separately). The same check runs offline as `tools/shop-tests/app-bundle-budget.test.mjs` inside `node tools/qa/run-tests.mjs`, so CI already enforces it.
