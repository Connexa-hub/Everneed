# Everneed auth email — staging packet (owner approved 2026-12-30)

Status: code/templates in repo. **Not verified working.** No SMTP signup, DNS change,
Supabase production change, staging DB write or migration apply is authorised by this packet.
Execution NO-GO stands.

## Design (approved preview, built exactly)
Everneed by Connexa header/logo, dark green/gold on cream, large selectable OTP,
Confirm in app primary button, promo carousel (horizontal-scroll cards; static fallback
where a mail client blocks scrolling), Continue on web vs Get app, official Google Play /
App Store logo badge artwork only (never redrawn/recoloured; shown only when a real
listing URL is configured — pre-listing shows Connexa Store, no fake store listing).

Templates: `supabase/templates/auth/` — confirm-signup, magic-link, reset-password,
change-email, reauthentication, invite. Subjects: Confirm your Everneed account /
Your Everneed sign-in code / Reset your Everneed password / Confirm your new Everneed
email / Confirm it is you on Everneed / You are invited to Everneed. Never put the OTP
in a subject line. Copy-code: mail clients block scripts, so the code is large and
selectable/long-press copy, Confirm-in-app needs no copying, app OTP screen has Paste.

## Free transactional SMTP choice (verified 2026-12-30)
**Resend free**: 3,000 emails/month, 100/day cap, 3 domains, SMTP on every plan.
SMTP: host `smtp.resend.com`, port 465 (SSL) or 587, username `resend`,
password = Resend API key (secure entry only, never chat/files/board).
Sender name `Everneed by Connexa`, sender `account@connexahub.dpdns.org`
(or `account@mail.connexahub.dpdns.org` if a dedicated sending subdomain is preferred),
Reply-To `support@connexahub.dpdns.org`. Cloudflare Email Routing stays receive-only.

## DNS records needed (Cloudflare, connexahub.dpdns.org — exact values from Resend)
Add only after Resend account/domain is created by the owner; values are shown by Resend:
1. DKIM: TXT at `resend._domainkey` (or `resend._domainkey.mail`) — value from Resend.
2. SPF: TXT at `send` (or `send.mail`) — `v=spf1 include:amazonses.com ~all` as shown by Resend; MX at `send` for bounce feedback as shown by Resend.
3. DMARC: TXT at `_dmarc` — start `v=DMARC1; p=none; rua=mailto:support@connexahub.dpdns.org`, tighten to quarantine/reject after reports are clean.
Do not remove existing Cloudflare Email Routing MX records for inbound mail.

## Supabase staging config (exact, reversible, staging project only)
Authentication → Emails → SMTP: enable custom SMTP with the Resend values above.
Authentication → Emails → Templates: paste the six repo templates + subjects.
Authentication → URL Configuration: Site URL = staging web origin; redirect allowlist =
exact staging web `/sign-in?confirmed=1`, `https://connexahub.dpdns.org/auth/confirm`,
app callback `com.everneed.store://auth/callback`. No production URLs in staging.
Authentication → Rate Limits: emails/hour ≤ provider-safe (start 30, raise within
100/day free cap); per-user resend cooldown 60s. Confirm email ON.
Production project: only after staging E2E + owner exact approval.

## Flows in code
Email+password sign-in/up; signup OTP + link + resend; passwordless email OTP
(create_user:true) without duplicate for same verified email; recovery OTP
(create_user:false, anti-enumeration copy) + link → set password; OAuth-email users get
the same password screen options for every email (Continue with Google / Email me a
code / Set a password instead after OTP proof on the same user id) — no anon email
lookup RPC (that was removed as an enumeration hole; do not re-add).
Change email + reauthentication client calls added app+web. CAPTCHA token hook
(`gotrue_meta_security.captcha_token`) on OTP calls; enable Turnstile in Supabase
staging before public signup. Rate-limit/lockout/spam/disposable/velocity detection
are Supabase Auth + provider settings and a future server hook — not client claims.

## Cross app/web + deferred install
One universal HTTPS confirm link; Android App Links via
`web/.well-known/assetlinks.json` (package `com.everneed.store`; SHA-256 cert
fingerprint list intentionally empty placeholder — fill from the staging keystore
SHA-256, then production fingerprint before release; staging SHA-1 is
`0C:99:93:91:95:F3:62:5F:B3:60:38:50:12:7F:12:87:98:6A:FA:D7`). App installed →
opens verified. Not installed/web start → confirm on web → Continue on web (seller/
admin) or Get app with official store badges (shopper) → deferred deep link
(Play Install Referrer / iOS Universal Links) carries verified context through
install to login/continue creation. Single-use, short-lived, type-bound token;
never raw password/OTP in a store referrer. First app login after web creation and
new-device/unusual logins require a fresh code (server-enforced hook still to build;
`CFG.authEmail.newDeviceCode` flag reserved, default off — do not claim enforced).

## Verify before calling working
Staging E2E with QA mailbox: signup OTP+link, resend, passwordless, recovery,
OAuth set-password, change email, reauth, cross app/web, expired/used link,
rate-limit and CAPTCHA behaviour, inbox vs spam, emulator screenshots.
Hot 70 verdict only with the production-ready APK.
