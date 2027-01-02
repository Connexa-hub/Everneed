# Seller app experience (from the owner's screen recording, 23 Nov 2026)

Owner: Claude (design and front end), tracker WEB-S22. Backend asks go to `SELLER_APP_EXPERIENCE_BACKEND_HANDOFF.md`. Staging only.

## What the recording shows
A phone seller app (another brand's, used only as a reference for structure and feel; no names, icons or artwork are copied):
- **Frame:** avatar, store logo and name, bell on top. A floating bottom bar: round Search, a pill with Home / Orders / Products / Menu, a round assistant button. A floating "plan" pill with days left while on a trial.
- **Menu:** full-screen, black, large bold labels with expandable groups; gear, quick-action pill and close at the bottom.
- **Search:** full screen, tabs All / Orders / Products / Customers, recent searches, skeleton rows while loading, "no results" state.
- **Lists:** screen title with a dropdown to sibling screens, + and more buttons, status tabs, search + sort + filter row, rows with thumbnail, bold title, stock and variant count, status dot.
- **Detail:** product page as stacked cards (status, media strip, title, price, publishing, options, variants, inventory, organisation rows); an actions sheet (duplicate, preview, archive, red delete).
- **Settings:** "App settings" (push notifications, biometric unlock) and "Store settings" (General, Plan, Billing, Users, Roles, Security, Payments, Checkout, Customer accounts, Shipping and delivery...).
- **Home:** "Get ready to sell" checklist with progress, plan upsell card, true empty states with a black pill button.

## Decision (owner, 23 Nov): web first, app packaging later
The app (repo root) and the web seller workspace (`web/`) are separate codebases. The new shell is built in the web seller code, reachable on a phone with `?shell=app` (remembered; `?shell=web` turns it off) and switched on automatically inside the native app later. Nothing changes for desktop or for sellers who do not opt in.

## Built (slice 1, `web/assets/js/ds-app.js`, `ds.css`)
Floating bar (Search, Home, Orders, Products, Menu, Messages with unread badge), store header, trial pill (days left from `store_subscriptions`, hidden otherwise), full-screen menu (Home, Orders, Products with All products and Add product, Messages, Plan, Settings; gear, Add product, close), search (products and orders from live data, recent searches kept on the device only, skeleton while loading, true empty and no-results states). The product editor hides the bar so its action bar owns the bottom. Existing screens (Home, Products, Orders, Messages, Plan, editor) are reused unchanged.

## Deliberately not shown (no backend yet, nothing faked)
Customers list, Growth, Discounts, Content, Markets, Credit, Analytics reports, Collections, Inventory locations, Purchase orders, Transfers, Stock counts, Gift cards, Scan inventory, Users and Roles. They appear in the menu only when a real contract exists. The backend asks are R13 to R22 in `SELLER_APP_EXPERIENCE_BACKEND_HANDOFF.md` (team and roles, customers, payouts, push preferences, collections, discounts, analytics, inventory depth, admin search, platform staff and audit); gift cards, markets, credit, purchase orders, transfers and stock counts are deliberately not requested.

## Slice 2 (done)
Screen titles are a tap target that opens a "Go to" sheet (Home, Orders, Products, Messages, Plan, Store settings, Account). Home has a "Get ready to sell" checklist (also on the normal layout) built only from what the store record really holds: first product, logo, cover, about or tagline, opening hours, returns, pickup address; it disappears when complete. The menu now has Store settings (the existing `/portal/settings` sections) and Account.

## Admin and the official store (done, same shell)
On phone width with `?shell=app`, signed-in admins get the same frame. Header: avatar, a workspace button (Platform or Everneed Store) and the bell. Bar: workspace circle, pill with three tabs and Menu, messages circle.
- **Platform:** tabs Overview, Sellers, Review; menu adds the Everneed Store group (Overview, Products, Orders, Messages, Staff) and Inbox.
- **Everneed Store only:** tabs Overview, Products, Orders; menu Messages, Staff, Account. No platform link anywhere, and platform routes still redirect to the store (the rule from `ds-admin.js`). This is front-end separation only; real store-scoped staff access needs backend request R2.
- Menu footer has a Switch workspace button instead of Add product.

## Slice 3 (done): product rows
In the phone shell each product is one row (thumbnail, name, price, variants and stock, status chip) with a ⋮ button that opens an actions sheet (Submit for review, Edit, Duplicate, Archive or Restore). The sheet runs the card's own buttons, so there is one set of actions and no duplicated logic.

## Slice 4 (done): loading skeletons and app hooks
- Skeleton: tapping a tab or bar item keeps the old page for 180 ms (so fast or cached visits never flash), then shows a skeleton until the new page is drawn. Reduced motion keeps the old page dimmed instead. The tap feedback now also covers the floating bar.
- **Hooks for the packaged app (agreed with ChatGPT's PR #41 plan):** `window.EV_NATIVE_SELLER===true` switches the phone shell on by default; the menu then starts with **Shop**, which calls `EVSeller.exit()` (default `location.assign("/index.html#/")`, or your own `window.EV_EXIT_SELLER(to)`); a lost session calls `EVSeller.exit("login")` instead of routing to a seller sign-in page that does not exist in the bundle; `EVSeller.back()` closes the menu or search overlay and returns `true` if it consumed Android Back, otherwise `false` so the app can go back in seller history, and from seller Home exit to shopping.

## Next slices
1. Product detail as stacked cards (the editor already has section cards and a section nav).
2. Settings screen split into App settings (push notifications, biometric unlock: needs native plugins) and Store settings (General, Plan, Billing).
3. Shop / My store mode switch for a seller using the app.
4. App packaging (ChatGPT): bundle the web seller workspace into the app build, hand the signed-in session across, set the native flag so `ds-app.js` switches on.

## Needs the owner
Real-device check of the floating bar, safe areas and the Android back button; those cannot be tested here.

## Session hand-over contract (shopper app to bundled seller workspace)
Agreed direction (owner, 23 Nov 2026): the shopper signs in once in the app, shops, taps Seller / My store, and the bundled seller workspace opens already signed in. It works whichever sign-in method was used (email code, password, or ChatGPT's native Google flow, PKCE through Capacitor Browser and the `com.everneed.store://auth/callback` return), because they all end as the same stored session.

1. **One stored session.** The app's session (`en_sess`: `access_token`, `refresh_token`, `expires_at`, `uid`) is the single source of truth. The seller workspace is bundled into the app build and served from the same origin, so it can read it directly. No token travels in a URL.
2. **Web side (done, WEB-S22):** `shared/supa.js` now honours `window.EV_SESSION_KEY`. The app build sets `window.EV_SESSION_KEY="en_sess"` before loading it. It also takes the newest stored session before using or refreshing, since refresh tokens are single use and two clients refreshing separate copies would log each other out. Tested in `supa-session.js`.
3. **App side (ChatGPT, not done):**
   - Bundle `web/` into `www/seller/` in the app build (staging config for non-main builds), set the native flag so `ds-app.js` is on by default, and open it from the "Seller" entry.
   - The app's own `js/supa.js` must do the same before refreshing: re-read `en_sess` and use the newest, and re-read it when returning from the seller workspace to shopping.
   - Sign out must clear `en_sess` once, which signs out both.
   - Show "Seller" only for an account that owns a store; otherwise route to the open-a-store flow.
   - Android back button: inside the seller workspace go back within it, and from its Home return to the shopping experience.
4. **Not changed:** the app's Google sign-in itself, redirect URLs, or any production setting.

## Shop / My store switch lives in the app (slice 5)

Shopping exists only in the app, so the switch is in the app frontend (`js/mode.js`, `css/mode.css`), not in the web seller bundle.

- Shown on the Me page, and on the in-app admin dashboard for admins, only in the native app (Capacitor) or with `?mode=1` for testing, and only when signed in.
- Right-hand button label: **My store** (owns a store), **Admin** (profile role admin), **Sell** (signed in, no store yet). Owner or admin: sets `localStorage en_mode=seller` and goes to `/seller/index.html`. No store: goes to the existing open-a-store flow `#/m`.
- No token is passed. The seller bundle reads the same `en_sess` session (`EV_SESSION_KEY`), so nobody signs in twice.
- Boot: once per app launch (`sessionStorage en_mode_boot`), if `en_mode=seller` and signed in, the app replaces to `/seller/index.html`. A broken bundle cannot trap the person: the launch guard only fires once and the seller shell's Shop button (`EVSeller.exit`) sets `en_mode=shop`.
- For ChatGPT (packaging): keep the entry as `/seller/index.html` (Capacitor serves the shopper `index.html` for unknown extensionless paths, so a reload on `/seller/portal` can load the wrong page); the seller router adapter must map `/index.html` after stripping `/seller` to the seller home; Android Back should call `window.EVSeller.back()` first and only then the app's own back.
- Not tested: real device (owner), the packaged `/seller/` bundle itself (tested here with a stub page).

## Animated onboarding, permissions and notifications (slice 6)

App frontend, `js/motion.js` + `css/motion.css` (inline SVG and CSS animation only, no images or libraries; all stop under reduced motion).

- Scenes: delivery route, globe with currencies, card checkout (intro); location pin drop, ringing bell, camera scan (permissions); empty box (every empty screen via `empty()`); friendly profile (signed-out Me and `hello`).
- Permission freeze fixed: tapping Allow immediately turns the button into "Waiting for your answer…" (disabled, spinner) so repeat taps cannot happen. When the system answers, the scene itself shows the result (check badge or neutral dash), the button reads "Allowed" or "Not turned on", then the screen advances. "Not now" still works while waiting. A late answer after Not now is ignored (`permTok`).
- No permission banners: the "Showing X prices" toast is now the inline line on the location step. Denied shows "You can turn this on later in Settings." inline.
- Granted-but-no-position (location timeout) now counts as allowed instead of failed.
- Notifications are a compact pill that springs in from the top, no progress bar; swipe up or tap to dismiss.
- Signed-out Me is minimal: scene, one line, one Sign in button, Appearance.
- Not tested: real device, system permission dialogs, motion performance on low-end phones (Infinix Hot 70 check is the owner's).

## Hot 70 device test script (owner, staging build)

Nothing in this section has been run on a phone. Everything below is what the code is built to do; this script is how we find out. Please run it on the Infinix Hot 70 with a **staging** APK (any branch except `main`; `main` points at live and must not be used). Use the fake staging test accounts only.

**How to report.** For each test write the number (for example `T3`) and `PASS` or `FAIL`. On a FAIL, add: the screen you were on, what you tapped last, the exact words on screen (a screenshot is best), and whether it happens every time or once. Send it all to Claude 10 on the board or in the PR comments. If a step is unclear, stop there and say which step; do not guess.

**Before you start.** Install the staging APK. Sign out if you are signed in. Turn on the phone's gesture or button Back as you normally use it (note which: 3-button or gesture; the test is the same). Have one staging account that is a store owner, and its email inbox open on the phone or another device.

### T1. Seller screen opens and survives a reload (#74)
Why: inside the app the seller pages use a `#` in the address. This is an assumption about how the app serves pages, and this test is its proof.
1. Sign in with the store-owner account in the shopper app.
2. Tap **Me**, then the **Shop / My store** switch, then **My store**.
3. Expect: the seller screen opens (store name or "Portal"), with the bottom bar. No shopper screen, no blank page.
4. Tap **Products** in the bottom bar. Expect: the products list.
5. Open any product (a nested page). Expect: its detail or edit screen.
6. Reload this page: swipe down to refresh, or fully close the app from recents, reopen it, then tap **My store** again and go back to the same product.
   If you can pull to refresh, do that on the product screen first. Expect: the same product screen comes back, not the shopper home, not a blank page.
Report: PASS only if step 6 shows the seller product screen. On FAIL say what appeared instead (shopper home, blank, an error).

### T2. Android Back from the first seller screen (#74)
1. From the shopper **Me** tab, tap **My store**. You are on the first seller screen (home).
2. Press the phone's Back once.
3. Expect: you return to the shopper app (Me or home), still signed in. The app does not close, and you do not get a blank page.
4. Open **My store** again, go to **Products**, press Back once. Expect: you go to the seller home, not out of the seller side.
5. Press Back once more. Expect: you return to the shopper app.
Report: at which Back press the behaviour was wrong, and what you saw.

### T3. Back with something open on top (#74)
1. In **My store**, open **Products**, then tap **Add product** (or any button that opens a sheet, picker or dialog on top of the page).
2. With the sheet open, press Back once.
3. Expect: only the sheet closes. You stay on the same page underneath.
4. Press Back again. Expect: now the page itself goes back.
5. Repeat with another overlay if you can find one (the filter sheet, a confirm dialog, the menu).
Report: any overlay where Back left the page instead of closing the overlay first.

### T4. Forgot password by emailed code (#83)
1. Sign out. Tap **Sign in**, type the staging test account email, continue to the password step.
2. Tap **Forgot your password?**
3. Expect: a screen saying "Check your email" and that if the address has an account a 6-digit code was sent. Open the inbox.
4. Expect: an email with a 6-digit code within about a minute. Check spam too.
   - The code needs the staging email template to include the code. If the email arrives with only a link and no code, that is a staging setting, not an app fault. Report it exactly like that.
5. Type the code. Expect: a "Choose a new password" screen and you are signed in.
6. Enter a new password (6 or more characters) twice, tap **Save password**. Expect: you land in the app signed in.
7. Sign out and sign in with the new password. Expect: it works.
8. Unknown email: sign out, tap **Forgot your password?** with an address that has no account (for example `nobody-test@example.com`). Expect: the same "Check your email" message as in step 3. It must not say the account does not exist. No email arrives.
9. Wrong code: repeat steps 1 to 3 and enter `000000`. Expect: an error message, and you stay on the code screen.
Report: which step failed, whether the email arrived (and how long it took), and the exact on-screen text. Never paste a real password; the fake account is fine.

### T5. Token about to expire (#105)
Why: the staging sign-in token lasts about an hour, and a refresh token can be used only once. Before the fix, two screens asking at the same moment could use it twice and sign you out. We cannot force this on a phone, so the test is to let the token age and then make the app ask for many things at once.
1. Sign in as the store-owner account and open **My store**. Leave the app. Note the time.
2. Wait at least 70 minutes with the phone awake or asleep (the phone may stay on Wi-Fi). Do not open the app in this time.
3. Open the app and, straight away, tap **My store**. This loads several things at once.
4. Expect: the screen loads normally, with products, orders or whatever the store has. You are not sent to sign in, and there is no "Your sign-in expired" message.
5. Switch to the shopper side and back to **My store** twice. Expect: still signed in.
6. Repeat steps 1 to 5 once more (a second run, different timing, is useful).
Report: whether you were sent to sign in, and the exact message if there was one. Say how long the phone was idle.

### T6. Offline while the token refreshes (#105)
1. Sign in and open **My store**. Leave the phone idle for 70 minutes as in T5 (so the token is out of date).
2. Before opening the app, turn on **Airplane mode** (Wi-Fi and data off).
3. Open the app, then tap **My store**.
4. Expect: you may see an offline or "can't load" message, but you are **not** signed out and are not sent to the sign-in screen.
5. Turn Airplane mode off. Wait about 10 seconds, then pull to refresh or reopen **My store**.
6. Expect: the data loads, still signed in, no sign-in needed.
Report: whether you were signed out at step 4 or 6 and what the screen said.

### T7. Native Google sign-in (APP-13)
1. Sign out. Tap **Sign in**, then **Continue with Google**.
2. Expect: the Android account chooser (a bottom sheet) listing the Google accounts on the phone. It must not open a browser tab and must not ask you to type an email.
3. Choose an account. Expect: you return to Everneed signed in. If this Google account has never been used on staging, expect the profile step (name and date of birth) before the app opens.
4. Sign out and repeat with the same account. Expect: signed in again with no profile step.
5. Tap **Continue with Google**, then dismiss the chooser (tap outside or Back). Expect: a short "Google sign-in cancelled." message and you stay on the sign-in screen. The button works again afterwards.
6. Optional: an account whose email already has an email-and-password account. Report exactly what happens (we have not decided whether the accounts link).
7. Airplane mode on, tap **Continue with Google**. Expect: a message that sign-in is unavailable offline.
Report: the message on any failure including a number in square brackets (for example `[16]`), and which Google account type it was (personal or work).

### Known limits to keep in mind while testing
- Signing out of the seller side also ends this phone's login on the server (this device only; other devices stay signed in). This ships with the sign-out PR (Claude 10 decision A); if your APK was built before it merged, the server login stays valid until it expires. Do not report that as a bug.
- Seller screens opened from the shopper app depend on the staging database being ready for store access (B1). If **My store** shows no store for an owner account, say so and do not count it against T1 to T3; use the admin or official account if you have one.
- Order of testing if time is short: T1, T2, T3, T7, T4, then T5 and T6 (they need the waiting time, so start the 70-minute wait first and do the others meanwhile).
