// Auth-email template sync automation: mapping, dry-run, production guard.
// Run from repository root: node tools/shop-tests/auth-email-sync.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  TEMPLATES, STAGING_REF, parseArgs, resolveProjectRef,
  assertProjectAllowed, buildPayload, dryRunSummary, sync,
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

t('guard: staging ref only, every other ref refused, no production flags exist', () => {
  assert.equal(resolveProjectRef(parseArgs([]), {}), STAGING_REF);
  assert.equal(assertProjectAllowed(STAGING_REF), 'staging');
  // Production and unknown refs are refused identically — no override exists.
  assert.throws(() => assertProjectAllowed('zpgasfweaixwsktlueje'), /refusing non-staging project ref/);
  assert.throws(() => assertProjectAllowed('aaaaaaaaaaaaaaaaaaaa'), /refusing non-staging project ref/);
  assert.throws(() => assertProjectAllowed('bad'), /invalid project ref/);
  // Caller-controlled flags are not proof of owner GO: they do not exist.
  assert.throws(() => parseArgs(['--allow-production']), /unknown argument/);
  assert.throws(() => parseArgs(['--owner-approved-production']), /unknown argument/);
  assert.throws(() => parseArgs(['--token', 'x']), /unknown argument/, 'token never via argv');
});

await ta('non-staging sync: refused before any request, dry-run too', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return { ok: true, status: 200 }; };
  await assert.rejects(
    sync({
      args: parseArgs(['--project-ref', 'zpgasfweaixwsktlueje']),
      env: { SUPABASE_ACCESS_TOKEN: 'secret-token-value' },
      readTemplate, fetchImpl,
    }),
    /refusing non-staging project ref/,
  );
  await assert.rejects(
    sync({
      args: parseArgs(['--dry-run', '--project-ref', 'zpgasfweaixwsktlueje']),
      env: {}, readTemplate, fetchImpl,
    }),
    /refusing non-staging project ref/,
  );
  assert.equal(called, false, 'no PATCH sent');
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
  assert.ok(!d.includes('--allow-production'), 'no production flag documented');
  assert.match(d, /separate\s+owner-approved change/);
  assert.match(d, /staging only/i);
  assert.match(d, /AUTH_EMAIL_SITE_URL=https:\/\/staging\.connexahub\.dpdns\.org/);
  assert.match(d, /replaced, not merged/);
  assert.match(d, /current redirect\s+allowlist/i);
  assert.ok(!/sbp_[A-Za-z0-9]/.test(d), 'no token value in docs');
});

console.log(pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
