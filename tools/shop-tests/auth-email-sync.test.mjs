// Auth-email template sync automation: mapping, dry-run, production guard.
// Run from repository root: node tools/shop-tests/auth-email-sync.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  TEMPLATES, STAGING_REF, PRODUCTION_REF, parseArgs, resolveProjectRef,
  assertProjectAllowed, assertProductionOverrides, buildPayload, dryRunSummary, sync,
} from '../sync-auth-email-templates.mjs';

let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, e.message); process.exitCode = 1; } };
const ta = async (n, f) => { try { await f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, e.message); process.exitCode = 1; } };

const readTemplate = (file) => fs.readFileSync('supabase/templates/auth/' + file, 'utf8');

t('mapping: six repo templates to verified Management API fields + packet subjects', () => {
  assert.deepEqual(TEMPLATES.map((x) => x.file), [
    'confirm-signup.html', 'magic-link.html', 'reset-password.html',
    'change-email.html', 'reauthentication.html', 'invite.html',
  ]);
  assert.deepEqual(TEMPLATES.map((x) => x.subjectField), [
    'mailer_subjects_confirmation', 'mailer_subjects_magic_link', 'mailer_subjects_recovery',
    'mailer_subjects_email_change', 'mailer_subjects_reauthentication', 'mailer_subjects_invite',
  ]);
  assert.deepEqual(TEMPLATES.map((x) => x.contentField), [
    'mailer_templates_confirmation_content', 'mailer_templates_magic_link_content',
    'mailer_templates_recovery_content', 'mailer_templates_email_change_content',
    'mailer_templates_reauthentication_content', 'mailer_templates_invite_content',
  ]);
  assert.deepEqual(TEMPLATES.map((x) => x.subject), [
    'Confirm your Everneed account', 'Your Everneed sign-in code', 'Reset your Everneed password',
    'Confirm your new Everneed email', 'Confirm it is you on Everneed', 'You are invited to Everneed',
  ]);
  for (const x of TEMPLATES) assert.ok(!/\d{6}/.test(x.subject), 'no OTP in subject');
});

t('payload: repo HTML verbatim + packet settings (confirm ON, OTP 6/600, allowlist)', () => {
  const p = buildPayload({ readTemplate, env: {} });
  for (const x of TEMPLATES) assert.equal(p[x.contentField], readTemplate(x.file));
  assert.equal(p.mailer_autoconfirm, false, 'Confirm email ON');
  assert.equal(p.mailer_otp_length, 6);
  assert.equal(p.mailer_otp_exp, 600);
  assert.equal(p.password_min_length, 8);
  assert.equal(p.rate_limit_email_sent, 30);
  assert.equal(p.smtp_max_frequency, 60);
  assert.equal(p.site_url, 'https://web-portal.everneed.pages.dev');
  for (const u of [
    'https://web-portal.everneed.pages.dev/auth/confirm',
    'https://staging.connexahub.dpdns.org/auth/confirm',
    'https://staging.connexahub.dpdns.org/sign-in',
    'com.everneed.store://auth/callback',
    'com.everneed.store://auth/confirm',
  ]) assert.ok(p.uri_allow_list.split(',').includes(u), u);
  assert.ok(!p.uri_allow_list.includes('https://connexahub.dpdns.org/'), 'no production URL in staging allowlist');
});

t('payload: site/redirect env overrides, bad values refused', () => {
  const p = buildPayload({ readTemplate, env: {
    AUTH_EMAIL_SITE_URL: 'https://staging.connexahub.dpdns.org',
    AUTH_EMAIL_REDIRECT_URLS: 'https://staging.connexahub.dpdns.org/auth/confirm, com.everneed.store://auth/confirm',
  } });
  assert.equal(p.site_url, 'https://staging.connexahub.dpdns.org');
  assert.equal(p.uri_allow_list, 'https://staging.connexahub.dpdns.org/auth/confirm,com.everneed.store://auth/confirm');
  assert.throws(() => buildPayload({ readTemplate, env: { AUTH_EMAIL_SITE_URL: 'http://x.test' } }), /must be https/);
  assert.throws(() => buildPayload({ readTemplate: () => '<p>nope</p>', env: {} }), /not an Everneed template/);
});

t('guard: staging default, production needs both flags, unknown ref refused', () => {
  assert.equal(resolveProjectRef(parseArgs([]), {}), STAGING_REF);
  assert.equal(assertProjectAllowed(STAGING_REF, parseArgs([])), 'staging');
  assert.throws(() => assertProjectAllowed(PRODUCTION_REF, parseArgs([])), /refusing production/);
  assert.throws(() => assertProjectAllowed(PRODUCTION_REF, parseArgs(['--allow-production'])), /refusing production/);
  assert.throws(() => assertProjectAllowed(PRODUCTION_REF, parseArgs(['--owner-approved-production'])), /refusing production/);
  assert.equal(assertProjectAllowed(PRODUCTION_REF, parseArgs(['--allow-production', '--owner-approved-production'])), 'production');
  assert.throws(() => assertProjectAllowed('aaaaaaaaaaaaaaaaaaaa', parseArgs([])), /unknown project ref/);
  assert.throws(() => assertProjectAllowed('bad', parseArgs([])), /invalid project ref/);
  assert.throws(() => parseArgs(['--token', 'x']), /unknown argument/, 'token never via argv');
});

t('production: explicit site/redirect overrides required, staging defaults refused', () => {
  const prod = (env) => buildPayload({ readTemplate, env, envName: 'production' });
  // Missing either override -> refuse (never inherit staging defaults).
  assert.throws(() => prod({}), /AUTH_EMAIL_SITE_URL and AUTH_EMAIL_REDIRECT_URLS must both be set/);
  assert.throws(() => prod({ AUTH_EMAIL_SITE_URL: 'https://everneed.connexahub.dpdns.org' }), /must both be set/);
  assert.throws(() => prod({ AUTH_EMAIL_REDIRECT_URLS: 'https://everneed.connexahub.dpdns.org/auth/confirm' }), /must both be set/);
  assert.throws(() => prod({ AUTH_EMAIL_SITE_URL: '  ', AUTH_EMAIL_REDIRECT_URLS: 'https://everneed.connexahub.dpdns.org/auth/confirm' }), /must both be set/);
  // Explicitly pasted staging values are still refused.
  assert.throws(() => prod({
    AUTH_EMAIL_SITE_URL: 'https://web-portal.everneed.pages.dev',
    AUTH_EMAIL_REDIRECT_URLS: 'https://everneed.connexahub.dpdns.org/auth/confirm',
  }), /staging host/);
  assert.throws(() => prod({
    AUTH_EMAIL_SITE_URL: 'https://staging.connexahub.dpdns.org',
    AUTH_EMAIL_REDIRECT_URLS: 'https://everneed.connexahub.dpdns.org/auth/confirm',
  }), /staging host/);
  assert.throws(() => prod({
    AUTH_EMAIL_SITE_URL: 'https://everneed.connexahub.dpdns.org',
    AUTH_EMAIL_REDIRECT_URLS: 'https://everneed.connexahub.dpdns.org/auth/confirm,https://staging.connexahub.dpdns.org/sign-in',
  }), /staging redirect/);
  // Valid explicit production overrides pass and are used verbatim.
  const p = prod({
    AUTH_EMAIL_SITE_URL: 'https://everneed.connexahub.dpdns.org',
    AUTH_EMAIL_REDIRECT_URLS: 'https://everneed.connexahub.dpdns.org/auth/confirm, https://everneed.connexahub.dpdns.org/sign-in, com.everneed.store://auth/confirm',
  });
  assert.equal(p.site_url, 'https://everneed.connexahub.dpdns.org');
  assert.equal(p.uri_allow_list, 'https://everneed.connexahub.dpdns.org/auth/confirm,https://everneed.connexahub.dpdns.org/sign-in,com.everneed.store://auth/confirm');
  assert.deepEqual(assertProductionOverrides({
    AUTH_EMAIL_SITE_URL: 'https://everneed.connexahub.dpdns.org',
    AUTH_EMAIL_REDIRECT_URLS: 'com.everneed.store://auth/confirm',
  }).redirects, ['com.everneed.store://auth/confirm']);
});

await ta('production sync: refused before any request when overrides missing', async () => {
  let called = false;
  await assert.rejects(
    sync({
      args: parseArgs(['--project-ref', PRODUCTION_REF, '--allow-production', '--owner-approved-production']),
      env: { SUPABASE_ACCESS_TOKEN: 'secret-token-value' },
      readTemplate,
      fetchImpl: async () => { called = true; return { ok: true, status: 200 }; },
    }),
    /must both be set explicitly/,
  );
  assert.equal(called, false, 'no PATCH sent');
  // Dry run enforces the same rule.
  await assert.rejects(
    sync({
      args: parseArgs(['--dry-run', '--project-ref', PRODUCTION_REF, '--allow-production', '--owner-approved-production']),
      env: {}, readTemplate, fetchImpl: async () => ({ ok: true }),
    }),
    /must both be set explicitly/,
  );
});

await ta('dry-run: subjects/files/hashes/settings, no token, no request', async () => {
  let called = false;
  const r = await sync({
    args: parseArgs(['--dry-run']),
    env: { SUPABASE_ACCESS_TOKEN: 'secret-token-value' },
    readTemplate,
    fetchImpl: async () => { called = true; throw new Error('must not fetch'); },
  });
  assert.equal(called, false);
  assert.equal(r.ref, STAGING_REF);
  assert.match(r.summary, /DRY RUN/);
  assert.match(r.summary, /confirm-signup\.html -> mailer_templates_confirmation_content sha256:[0-9a-f]{16}/);
  assert.match(r.summary, /Confirm your Everneed account/);
  assert.match(r.summary, /mailer_otp_exp: 600/);
  assert.ok(!r.summary.includes('secret-token-value'), 'token never printed');
  assert.ok(!dryRunSummary(STAGING_REF, 'staging', buildPayload({ readTemplate, env: {} })).includes('{{ .Token }}'), 'no template body in dry-run');
});

await ta('sync: PATCH exact endpoint/fields, token only in Authorization header', async () => {
  const calls = [];
  const r = await sync({
    args: parseArgs([]),
    env: { SUPABASE_ACCESS_TOKEN: 'secret-token-value' },
    readTemplate,
    fetchImpl: async (url, opts) => { calls.push({ url, opts }); return { ok: true, status: 200 }; },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.supabase.com/v1/projects/' + STAGING_REF + '/config/auth');
  assert.equal(calls[0].opts.method, 'PATCH');
  assert.equal(calls[0].opts.headers.Authorization, 'Bearer secret-token-value');
  const body = JSON.parse(calls[0].opts.body);
  assert.equal(body.mailer_subjects_confirmation, 'Confirm your Everneed account');
  assert.equal(body.mailer_templates_recovery_content, readTemplate('reset-password.html'));
  assert.equal(body.mailer_autoconfirm, false);
  assert.ok(!r.summary.includes('secret-token-value'));
});

await ta('sync: missing token and HTTP failure fail closed without leaking', async () => {
  await assert.rejects(
    sync({ args: parseArgs([]), env: {}, readTemplate, fetchImpl: async () => ({ ok: true }) }),
    /SUPABASE_ACCESS_TOKEN env is required/,
  );
  await assert.rejects(
    sync({ args: parseArgs([]), env: { SUPABASE_ACCESS_TOKEN: 'secret-token-value' }, readTemplate,
      fetchImpl: async () => ({ ok: false, status: 403 }) }),
    (e) => /HTTP 403/.test(e.message) && !e.message.includes('secret-token-value'),
  );
});

t('docs: no-paste workflow, secret storage, production gate', () => {
  const d = fs.readFileSync('docs/ops/AUTH_EMAIL_SYNC.md', 'utf8');
  assert.match(d, /SUPABASE_ACCESS_TOKEN/);
  assert.match(d, /workflow_dispatch/);
  assert.match(d, /--dry-run/);
  assert.match(d, /never paste/i);
  assert.match(d, /--allow-production/);
  assert.match(d, /AUTH_EMAIL_SITE_URL=https:\/\/staging\.connexahub\.dpdns\.org/);
  assert.match(d, /replaced, not merged/);
  assert.match(d, /current redirect\s+allowlist/i);
  assert.ok(!/sbp_[A-Za-z0-9]/.test(d), 'no token value in docs');
});

console.log(pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
