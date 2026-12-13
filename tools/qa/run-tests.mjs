// QA-02: runs every offline test script in tools/web-seller-tests and tools/shop-tests, so a new test file is picked up
// without editing CI. Each file runs as its own node process; the run fails if any exits non-zero, times out or prints nothing.
//
//   node tools/qa/run-tests.mjs [--out tools/qa/out]
//
// Helpers that are not tests are listed in HELPERS (or start with "_"). A REQUIRED directory that is missing fails the run;
// an optional one (tools/shop-tests, until PR #55 merges) is noted and skipped. Any existing directory with no test files fails,
// so a rename cannot silently turn the check off.
//
// A directory entry with `nodeTest: true` holds node:test files (*.test.mjs). Each file runs under `node --test` with the TAP reporter,
// and the run reads the "# pass / # fail / # skipped / # todo" totals: any fail, skip or todo fails the run, and the directory
// must report at least `min` passing tests, so deleting or skipping tests cannot quietly weaken the check.
import { readdirSync, existsSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..', '..');
const argv = process.argv.slice(2);
const OUT = resolve(argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : join(here, 'out'));
// tools/web-public-tests (PR #59: noindex and allow-list rules, 30 tests) is optional only until #59 merges; then flip it to required.
const DIRS = [
  { path: 'tools/web-seller-tests', required: true },
  { path: 'tools/shop-tests', required: false },
  { path: 'tools/web-public-tests', required: false, nodeTest: true, min: 30 },
];
const HELPERS = new Set(['harness.js']);
const TIMEOUT_MS = 60000;

const rows = [];
const notes = [];
let failures = 0;
const t0 = Date.now();

for (const { path: d, required, nodeTest, min } of DIRS) {
  const dir = join(ROOT, d);
  if (!existsSync(dir)) {
    if (required) { failures++; rows.push({ file: d + '/', ok: false, ms: 0, note: 'required test directory is missing' }); }
    else notes.push(d + ' does not exist on this branch; skipped');
    continue;
  }
  const files = readdirSync(dir).filter((f) => (nodeTest ? /\.test\.mjs$/ : /\.(m?js|cjs)$/).test(f) && !HELPERS.has(f) && !f.startsWith('_')).sort();
  if (!files.length) { failures++; rows.push({ file: d + '/', ok: false, ms: 0, note: 'directory has no test files' }); continue; }
  let passed = 0;
  for (const f of files) {
    const s = Date.now();
    const args = nodeTest ? ['--test', '--test-reporter=tap', join(dir, f)] : [join(dir, f)];
    const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: TIMEOUT_MS });
    const ms = Date.now() - s;
    const out = ((r.stdout || '') + (r.stderr || '')).trim();
    const last = out.split('\n').filter(Boolean).pop() || '';
    let note = last.slice(0, 120), ok = true;
    if (r.error && r.error.code === 'ETIMEDOUT') { ok = false; note = 'timed out after ' + TIMEOUT_MS / 1000 + ' s'; }
    else if (r.status !== 0) { ok = false; note = 'exit ' + r.status + (last ? ': ' + last.slice(0, 200) : ''); }
    else if (nodeTest) {
      const n = (k) => { const m = out.match(new RegExp('^# ' + k + ' (\\d+)', 'm')); return m ? +m[1] : null; };
      const pass = n('pass'), fail = n('fail'), skipped = n('skipped'), todo = n('todo');
      if (pass === null || fail === null) { ok = false; note = 'no node:test totals in the output'; }
      else if (fail || skipped || todo) { ok = false; note = fail + ' failed, ' + skipped + ' skipped, ' + todo + ' todo'; }
      else if (!pass) { ok = false; note = 'file ran 0 tests'; }
      else { passed += pass; note = pass + ' tests passed'; }
    }
    else if (/\b[1-9]\d* failed\b/.test(out)) { ok = false; note = 'exit 0 but output reports failures: ' + last.slice(0, 120); }
    else if (!out) { ok = false; note = 'passed silently: a test that prints nothing cannot be trusted'; }
    if (!ok) { failures++; console.log('---- ' + d + '/' + f + ' output ----\n' + out.slice(-3000)); }
    rows.push({ file: d + '/' + f, ok, ms, note });
  }
  if (nodeTest && min && passed < min) { failures++; rows.push({ file: d + '/', ok: false, ms: 0, note: 'only ' + passed + ' tests passed, expected at least ' + min }); }
}

const total = Date.now() - t0;
const lines = rows.map((r) => (r.ok ? 'PASS ' : 'FAIL ') + r.file.padEnd(46) + String(r.ms).padStart(5) + ' ms  ' + r.note);
for (const n of notes) lines.push('NOTE ' + n);
lines.push((failures ? failures + ' failing' : rows.length + ' test files passed') + ', ' + (total / 1000).toFixed(1) + ' s total');
console.log(lines.join('\n'));
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'tests.txt'), lines.join('\n') + '\n');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### QA-02 offline tests\n```\n' + lines.join('\n') + '\n```\n');
process.exit(failures ? 1 : 0);
