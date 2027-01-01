# Everneed auth-email template sync — never paste in the dashboard

Repo templates are the source of truth. A design change is: edit
`supabase/templates/auth/*.html` (and the subject map in
`tools/sync-auth-email-templates.mjs` if a subject changes), merge through the
normal review gates, then run the sync. **Never paste template HTML into the
Supabase dashboard** — the next sync would overwrite it anyway, and paste is
exactly the manual step this automation removes.

The sync PATCHes `https://api.supabase.com/v1/projects/{ref}/config/auth`
(Supabase Management API; field names verified against the official reference
2027-01-01) with the six `mailer_subjects_*` / `mailer_templates_*_content`
fields plus the packet settings from `docs/ops/AUTH_EMAIL_STAGING_PACKET.md`:
Confirm email ON (`mailer_autoconfirm: false`), OTP length 6, OTP expiry
600s, password minimum 8, 30 emails/hour, 60s per-user resend interval,
Site URL and redirect allowlist (staging defaults: pages.dev +
staging.connexahub.dpdns.org `/auth/confirm` + `/sign-in`, app schemes
`com.everneed.store://auth/callback` and `com.everneed.store://auth/confirm`).
Override with `AUTH_EMAIL_SITE_URL` / `AUTH_EMAIL_REDIRECT_URLS` (comma list)
when the staging custom domain becomes the Site URL. **First run:** once the
Vercel staging domain is live, the first sync must set
`AUTH_EMAIL_SITE_URL=https://staging.connexahub.dpdns.org` (with the matching
redirect list below) — until then emailed "Confirm in app" links land on
pages.dev, which Android App Links do not cover, so they will not hand off
to the app. CAPTCHA is deliberately
not touched — do not enable Turnstile in Supabase Auth until the app widget
is built and proven (packet rule).

## Before the first run — redirect allowlist is replaced, not merged

`uri_allow_list` is **replaced, not merged**: the sync PATCH overwrites the
project's whole redirect allowlist with `AUTH_EMAIL_REDIRECT_URLS` (or the
staging defaults). Before the first run, check the current redirect
allowlist (Supabase dashboard → Authentication → URL Configuration) and diff
it against what the sync will send. Any existing entry the project still
needs — for example the existing `https://web-portal.everneed.pages.dev/**`
wildcard, a Vercel preview host, or a web Google redirect — must be added to
`AUTH_EMAIL_REDIRECT_URLS` explicitly or it will be dropped by the first
sync. Do the same diff before any later run that changes the redirect list.

## One-time owner setup (token custody)

1. Owner creates a Supabase access token at
   https://supabase.com/dashboard/account/tokens (fine-grained token needs
   `auth_config_write` + `project_admin_write` for this endpoint). The token
   is created and stored by the owner only — never in chat, files, board
   comments or commit messages.
2. Owner stores it as the GitHub Actions secret `SUPABASE_ACCESS_TOKEN`
   (repo Settings → Secrets and variables → Actions), ideally scoped to a
   protected `staging` Environment with required reviewers.
3. Rotate/revoke the token from the same Supabase page if it ever leaks;
   update the Actions secret, nothing in the repo changes.

## Run it

Dry run first (prints subjects, files, SHA-256 hashes and settings; sends
nothing, needs no token):

```bash
node tools/sync-auth-email-templates.mjs --dry-run
```

Staging sync (default project ref `vjiadqygpyebpisxslbx`, fail-closed guard
refuses any other ref):

```bash
SUPABASE_ACCESS_TOKEN=... node tools/sync-auth-email-templates.mjs
```

Manual GitHub Actions dispatch (operator adds this workflow file — the
coordinator GitHub App cannot push workflow files, same limit as
`docs/ops/auth-email-workflow.patch`):

```yaml
name: Sync auth email templates (staging)
on:
  workflow_dispatch:
    inputs:
      dry_run:
        description: Dry run only
        type: boolean
        default: true
permissions:
  contents: read
jobs:
  sync:
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4
        with:
          ref: web-portal
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Sync templates to Supabase staging
        env:
          AUTH_EMAIL_SITE_URL: https://staging.connexahub.dpdns.org
          AUTH_EMAIL_REDIRECT_URLS: https://staging.connexahub.dpdns.org/auth/confirm,https://staging.connexahub.dpdns.org/sign-in,https://web-portal.everneed.pages.dev/auth/confirm,https://web-portal.everneed.pages.dev/sign-in,com.everneed.store://auth/callback,com.everneed.store://auth/confirm
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
        run: node tools/sync-auth-email-templates.mjs ${{ inputs.dry_run && '--dry-run' || '' }}
```

## Production gate

Production ref is refused unless **both** `--allow-production` and
`--owner-approved-production` are passed, and that run happens only after
staging E2E passes and the owner gives exact approval for production. A
production run must also set **both** `AUTH_EMAIL_SITE_URL` and
`AUTH_EMAIL_REDIRECT_URLS` explicitly: the tool refuses to inherit the
staging defaults in production, and refuses explicit values that point at a
staging host (`web-portal.everneed.pages.dev` or
`staging.connexahub.dpdns.org`). Check the production project's current
redirect allowlist before that run too — it is replaced, not merged.
Execution NO-GO stands until then; this tool changes no dashboard state by
being merged — only an explicit sync run with the owner's token does.

## Verify after a sync

Send real staging emails (signup confirmation, recovery, magic link) to a QA
mailbox and check subject, code, Confirm-in-app link, inbox vs spam. A green
PATCH response alone is not a verified working stage.
