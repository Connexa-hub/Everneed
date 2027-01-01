#!/usr/bin/env node
// Everneed auth-email template sync — repo is the source of truth, never dashboard paste.
//
// Reads supabase/templates/auth/*.html + the exact subjects/settings from
// docs/ops/AUTH_EMAIL_STAGING_PACKET.md and PATCHes the Supabase Management API
// auth config for ONE project. Field names verified against the official
// Supabase Management API reference (PATCH /v1/projects/{ref}/config/auth,
// https://supabase.com/docs/reference/api/v1-update-auth-service-config) and
// the email-templates guide (mailer_autoconfirm=false turns Confirm email ON;
// smtp_max_frequency is the per-user minimum interval in seconds;
// rate_limit_email_sent is emails/hour) on 2027-01-01.
//
// Token: SUPABASE_ACCESS_TOKEN env only. Never logged, never in argv/files.
// Usage:
//   node tools/sync-auth-email-templates.mjs --dry-run
//   SUPABASE_ACCESS_TOKEN=... node tools/sync-auth-email-templates.mjs
//   SUPABASE_ACCESS_TOKEN=... node tools/sync-auth-email-templates.mjs --project-ref <ref>
// STAGING ONLY. This tool has no production capability at all: any project
// ref other than the staging ref is refused. Caller-controlled flags are
// not proof of an owner exact written GO, so there are deliberately no
// production flags to pass. Production sync requires a separate
// owner-approved change (new reviewed PR) after staging E2E passes.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const STAGING_REF = 'vjiadqygpyebpisxslbx';

export const TEMPLATES = [
  { file: 'confirm-signup.html', subjectField: 'mailer_subjects_confirmation', contentField: 'mailer_templates_confirmation_content', subject: 'Confirm your Everneed account' },
  { file: 'magic-link.html', subjectField: 'mailer_subjects_magic_link', contentField: 'mailer_templates_magic_link_content', subject: 'Your Everneed sign-in code' },
  { file: 'reset-password.html', subjectField: 'mailer_subjects_recovery', contentField: 'mailer_templates_recovery_content', subject: 'Reset your Everneed password' },
  { file: 'change-email.html', subjectField: 'mailer_subjects_email_change', contentField: 'mailer_templates_email_change_content', subject: 'Confirm your new Everneed email' },
  { file: 'reauthentication.html', subjectField: 'mailer_subjects_reauthentication', contentField: 'mailer_templates_reauthentication_content', subject: 'Confirm it is you on Everneed' },
  { file: 'invite.html', subjectField: 'mailer_subjects_invite', contentField: 'mailer_templates_invite_content', subject: 'You are invited to Everneed' },
];

export const DEFAULT_SITE_URL = 'https://web-portal.everneed.pages.dev';
export const DEFAULT_REDIRECT_URLS = [
  'https://web-portal.everneed.pages.dev/auth/confirm',
  'https://web-portal.everneed.pages.dev/sign-in',
  'https://staging.connexahub.dpdns.org/auth/confirm',
  'https://staging.connexahub.dpdns.org/sign-in',
  'com.everneed.store://auth/callback',
  'com.everneed.store://auth/confirm',
];

export function parseArgs(argv) {
  const args = { dryRun: false, projectRef: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--project-ref') {
      if (!argv[i + 1]) throw new Error('--project-ref needs a value');
      args.projectRef = argv[++i];
    } else throw new Error('unknown argument: ' + a);
  }
  return args;
}

export function resolveProjectRef(args, env = {}) {
  return args.projectRef || env.SUPABASE_PROJECT_REF || STAGING_REF;
}

// Fail closed, staging only: any ref other than the staging ref is refused
// outright — production included, with no flag that can override it.
export function assertProjectAllowed(ref) {
  if (!/^[a-z0-9]{20}$/.test(ref || '')) throw new Error('invalid project ref: ' + ref);
  if (ref === STAGING_REF) return 'staging';
  throw new Error('refusing non-staging project ref ' + ref + ': this tool syncs staging ' + STAGING_REF + ' only; production requires a separate owner-approved change');
}

export function buildPayload({ readTemplate, env = {} }) {
  const payload = {};
  for (const t of TEMPLATES) {
    const html = readTemplate(t.file);
    if (!html || !html.includes('Everneed')) throw new Error('template ' + t.file + ' missing or not an Everneed template');
    payload[t.subjectField] = t.subject;
    payload[t.contentField] = html;
  }
  const siteUrl = env.AUTH_EMAIL_SITE_URL || DEFAULT_SITE_URL;
  const redirects = env.AUTH_EMAIL_REDIRECT_URLS
    ? env.AUTH_EMAIL_REDIRECT_URLS.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_REDIRECT_URLS;
  if (!/^https:\/\//.test(siteUrl)) throw new Error('AUTH_EMAIL_SITE_URL must be https: ' + siteUrl);
  if (!redirects.length) throw new Error('redirect allowlist must not be empty');
  Object.assign(payload, {
    site_url: siteUrl,
    uri_allow_list: redirects.join(','),
    // Confirm email ON == autoconfirm OFF (Supabase email-templates guide).
    mailer_autoconfirm: false,
    mailer_otp_length: 6,
    mailer_otp_exp: 600,
    password_min_length: 8,
    rate_limit_email_sent: 30,
    smtp_max_frequency: 60,
  });
  return payload;
}

export function dryRunSummary(ref, envName, payload) {
  const lines = ['DRY RUN — no request sent', 'project_ref: ' + ref + ' (' + envName + ')'];
  for (const t of TEMPLATES) {
    const hash = createHash('sha256').update(payload[t.contentField]).digest('hex').slice(0, 16);
    lines.push(t.file + ' -> ' + t.contentField + ' sha256:' + hash + ' subject="' + payload[t.subjectField] + '"');
  }
  for (const k of ['site_url', 'uri_allow_list', 'mailer_autoconfirm', 'mailer_otp_length', 'mailer_otp_exp', 'password_min_length', 'rate_limit_email_sent', 'smtp_max_frequency']) {
    lines.push(k + ': ' + payload[k]);
  }
  return lines.join('\n');
}

export async function sync({ args, env, readTemplate, fetchImpl }) {
  const ref = resolveProjectRef(args, env);
  const envName = assertProjectAllowed(ref);
  const payload = buildPayload({ readTemplate, env });
  if (args.dryRun) return { ref, envName, dryRun: true, summary: dryRunSummary(ref, envName, payload) };
  const token = env.SUPABASE_ACCESS_TOKEN;
  if (!token) throw new Error('SUPABASE_ACCESS_TOKEN env is required (never pass it in argv or chat)');
  const res = await fetchImpl('https://api.supabase.com/v1/projects/' + ref + '/config/auth', {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    // Status only: an error body could echo config; never print the token.
    throw new Error('Supabase Management API PATCH failed: HTTP ' + res.status);
  }
  return { ref, envName, dryRun: false, summary: 'Synced auth email templates+settings to ' + ref + ' (' + envName + '): ' + TEMPLATES.length + ' templates, OTP 6/600s, confirm email ON.' };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const readTemplate = (file) => readFileSync(join(root, 'supabase', 'templates', 'auth', file), 'utf8');
  const result = await sync({ args, env: process.env, readTemplate, fetchImpl: fetch });
  console.log(result.summary);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
}
