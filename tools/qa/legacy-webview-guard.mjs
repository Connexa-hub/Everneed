// QA-04 legacy-WebView guard: the Android app runs the web code inside the device's Android System WebView, which on older or
// unmaintained phones is far behind current Chrome (Capacitor 6 supports WebView 60+; android/variables.gradle has minSdk 22).
// A syntax error there stops a whole script (blank screen); a missing API throws at the call site.
//
//   node tools/qa/legacy-webview-guard.mjs              check against tools/qa/legacy-webview.json
//   node tools/qa/legacy-webview-guard.mjs --update-baseline
//   node tools/qa/legacy-webview-guard.mjs --list       print every finding with the Chrome version that introduced it
//
// What it checks (text and parse only, no browser):
//   1. JS syntax: every script must parse as ECMAScript `jsEcmaVersion` (default 2017 = Chrome 58). Optional chaining, `??`, object
//      spread, optional catch binding, regex lookbehind and similar fail the parse.
//   2. JS APIs newer than `minChrome` (replaceAll, Object.fromEntries, structuredClone, ...), counted per file and API.
//   3. CSS features newer than `minChrome` (:has, :is, inset, aspect-ratio, dvh, clamp, color-mix, ...), counted per file and feature.
// Findings already present are recorded in the baseline and only NEW ones (or higher counts) fail. Lower the baseline when you fix them.
// A feature used behind a runtime check (`if (window.structuredClone)`) still counts: it is listed so a person can judge it.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..', '..');
const CONF = join(here, 'legacy-webview.json');
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const require = createRequire(import.meta.url);

let acorn;
for (const m of ['acorn', '/opt/npm-tools/node_modules/acorn']) { try { acorn = require(m); break; } catch {} }
if (!acorn) { console.error('FAIL acorn is not installed (npm install adds it as a devDependency)'); process.exit(2); }

const conf = existsSync(CONF) ? JSON.parse(readFileSync(CONF, 'utf8')) : {};
const MIN = conf.minChrome || 60;
const ECMA = conf.jsEcmaVersion || 2017;
const baseline = conf.baseline || {};

// Folders the app and website ship. Generated or vendored files are not listed here.
const DIRS = ['web/assets/js', 'web/assets/css', 'shared', 'js', 'css'];
const walk = (d) => { const p = join(ROOT, d); if (!existsSync(p)) return []; return readdirSync(p).flatMap((f) => { const fp = join(p, f); return statSync(fp).isDirectory() ? walk(join(d, f)) : [join(d, f)]; }); };
const files = DIRS.flatMap(walk).filter((f) => /\.(js|css)$/.test(f) && !/\.min\./.test(f)).sort();

// [label, minimum Chrome that has it, regex]
const JS_API = [
  ['String.replaceAll', 85, /\.replaceAll\s*\(/g], ['Array/String .at()', 92, /\.at\s*\(\s*-?\d/g], ['Object.fromEntries', 73, /Object\.fromEntries\s*\(/g],
  ['Array.flat/flatMap', 69, /\.(flat|flatMap)\s*\(/g], ['structuredClone', 98, /\bstructuredClone\s*\(/g], ['globalThis', 71, /\bglobalThis\b/g],
  ['Promise.allSettled', 76, /Promise\.allSettled\s*\(/g], ['Promise.any', 85, /Promise\.any\s*\(/g], ['String.matchAll', 73, /\.matchAll\s*\(/g],
  ['Array.findLast', 97, /\.findLast(Index)?\s*\(/g], ['Object.hasOwn', 93, /Object\.hasOwn\s*\(/g], ['AbortSignal.timeout', 124, /AbortSignal\.timeout\s*\(/g],
  ['queueMicrotask', 71, /\bqueueMicrotask\s*\(/g], ['BigInt', 67, /\bBigInt\s*\(|\b\d+n\b/g], ['ResizeObserver', 64, /\bResizeObserver\b/g],
  ['Array.toSorted/toReversed', 110, /\.(toSorted|toReversed|toSpliced)\s*\(/g], ['crypto.randomUUID', 92, /randomUUID\s*\(/g], ['element.replaceChildren', 86, /\.replaceChildren\s*\(/g],
  ['structured Error cause', 93, /\bcause\s*:/g],
];
const CSS = [
  [':has()', 105, /:has\(/g], [':is()/:where()', 88, /:(is|where)\(/g], ['inset', 87, /[;{\s]inset\s*:/g], ['aspect-ratio', 88, /aspect-ratio\s*:/g],
  ['dvh/svh/lvh units', 108, /\d(dvh|svh|lvh|dvw|svw|lvw)\b/g], ['clamp()', 79, /\bclamp\(/g], ['min()/max() math', 79, /(^|[^-\w])(min|max)\(/gm], ['color-mix()', 111, /color-mix\(/g],
  ['@layer', 99, /@layer\b/g], ['@container', 105, /@container\b/g], [':focus-visible', 86, /:focus-visible/g], ['accent-color', 93, /accent-color\s*:/g],
  ['text-wrap', 114, /text-wrap\s*:/g], ['individual transform props', 104, /[;{\s](translate|scale|rotate)\s*:/g], ['oklch()/oklab()', 111, /\bok(lch|lab)\(/g],
  ['light-dark()', 123, /light-dark\(/g], ['@property', 85, /@property\b/g], ['scrollbar-gutter', 94, /scrollbar-gutter\s*:/g], ['content-visibility', 85, /content-visibility\s*:/g],
  ['field-sizing', 123, /field-sizing\s*:/g], ['CSS nesting (& selector)', 120, /\{[^{}]*\n\s*&[\s.:#\[>+~]/g],
];

// Remove comments so a commented-out example does not count. Strings are left alone (an API name in a string is rare and harmless to list).
const noJsComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"\\])\/\/[^\n]*/g, (m, a) => a);
const noCssComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const found = {}; // key -> { n, min, where }
const syntax = [];
const add = (key, min, where) => { const f = (found[key] ||= { n: 0, min, where }); f.n++; };

for (const f of files) {
  const src = readFileSync(join(ROOT, f), 'utf8');
  if (f.endsWith('.js')) {
    try { acorn.parse(src, { ecmaVersion: ECMA, sourceType: 'script', allowHashBang: true }); }
    catch (e) { syntax.push({ file: f, line: e.loc ? e.loc.line : 0, msg: String(e.message).replace(/\s*\(\d+:\d+\)$/, '') }); }
    const t = noJsComments(src);
    for (const [name, min, re] of JS_API) if (min > MIN) { const m = t.match(re); if (m) for (let i = 0; i < m.length; i++) add('js|' + f + '|' + name, min, f); }
  } else {
    const t = noCssComments(src);
    for (const [name, min, re] of CSS) if (min > MIN) { const m = t.match(re); if (m) for (let i = 0; i < m.length; i++) add('css|' + f + '|' + name, min, f); }
  }
}

const counts = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, v.n]));

if (flag('--update-baseline')) {
  const next = { note: 'QA-04 legacy-WebView guard. minChrome is the oldest Android System WebView the app should work on (Capacitor 6 supports 60+). jsEcmaVersion 2017 is Chrome 58. baseline lists findings that already exist; only NEW ones or higher counts fail. Fix them and lower the numbers.', minChrome: MIN, jsEcmaVersion: ECMA, baseline: { syntax: Object.fromEntries(syntax.map((s) => [s.file, s.msg])), usage: counts } };
  writeFileSync(CONF, JSON.stringify(next, null, 2) + '\n');
  console.log('baseline written: ' + syntax.length + ' file(s) with newer syntax, ' + Object.keys(counts).length + ' feature uses');
  process.exit(0);
}

if (flag('--list')) {
  for (const s of syntax) console.log('SYNTAX  ' + s.file + ':' + s.line + '  ' + s.msg);
  for (const [k, v] of Object.entries(found).sort((a, b) => b[1].min - a[1].min || a[0].localeCompare(b[0]))) console.log('Chrome ' + String(v.min).padStart(3) + '  ' + String(v.n).padStart(3) + 'x  ' + k.replace(/^(js|css)\|/, '$1  ').replace('|', '  '));
  console.log(files.length + ' files scanned against Chrome ' + MIN + ' / ES' + ECMA);
  process.exit(0);
}

const problems = [];
const bs = baseline.syntax || {}, bu = baseline.usage || {};
for (const s of syntax) if (!(s.file in bs)) problems.push('NEW syntax newer than ES' + ECMA + ' in ' + s.file + ':' + s.line + ': ' + s.msg + ' (stops the whole script on old WebViews)');
for (const [k, v] of Object.entries(found)) if (v.n > (bu[k] || 0)) { const [kind, f, name] = k.split('|'); problems.push('NEW ' + kind.toUpperCase() + ' feature "' + name + '" (needs Chrome ' + v.min + ', target ' + MIN + ') in ' + f + ': ' + (bu[k] || 0) + ' -> ' + v.n); }
const fixed = Object.keys(bu).filter((k) => !(k in found)).length + Object.keys(bs).filter((f) => !syntax.some((s) => s.file === f)).length;

console.log('legacy-WebView guard: ' + files.length + ' files, target Chrome ' + MIN + ' / ES' + ECMA + '; known: ' + Object.keys(bs).length + ' syntax file(s), ' + Object.keys(bu).length + ' feature use(s); now: ' + syntax.length + ' / ' + Object.keys(found).length);
if (fixed) console.log('NOTE ' + fixed + ' baseline entr' + (fixed === 1 ? 'y is' : 'ies are') + ' fixed: run --update-baseline to lock that in');
for (const p of problems) console.log('FAIL ' + p);
console.log(problems.length ? problems.length + ' new legacy-WebView problem(s)' : 'no new legacy-WebView problems');
process.exit(problems.length ? 1 : 0);
