# Everneed frontend quality audit — 20 Dec 2026

Owner feedback on preview APK `1c187fd` (Hot 70): old logo gone, app feels
cheaper than the build previously tested, onboarding needs a better, more
animated design, login page/flows need a better approach, testing data not
showing. Owner direction: detailed frontend work to public-marketplace
standard, not a patch. Muse lane; backend stays Codex 1/2.

## Root causes found

1. **Logo/icon/splash.** Committed Android tree still carries default
   Capacitor blue launcher icons, splash bitmaps, white adaptive background
   and the default Android-robot foreground vector. The real Everneed mark
   exists (`assets/icon-only.png`, `assets/logo.svg`: green tile, white "e",
   gold dot) but only CI generates it (`@capacitor/assets` step in
   `build.yml`, unpinned via npx). The local preview build therefore shipped
   the blue default. Fix in this PR: vector adaptive foreground +
   monochrome layer mirroring `logo.svg` inside the safe zone, green
   adaptive background. Legacy mipmap/splash PNGs were regenerated locally
   for the v2 preview APK; binary PNGs cannot travel through the connector
   push, so committing regenerated PNGs (and then removing/pinning the CI
   generation step) remains a git-operator follow-up. Brand drift also
   noted: web favicon/OG use a different green/gold pair, name casing
   varies (EverNeed/Everneed/everneed), apple-touch icon is 64px.
2. **Testing data.** Preview correctly points at staging
   (`vjiadqygpyebpisxslbx`); config fails safe to staging for non-main
   builds. Staging catalogue is empty/slow (products/banners/public_stores
   reads timed out 20 Dec; collections=22), `data/products.json` is `[]`,
   and the 19 Dec E2E found 0 products / QA roles all `customer`. The older
   tested build likely had live data (live project has 8 products) — the
   preview must not switch to live. Seeding/provisioning is backend
   (Codex) lane. Frontend fix: empty home/shop now renders a marketplace
   hero, category grid, trust/assurance cards and an honest preview note
   instead of a bare "no products" screen that reads as broken/cheap.
3. **Cheap feel.** Plain centred onboarding (dots + scene + text), bare
   icon-and-form login, small touch targets in places, flat empty states,
   no trust signals. Motion scenes themselves are good (inline SVG, token
   colours, reduced-motion end states).

## Fixes in this PR

- Onboarding: brand top bar with Skip, expressive arched stage card with
  animated scene, progressbar semantics, kicker + larger display type,
  trust chips (verified sellers / secure payment / order tracking),
  permission rationale note, sequenced entrance animation, reduced-motion
  respected (incl. permission badge visibility fix).
- Login/auth: brand header with "Browse first", card sheet, visible
  labels, 16px inputs (no iOS zoom), focus rings, "Welcome back" with the
  entered email shown, trust chips. Flow logic unchanged.
- Home/shop: marketplace hero (dark green/gold), category cards,
  assurance cards, honest staging note when catalogue empty; larger
  header logo, 46px targets, stronger card/price hierarchy, product card
  aria-labels with price/stock, mode switch and nav polish, product/cart/
  checkout type and spacing lift. Tokens only; contrast checks pass.
- Icon: vector adaptive foreground + monochrome, green background.

## Verified

- `node tools/check.mjs` — all checks passed (incl. 18-theme contrast).
- Web bundle budget unchanged in kind (CSS additions are small; budget
  script's web-site assembly failures pre-date this change).
- Preview APK v2 rebuilt/repacked and signature-verified; icon, splash,
  onboarding, login and empty-home changes are inside the APK. Headless
  screenshot capture was unavailable in the build VM, so screens are
  described, not pictured — owner Hot 70 test is the visual gate.

## Remaining (not in this PR)

- Commit regenerated legacy icon/splash PNGs via git operator; pin or
  remove CI `@capacitor/assets`; splash vector + dark splash; unify web
  favicon/OG palette and name casing; 180px apple-touch + manifest.
- App-shell axe/touch smoke (only web routes covered today), app bundle
  budget, font weight gaps (faux-bold), offscreen motion pause.
- Backend (Codex): staging seed catalogue + QA role/store provisioning so
  testing data shows; quote path (#154/#156) for checkout depth.
- S1 seller-in-app packaging still pending; Sell switch may not open a
  seller workspace in preview.

## Google sign-in (owner report 20 Dec 03:42)

Android uses native Credential Manager (`@capgo/capacitor-social-login`)
with the Web client ID in `js/config.js`; that only works when the APK
signing SHA-1 is registered on the Google Android OAuth client for
`com.everneed.store`. Registered/working staging APK SHA-1 is
`B8:44:54:C7:27:E7:B9:5E:5F:59:8D:E4:83:35:FC:81:66:06:69:AF`
(WEBSITE_TRACKER WEB-F08); the local preview APK is signed with a different
debug key (`62:24:B7:3C:…:62:24:38`), so native Google rejects it. Staging
Supabase reports Google provider enabled (checked `/auth/v1/settings`
20 Dec); live Google is disabled, correctly.

Frontend fix: on native failure (not user cancel), fall back to browser
OAuth PKCE returning via `com.everneed.store://auth/callback` (deep-link
receiver already in AndroidManifest + `oauthComplete`), which does not
depend on signing key. Backend/config needed (Codex/owner lane): confirm
staging Supabase Auth redirect allow-list contains exactly
`com.everneed.store://auth/callback`; keep CI signing stable via
`ANDROID_DEBUG_KEYSTORE_BASE64` secret so native sign-in works in CI APKs;
register release/Play SHA-1 separately before production. Do not register
throwaway preview debug keys as a long-term fix.
