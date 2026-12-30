# Everneed auth email — staging packet (owner approved 2026-12-30)

Status: code/templates in repo. **Not verified working.** No SMTP signup, DNS change,
Supabase production change, staging DB write or migration apply is authorised by this packet.
Execution NO-GO stands. Claude A review 6565093590 + Claude B re-review 6565167866
(CHANGES REQUESTED at 72cab332) fixes are in this branch; fresh CI + fresh approval required.

## Design (approved preview, built exactly)
Everneed by Connexa header/logo, dark green/gold on cream, large selectable OTP,
Confirm in app primary button, promo cards as a static fluid table (Gmail/Outlook clip
horizontal scroll, so no overflow-x carousel), Continue on web vs Get app on the web
confirm page, Google Play / App Store logo badge cards **always shown** there. Pre-listing
the badges link to the Connexa Store download/waitlist with `?ref=auth_confirm` context —
no fake store listing URLs; swap `playStoreUrl`/`appStoreUrl` in shared/config.js to the
real listings when published. In the app, a confirmed account shows a single Continue.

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
(types signup/magiclink/recovery/email_change/invite). Recovery codes sent via
`/auth/v1/otp` use the magic-link template, which says so. Turn OFF email tracking in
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
`verifyTokenHash` in js/supa.js). AndroidManifest has an `autoVerify` https intent
filter for `connexahub.dpdns.org` and `staging.connexahub.dpdns.org` path
`/auth/confirm`; verification only passes once that host serves
`/.well-known/assetlinks.json` listing the installed build's **SHA-256** fingerprint.
- Staging: deploy `docs/ops/assetlinks.staging.json` (staging keystore SHA-256
  `49:45:48:36:BA:69:96:2A:02:F6:EF:EF:A3:5C:88:67:7B:49:AC:F4:10:F5:7C:9B:58:74:88:BD:C4:30:B4:99`,
  computed from the staging cert; not yet cross-checked against a CI artifact's
  `apksigner --print-certs` SHA-256, which the build does not print yet) at
  `https://staging.connexahub.dpdns.org/.well-known/assetlinks.json` only.
  **Never publish the debug/staging fingerprint on the production domain.**
- Production: `web/.well-known/assetlinks.json` intentionally has an empty
  fingerprint list — an explicit blocker, not a placeholder to ship. Fill it with
  the release / Play App Signing SHA-256 before any production deploy. No
  production preflight exists yet to fail a build while the list is empty —
  building one is required before production, it is not in this PR. Until then https links open
  the web confirm page, which is the honest fallback.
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
