# One Android app (Shopper + Seller modes) and a separate web: audit and plan

Owner: Claude A. Asked by the owner via Muse, 17 Dec 2026. **Plan only; no product code changed.** Staging only; no staging or production writes; nothing to `main`. Measured on `web-portal` @ `7684c38`.

## 1. Audit: what exists today

**The Android app is already one app with a mode switch, but the seller half is not packaged yet.**
- `capacitor.config.json`: `appId com.everneed.store`, `webDir: www`. `www/` is built in CI (`.github/workflows/build.yml`, "Prepare app files") by copying **only** `index.html favicon css js data fonts`. That is the shopper app. `android/` is a committed native project; `tools/prepare-android.mjs` adds permissions (camera, mic, location, notifications) and AdMob.
- The seller workspace is `web/`. `tools/assemble-seller-bundle.mjs` already assembles it into `www/seller/` (copies shared files, removes the live Supabase project for non-`main` builds, shares the shopper session `en_sess`) and `tools/check-seller-bundle.mjs` checks it. **CI runs these as a check only (build.yml lines 35 to 40); the app build step does not copy `www/seller/` into the APK.**
- `js/mode.js` (Shop / My Store switch) already targets `ENTRY=/seller/index.html`. The agreed design is in `SELLER_APP_EXPERIENCE_SPEC.md` (session hand-over, `EV_NATIVE_SELLER` flag, `ds-app.js` phone shell). X2-05 (shopper link into the seller shell) waits for B1 to be applied.
- The shopper app also carries **older in-app merchant and admin code** (`js/merchant/merchant.js`, `js/admin.js`, `js/adminx.js`, `js/admin-sellers.js`, about 25 KB gz) that overlaps the web seller and admin workspaces.

**Bundle composition (gzip, measured).**
- App, shopper only: JS 67.5 KB (`app.js` 19.4, `merchant.js` 8.0, `adminx.js` 6.7, `admin.js` 6.1, `shop.js` 5.4, `auth.js` 5.1), CSS 12.9 KB, fonts 119 KB. About 80 KB of code, bundled as local files.
- Web `index.html` eager: **223.9 KB over 50 files** (budget 225; the 224.2 figure in my M3E audit used a slightly different assemble). It is one SPA that loads public site, seller workspace and admin console on every page. Approximate split by audience: shared design system and core 56.7 KB, public marketing and flows 97.4 KB, seller workspace 50.3 KB, admin 19.5 KB. The public group includes `chat.js`, `setup.js`, `seller-flow.js`, which the seller may also need, so treat 97 as an upper bound.
- If `web/` is bundled whole into the app, the app carries about 224 KB eager from `www/seller/` on top of 80 KB.

**Seller portal today.** Desktop and phone both come from `web/` (`workspace.js`, `portal.js`, `ds-seller.js`, `ds-app.js`, `ds-hub.js`, `ds-variants.js` and lazy modules). The seller E2E is still PENDING (needs B1/B1.5 applied and owner-authorised steps), so nothing seller-side has passed on staging.

## 2. Target architecture

```
                         Supabase (staging / prod) + Paystack, Edge Functions
                                  ^                         ^
              same RLS, RPCs, session format (en_sess)      |
                 |                       |                  |
   Android app (Capacitor)         Web (Cloudflare Pages)
   - Shopper mode  www/ (root)     - Public site / SEO / pricing / help / legal
   - Seller mode   www/seller/     - Desktop seller workspace
     (seller-only entry)           - Admin console (desktop-first)
```
- **One APK, two modes.** Shopper mode stays the root app. Seller mode is a seller-only build of the web workspace served from `www/seller/`, opened from `js/mode.js`. Same stored session, so nobody signs in twice. Admin stays web (desktop), with the existing in-app admin kept until parity is proven.
- **Web separate.** Public pages stay lean and SEO-visible; the desktop seller workspace and admin stay web. The web entry stops loading seller and admin code on public pages.
- **Shared contract, not shared bundle.** Backend (Supabase, Paystack, functions), design tokens (`css/tokens.css`, generated) and `shared/*.js` (icons, config, supa, geo) are the single sources. Both builds copy from them in CI; no code is forked.

## 3. What stays web-only
Marketing and public pages (home, about, how it works, sellers, help, pricing, early access), legal pages (`/terms`, `/privacy`), SEO files, sitemap and social previews, Cloudflare Pages functions, the `/shop` hand-off page, auth landing and recovery pages, the **desktop** seller layout, and the **admin console** (until the owner decides otherwise).
**App-only:** shopping, cart, checkout, native permissions (camera, location, push), AdMob.

## 4. Migration phases and sequencing

| Phase | What | Needs | Fits before the 29 Dec go/no-go? |
|---|---|---|---|
| S0 | This audit (docs). | none | yes, today |
| S1 | **Package, do not restructure.** The app build step also runs `assemble-seller-bundle.mjs` into `www/seller/`, sets the native seller flag, and a CI check confirms `www/seller/index.html` is in the app files. Nothing in `web/` changes. Staging config only for non-`main` builds. | none to build; **seller E2E needs B1/B1.5 applied** | yes, small, target 19 Dec |
| S2 | Web entry split: public pages stop eager-loading seller and admin code (lazy by route through `ds-lazy.js`). | S1 merged; seller regression tests | **after** go/no-go (30 Dec to 7 Jan) |
| S3 | Seller-only app entry: strip public marketing code out of `www/seller/`; retire the duplicate in-app merchant and admin code after a parity check. | S2; owner sign-off on parity | after launch staging |
| M3E P1 (tokens) | Independent of the split: tokens are generated once and both builds copy them. **Can go first or in parallel.** | none | yes |
| M3E P2 (icons) | `shared/icons.js` is shared by both builds; no conflict. | SVG data (still open) | yes if the data arrives |
| M3E P3 (Home, Product) | Root app only. No conflict. | P1, P2 | after 24 Dec |
| M3E P4 (Seller dashboard) | Touches the same `web/` files S2 and S3 change. **Sequence after S1 and either before S2 or after S2, never mixed in one PR.** | S1 | decided after go/no-go |

## 5. Bundle-budget relief (against 223.9 / 225 KB)
- **Web, which the budget gates today: about 70 KB gz.** Moving seller (50.3) and admin (19.5) out of the public eager path takes web eager to roughly 154 KB, headroom about 70 KB. Delivered by **S2**, not S1.
- **App seller mode: about 90 to 100 KB gz less than bundling `web/` whole** (the public group is an upper bound; some of it is shared), so the seller shell would be about 125 to 135 KB eager instead of 224 KB. Delivered by **S3**. App assets are local, so the gain is parse and start-up time on low-end Android, not download size.
- **Shopper app: about 25 KB gz** by retiring the duplicate in-app merchant and admin code (S3, after parity).
- **S1 relieves nothing; it adds the seller bundle to the app** (about 224 KB gz of local files, bounded by the existing budget check).
These are measured estimates; each phase will report the real number.

## 6. Risks
1. **Version skew.** An installed app keeps old seller code while the backend changes. Needs a minimum-supported-version check on RPC contracts (a BACKEND REQUEST to Codex) and a visible "update the app" state, not a silent failure.
2. **Routing.** Capacitor serves the shopper `index.html` for unknown extensionless paths, so a reload on `/seller/portal` can load the wrong page. Keep the `/seller/index.html` entry and test deep links and reload.
3. **Session hand-over.** Both modes read `en_sess`. Sign-out, token refresh and mode switch must be tested together (#138 touched sign-out).
4. **Environment leakage.** The `main` build must carry production Supabase and non-`main` builds staging only. The assemble script already strips production from non-`main` bundles; keep that check as a required gate.
5. **Native features inside the seller shell.** Camera and photo upload (S23 is still unconfirmed) must be tested on a real device; owner task.
6. **Store review.** A wrapper app with seller tools and plan fees through Paystack must match Google Play payment and permission policy. Owner and release docs should check before submission.
7. **Schedule.** 36 open PRs (18 drafts), gates G1 to G9 pending, no staging E2E passed. Restructuring web before 29 Dec adds regression risk without proof that the seller side works.

## 7. Timeline impact
- **29 Dec go/no-go:** S1 only, and it is small. **I recommend no web restructuring (S2, S3) before the go/no-go.** The owner's target (one app, two modes) is reached by S1; the web split is performance work, not a launch need.
- **Staging launch before 1 Jan:** unaffected if S1 is the only change. S1 does put the seller bundle in the app build, so the seller E2E can finally run in the app once B1/B1.5 are applied (owner-authorised).
- **If the owner wants S2 before launch,** it costs about 3 to 4 working days and pushes M3E P1 behind S2 review. I do not recommend it.

## 8. Coordination with Claude 10
I found no written Claude 10 plan for this split in the repo or on #45, so these are dependencies, not confirmed conflicts. Claude 10 to confirm:
- Merge order of the 36 open PRs: S1 touches `.github/workflows/build.yml` and is not stacked on any open PR.
- `SELLER_APP_EXPERIENCE_SPEC.md` item 4 (app packaging) is assigned to "ChatGPT"; S1 takes it over under Claude A.
- X2-05 waits for B1; S1 does not need it to build, but the E2E does.
- Any backend need (minimum app version, V1 to V4, DQ1 to DQ5, PR-1) stays with Codex 1 and 2 and Claude 10.
- Note for the owner: `docs/WORKFLOW/staging-qa-credentials.json` is committed in the repo. I did not open it, but its name says credentials; the owner or Claude 10 should confirm it holds no passwords or tokens.

## 9. Not tested
No app build was run here (no Android toolchain or network). All sizes are measured offline with gzip on `web-portal` @ `7684c38`. Real devices belong to the owner.
