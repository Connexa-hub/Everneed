// Shopper-app bundle budget (root index.html, the app inside Capacitor). The website has its own budget (bundle-budget.mjs); this one covers
// the files the Android app loads eagerly: every local <script src> and stylesheet in index.html, gzip level 9, each file counted once.
//   node tools/qa/app-bundle-budget.mjs [--root <dir>] [--json]
// Fails when eager JS or eager CSS (gzip) is over tools/qa/app-bundle-budget.json. Raising a budget is a reviewed change to that file, with the reason.
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const ROOT = resolve(opt('--root', join(here, '..', '..')));

export function measure(root = ROOT) {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const local = (u) => u && !/^(https?:)?\/\//.test(u) && !u.startsWith('data:');
  const js = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1].split('?')[0]).filter(local);
  const css = [...html.matchAll(/<link[^>]*href="([^"]+\.css[^"]*)"/g)].map((m) => m[1].split('?')[0]).filter(local);
  const size = (f) => (existsSync(join(root, f)) ? gzipSync(readFileSync(join(root, f)), { level: 9 }).length : 0);
  const files = (list) => [...new Set(list)].map((f) => ({ file: f, gzip: size(f), missing: !existsSync(join(root, f)) }));
  const J = files(js), C = files(css);
  const sum = (l) => l.reduce((a, x) => a + x.gzip, 0);
  return { js: J, css: C, jsGzip: sum(J), cssGzip: sum(C), totalGzip: sum(J) + sum(C) };
}

export function check(root = ROOT, budgetFile = join(here, 'app-bundle-budget.json')) {
  const m = measure(root), b = JSON.parse(readFileSync(budgetFile, 'utf8'));
  const problems = [];
  for (const x of [...m.js, ...m.css]) if (x.missing) problems.push('index.html references a missing file: ' + x.file);
  if (m.jsGzip > b.jsGzip) problems.push(`eager JS ${m.jsGzip} B gzip is over the budget ${b.jsGzip} B (+${m.jsGzip - b.jsGzip})`);
  if (m.cssGzip > b.cssGzip) problems.push(`eager CSS ${m.cssGzip} B gzip is over the budget ${b.cssGzip} B (+${m.cssGzip - b.cssGzip})`);
  return { m, b, problems };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const { m, b, problems } = check();
  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  console.log('Largest eager files (gzipped):');
  for (const x of [...m.js, ...m.css].sort((p, q) => q.gzip - p.gzip).slice(0, 5)) console.log('  ' + kb(x.gzip).padStart(9) + '  ' + x.file);
  console.log(`Eager JS  ${kb(m.jsGzip)} of ${kb(b.jsGzip)} (${m.js.length} files)`);
  console.log(`Eager CSS ${kb(m.cssGzip)} of ${kb(b.cssGzip)} (${m.css.length} files)`);
  console.log(`Eager total ${kb(m.totalGzip)}`);
  if (argv.includes('--json')) console.log(JSON.stringify({ jsGzip: m.jsGzip, cssGzip: m.cssGzip, totalGzip: m.totalGzip }));
  for (const p of problems) console.log('FAIL ' + p);
  console.log(problems.length ? problems.length + ' budget problem(s)' : 'app bundle budget ok');
  process.exit(problems.length ? 1 : 0);
}
