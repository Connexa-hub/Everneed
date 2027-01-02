// Assetlinks preflight (Claude A S3). Fail closed, never ship a placeholder.
//   node tools/assetlinks-preflight.mjs --env staging [--out web]
//       Validate docs/ops/assetlinks.staging.json; with --out, publish it as
//       <out>/.well-known/assetlinks.json so the staging host actually serves it.
//   node tools/assetlinks-preflight.mjs --env production
//       Fail if web/.well-known/assetlinks.json is empty, malformed, or contains
//       the staging/debug fingerprint. Production needs the release / Play App
//       Signing SHA-256. tools/check.mjs runs this for live/main builds.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const env = arg('--env', 'staging');
const host = arg('--host', '');
// Host separation (Claude B B3): staging fingerprint may only be published
// for the staging host; production host may only receive production file.
const HOSTS = { staging: 'staging.connexahub.dpdns.org', production: 'connexahub.dpdns.org', live: 'connexahub.dpdns.org' };
const FP = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const load = p => JSON.parse(readFileSync(p, 'utf8'));
const fps = doc => (doc && doc[0] && doc[0].target && doc[0].target.sha256_cert_fingerprints) || [];
const pkg = doc => doc && doc[0] && doc[0].target && doc[0].target.package_name;
const fail = m => { console.error('FAIL assetlinks preflight (' + env + '): ' + m); process.exit(1); };
const staging = load('docs/ops/assetlinks.staging.json');
if (pkg(staging) !== 'com.everneed.store') fail('staging package_name must be com.everneed.store');
if (!fps(staging).length || !fps(staging).every(f => FP.test(f))) fail('staging SHA-256 fingerprint missing or malformed');
if (env === 'staging') {
  const out = arg('--out', '');
  if (out && host !== HOSTS.staging) fail('publishing staging assetlinks requires --host ' + HOSTS.staging + ' (got "' + (host || 'none') + '"); refusing to risk the staging/debug fingerprint on another host, especially production');
  if (out) {
    mkdirSync(out + '/.well-known', { recursive: true });
    writeFileSync(out + '/.well-known/assetlinks.json', JSON.stringify(staging, null, 2) + '\n');
    console.log('ok staging assetlinks published to ' + out + '/.well-known/assetlinks.json');
  } else console.log('ok staging assetlinks valid (not published; pass --out web to publish)');
} else if (env === 'production' || env === 'live') {
  if (arg('--out', '') && host !== HOSTS.production) fail('publishing production assetlinks requires --host ' + HOSTS.production);
  const prod = load('web/.well-known/assetlinks.json');
  if (pkg(prod) !== 'com.everneed.store') fail('production package_name must be com.everneed.store');
  if (!fps(prod).length) fail('production sha256_cert_fingerprints is EMPTY — fill the release / Play App Signing SHA-256 before any production deploy');
  if (!fps(prod).every(f => FP.test(f))) fail('production SHA-256 fingerprint malformed');
  for (const f of fps(prod)) if (fps(staging).includes(f)) fail('production assetlinks contains the staging/debug fingerprint — never publish it on the production domain');
  console.log('ok production assetlinks valid, ' + fps(prod).length + ' fingerprint(s), no staging fingerprint');
} else fail('unknown --env ' + env + ' (staging|production)');
