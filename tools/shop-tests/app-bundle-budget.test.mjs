// QA-06: the shopper app's eager bundle must stay inside tools/qa/app-bundle-budget.json. Runs offline in `node tools/qa/run-tests.mjs`.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, measure } from '../qa/app-bundle-budget.mjs';

let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } };

t('the real app is inside its budget', () => { const r = check(); assert.deepEqual(r.problems, []); assert(r.m.js.length > 5 && r.m.css.length > 2, 'index.html scripts and styles found'); });
t('files are counted once and remote or data urls are ignored', () => {
  const d = mkdtempSync(join(tmpdir(), 'ab-')); mkdirSync(join(d, 'js')); mkdirSync(join(d, 'css'));
  writeFileSync(join(d, 'js/a.js'), 'var a=1;'); writeFileSync(join(d, 'css/a.css'), 'a{color:red}');
  writeFileSync(join(d, 'index.html'), '<link rel="stylesheet" href="css/a.css"><link rel="stylesheet" href="css/a.css?v=2"><script src="js/a.js"></script><script src="js/a.js?x"></script><script src="https://cdn.example/x.js"></script>');
  const m = measure(d); assert.equal(m.js.length, 1); assert.equal(m.css.length, 1);
});
t('a file over budget fails, with the overage named', () => {
  const d = mkdtempSync(join(tmpdir(), 'ab-')); mkdirSync(join(d, 'js'));
  let junk = ''; for (let i = 0; i < 4000; i++) junk += 'var v' + i + '=' + Math.floor(Math.random() * 1e9) + ';';
  writeFileSync(join(d, 'js/big.js'), junk); writeFileSync(join(d, 'index.html'), '<script src="js/big.js"></script>');
  const bf = join(d, 'b.json'); writeFileSync(bf, JSON.stringify({ jsGzip: 1000, cssGzip: 1000 }));
  const r = check(d, bf); assert(r.problems.some((p) => /eager JS .* over the budget 1000/.test(p)));
});
t('a missing referenced file fails', () => {
  const d = mkdtempSync(join(tmpdir(), 'ab-')); writeFileSync(join(d, 'index.html'), '<script src="js/gone.js"></script>');
  const bf = join(d, 'b.json'); writeFileSync(bf, JSON.stringify({ jsGzip: 1e6, cssGzip: 1e6 }));
  assert(check(d, bf).problems.some((p) => /missing file: js\/gone.js/.test(p)));
});
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
