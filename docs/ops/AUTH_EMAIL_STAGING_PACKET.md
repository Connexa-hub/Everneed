# Everneed auth email — staging packet (owner approved 2026-12-30)

Status: code/templates in repo. **Not verified working.** No SMTP signup, DNS change,
Supabase production change, staging DB write or migration apply is authorised by this packet.
Execution NO-GO stands. Claude A 6565616796 + Claude B 6568132136 (CHANGES REQUESTED at c9f286e) fixes:
B1 badge existence gate + onerror fallback, B2 tap-always confirm (https too),
B3 assetlinks host separation, B4 confirm buttons box-sizing. Fresh CI + fresh
approval required. Operator workflow patch still unapplied (Workflows write).

## Design (approved preview, built exactly)
Everneed by Connexa header/logo, dark green/gold on cream, large selectable OTP,
Confirm in app primary button, promo cards as a static fluid table (Gmail/Outlook clip
horizontal scroll, so no overflow-x carousel), Continue on web vs Get app on the web
confirm page, Google Play / App Store logo badge cards **always shown** there.
Badges are the **official Apple/Google artwork only, never redrawn or hotlinked**:
`tools/fetch-store-badges.mjs` downloads them from developer.apple.com /
play.google.com at package time into `web/assets/badges/` (App Store first, both
44px) and the Cloudflare Pages package step must run it, failing closed — that
workflow edit is in `docs/ops/auth-email-workflow.patch` awaiting an operator
with Workflows write (coordinator GitHub App push returns 403); until applied,
run the fetch script manually before any staging deploy. They are not
committed (badge licence redistribution limits + text-only connector push), so a
deploy that skips the package step would show broken badge images — never deploy
`web/` raw. `node tools/fetch-store-badges.mjs --check` fails when either badge
file is missing/malformed; `tools/check.mjs` runs it when
`EVERNEED_BADGES_REQUIRED=1` (package/CI gate), and the confirm page has an
`onerror` text fallback so a missing file never shows a broken-image icon.
Note: the GitHub Actions Pages package only uploads an artifact; if Cloudflare
Pages builds from its own integration, the fetch must run in that real build
command or an operator must commit the official files — confirm before staging. Pre-listing the badges link to the Connexa Store download/waitlist
with `?ref=auth_confirm` context — no fake store listing URLs; swap
`playStoreUrl`/`appStoreUrl` in shared/config.js to the real listings when published. In the app, a confirmed account shows a single Continue.

Templates: `supabase/templates/auth/` — confirm-signup, magic-link, reset-password,
change-email, reauthentication, invite. Subjects: Confirm your Everneed account /
Your Everneed sign-in code / Reset your Everneed password / Confirm your new Everneed
email / Confirm it is you on Everneed / You are invited to Everneed. Never put the OTP
in a subject line. Copy-code: mail clients block scripts, so the code is large and
selectable/long-press copy, Confirm-in-app needs no copying, app OTP screen has Paste.
Template variables per Supabase docs (verified 2026-12-30,
https://supabase.com/docs/guides/auth/auth-email-templates): reauthentication carries
`{{ .Token }}` only (code-only template, no button); invite is link-only (no code box);
change-email uses `{{ .Token }}` + `{{ .NewEmail }}`; other templates use `{{ .Token }}`
plus a `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=...` link
(types signup/magiclink/recovery/email_change/invite). Recovery codes are sent via `/auth/v1/recover`, so the reset-password template
(code + `type=recovery` link) is used and the link path prompts for a new
password; the magic-link template is sign-in only and says so. Turn OFF email tracking in
the provider — rewritten links do not work.

## Free transactional SMTP choice (verified 2026-12-30)
**Resend free**: 3,000 emails/month, 100/day cap, 3 domains, SMTP on every plan.
SMTP: host `smtp.resend.com`, port 465 (SSL) or 587, username `resend`,
password = Resend API key (secure entry only, never chat/files/board).
Sender name `Everneed by Connexa`, sender `account@connexahub.dpdns.org`
(or `account@mail.connexahub.dpdns.org` if a dedicated sending subdomain is preferred),
Reply-To `support@connexahub.dpdns.org`. Cloudflare Email Routing stays receive-only.
Before relying on it, confirm Resend accepts the free `dpdns.org` domain and test
inbox vs spam on staging.

## DNS records needed (Cloudflare, connexahub.dpdns.org — exact values from Resend)
Add only after Resend account/domain is created by the owner; values are shown by Resend:
1. DKIM: TXT at `resend._domainkey` (or `resend._domainkey.mail`) — value from Resend.
2. SPF: TXT at `send` (or `send.mail`) — `v=spf1 include:amazonses.com ~all` as shown by Resend; MX at `send` for bounce feedback as shown by Resend.
3. DMARC: TXT at `_dmarc` — start `v=DMARC1; p=none; rua=mailto:support@connexahub.dpdns.org`, tighten to quarantine/reject after reports are clean.
Do not remove existing Cloudflare Email Routing MX records for inbound mail.

## Supabase staging config (exact, reversible, staging project only)
Save the previous templates/subjects/settings first — rollback is pasting them back.
Authentication → Emails → SMTP: enable custom SMTP with the Resend values above.
Authentication → Emails → Templates: paste the six repo templates + subjects.
Authentication → URL Configuration: Site URL = `https://staging.connexahub.dpdns.org`
(staging) so template links land on the staging confirm page; production Site URL =
`https://connexahub.dpdns.org` only after staging E2E + owner exact approval.
Redirect allowlist = exact staging `/auth/confirm`, staging `/sign-in`,
app callbacks `com.everneed.store://auth/callback` and `com.everneed.store://auth/confirm`.
No production URLs in staging.
Authentication → Rate Limits: emails/hour ≤ provider-safe (start 30, raise within
100/day free cap); per-user resend cooldown 60s. Confirm email ON.
**Email OTP: length 6, expiry 600 seconds (10 minutes, as templates state), verify
attempts limited by Supabase Auth rate limits — do not leave the 3600s default.**
**Password minimum: 8 characters** in Supabase Auth settings, matching app and web
new-password checks (existing shorter passwords still sign in).
**CAPTCHA: do NOT enable Turnstile in Supabase Auth yet.** Web auth now sends a
Turnstile token when configured on staging. App auth wrappers accept a captcha
token parameter, but no app caller sends one and the Android app has no Turnstile
widget yet — enabling CAPTCHA
server-side before the app widget is built and verified would fail app signup/OTP/
recovery. Enable only after app+web tokens are proven on staging.
Production project: only after staging E2E + owner exact approval.

## Flows in code
Date of birth is DD/MM/YYYY (8 digits) in the app signup/profile forms
(`fixDob` in `js/auth.js`, the only DOB formatter; web has no DOB field).
An OTP-length edit had capped it at 6 digits (DD/MM/YY), which `dob()`
rejects; restored to 8 with an executing test (`12051990` → `12/05/1990`).
Email+password sign-in/up; signup OTP + link + resend (60s client cooldown with
countdown in app and web); passwordless email OTP (create_user:true) without duplicate
for same verified email; recovery OTP (create_user:false, anti-enumeration copy +
minimum client delay) + link → set password; web sign-in offers email-code and
forgot-password code flows; set-password is offered with neutral copy to every email
and only completes after OTP proof on the same user id — no anon email lookup RPC
(that was removed as an enumeration hole; do not re-add). Change email +
reauthentication client calls are in the app (`js/supa.js`); the web bundle does not
carry dead copies. Rate-limit/lockout/spam/disposable/velocity detection are Supabase
Auth + provider settings and a future server hook — not client claims.
New-device fresh-code login is **not built and not promised in the UI**; it needs
server enforcement before any copy mentions it. Security-notification templates
(password changed, new sign-in, etc.) are not in this PR.

## Cross app/web + deferred install
One universal HTTPS confirm link: `{{ .SiteURL }}/auth/confirm?token_hash=...&type=...`
served by `web/auth/confirm/index.html`. The page never verifies on GET — the user
taps Confirm, so mail-scanner prefetch cannot burn the single-use token. It also
offers "Open in the Everneed app" (`com.everneed.store://auth/confirm?...`), and the
app handles both that scheme and the https link (`confirmComplete` in js/app.js,
`verifyTokenHash` in js/supa.js). Login-CSRF guard (Claude B B2): a verified https App Link proves which app
handles the domain, not who tapped, so https and custom-scheme links alike
require a tap on the in-app confirmation sheet before verify — unless this
device already has the same flow pending for a known email, in which case the
verified profile email must match the pending email or the session is signed
out. Duplicate token_hash deliveries are deduped. The confirm page strips
`token_hash` from the address bar/history (`history.replaceState`) and sends
`Referrer-Policy: no-referrer` via meta. AndroidManifest has an `autoVerify` https intent
filter for `connexahub.dpdns.org` and `staging.connexahub.dpdns.org` path
`/auth/confirm`; verification only passes once that host serves
`/.well-known/assetlinks.json` listing the installed build's **SHA-256** fingerprint.
- Staging: deploy `docs/ops/assetlinks.staging.json` (staging keystore SHA-256
  `49:45:48:36:BA:69:96:2A:02:F6:EF:EF:A3:5C:88:67:7B:49:AC:F4:10:F5:7C:9B:58:74:88:BD:C4:30:B4:99`)
  is published by the Pages package step in the operator workflow patch
  (`node tools/assetlinks-preflight.mjs --env staging --out web --host staging.connexahub.dpdns.org`; run manually
  until that patch lands) so
  `https://staging.connexahub.dpdns.org/.well-known/assetlinks.json` serves it.
  The operator workflow patch makes the APK job print `apksigner --print-certs`
  SHA-1 **and SHA-256**, compare
  both with the keystore, and fails if the staging assetlinks file does not list
  the artifact SHA-256 — that CI run is the cross-check; it has not run on this
  head yet, so the fingerprint is still unverified against a real artifact.
  **Never publish the debug/staging fingerprint on the production domain.**
- **Host separation (Claude B B3):** staging fingerprint only ever on
  `staging.connexahub.dpdns.org`; production fingerprint only on
  `connexahub.dpdns.org`. The preflight refuses `--out` without the matching
  `--host`. Confirm which host(s) the Pages project serves before applying the
  operator patch: if one package serves both hosts, the staging assetlinks step
  must not run in that package. Also confirm `ref: web-portal` in the Pages
  workflow is the intended source. Staging SHA-256 cross-check against a real
  APK artifact happens only when the operator patch's build.yml step runs;
  until then it is unverified against an artifact.
- Production: `web/.well-known/assetlinks.json` intentionally has an empty
  fingerprint list — an explicit blocker, not a placeholder to ship. Fill it with
  the release / Play App Signing SHA-256 before any production deploy.
  `tools/assetlinks-preflight.mjs --env production` fails while the list is
  empty/malformed or contains the staging fingerprint, and `tools/check.mjs`
  runs it on live/production/`main` builds. Until then https links open the web
  confirm page, which is the honest fallback.
After web confirmation: Continue on web by role (admin/seller portal, shopper
account) vs Get app badge cards. Deferred context (`everneed_deferred_auth` +
`?ref=auth_confirm`) is preserved on web; Play Install Referrer / iOS Universal
Links carrying it through a store install are **not built** — there is no store
listing yet. Never put a raw password or OTP in a store referrer.

## Verify before calling working
Staging E2E with QA mailbox: signup OTP+link, resend cooldown, passwordless,
recovery (code + link), set-password after proof, change email, reauth, cross
app/web confirm (https + custom scheme), expired/used link, scanner-prefetch
safety, rate-limit behaviour, inbox vs spam, emulator screenshots. CAPTCHA only
after the app widget exists. Hot 70 verdict only with the production-ready APK.
