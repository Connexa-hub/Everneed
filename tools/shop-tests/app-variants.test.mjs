// BUYER-VARIANT-01: the variant-aware cart helpers inside js/app.js, extracted from the real file and run with stubs.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const APP = readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');
let failed = 0, passed = 0;
const eq = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((m || 'expected equal') + ': got ' + x + ', want ' + y); };
const ok = (c, m) => { if (!c) throw new Error(m); };
const t = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { failed++; console.error('FAIL ' + name + '\n     ' + (e && e.message || e)); } };

const grab = (re, what) => { const m = APP.match(re); if (!m) throw new Error('js/app.js: cannot find ' + what); return m[0]; };
const KEYS = grab(/var pid=function\(k\)\{[^\n]*sz=function\(k\)\{[^\n]*\};/, 'pid/sz helpers');
const HELP = grab(/function lbase\(k\)[\s\S]*?function optIssue\(\)\{[^\n]*\n/, 'lbase/lp/itm/optIssue');

function env(products, cart) {
  const ctx = { Ctx: { conv: (n) => Math.round(n * 2) }, cart, PR: products };      // pretend rate: 1 base = 2 shown
  ctx.byId = undefined;
  vm.createContext(ctx);
  vm.runInContext('var byId=function(id){var p=PR.filter(function(x){return x.id===id})[0];if(!p)return undefined;var q=Object.assign({},p);q.base=p.price;q.price=Ctx.conv(p.price);return q};' + KEYS + HELP +
    'this.api={lbase:lbase,lp:lp,itm:itm,optIssue:optIssue};', ctx);
  return ctx.api;
}
const legacy = { id: 'L', name: 'Mug', price: 1000, sizes: [] };
const shirt = { id: 'S', name: 'Shirt', price: 3000, sizes: ['Red-M', 'Red-L'], vid: { 'Red-M': 'uuid-m', 'Red-L': 'uuid-l' }, vbase: { 'Red-M': 3000, 'Red-L': 3500 }, vloaded: true };

t('a product without variants keeps its own price and sends no variant_id', () => {
  const a = env([legacy], { L: 2 });
  eq(a.lbase('L'), 1000); eq(a.lp('L'), 2000); eq(a.itm('L'), { id: 'L', size: '', qty: 2 });
});
t('a legacy size-only product still works (label kept, no variant_id)', () => {
  const p = { id: 'Z', name: 'Shoe', price: 5000, sizes: ['42', '43'] };
  const a = env([p], { 'Z~42': 1 });
  eq(a.lbase('Z~42'), 5000); eq(a.itm('Z~42'), { id: 'Z', size: '42', qty: 1 }); eq(a.optIssue(), null);
});
t('each option line uses its own base price, converted price and variant id', () => {
  const a = env([shirt], { 'S~Red-M': 1, 'S~Red-L': 3 });
  eq(a.lbase('S~Red-M'), 3000); eq(a.lbase('S~Red-L'), 3500); eq(a.lp('S~Red-L'), 7000);
  eq(a.itm('S~Red-L'), { id: 'S', size: 'Red-L', qty: 3, variant_id: 'uuid-l' });
});
t('the same product in two options stays two lines with different variant ids', () => {
  const c = { 'S~Red-M': 1, 'S~Red-L': 2 }, a = env([shirt], c);
  eq(Object.keys(c).map(a.itm).map((i) => i.variant_id), ['uuid-m', 'uuid-l']);
});
t('a variant product without a chosen option blocks checkout with a clear message', () => {
  const a = env([shirt], { S: 1 });
  eq(a.optIssue().why, 'Choose an option for Shirt before checkout.');
});
t('an option that was deactivated after it was added blocks checkout', () => {
  const gone = Object.assign({}, shirt, { vid: { 'Red-L': 'uuid-l' } });
  const a = env([gone], { 'S~Red-M': 1 });
  eq(a.optIssue().why, 'Shirt (Red-M) is no longer available. Edit or remove it.');
});
t('before variants are loaded an unknown label is not treated as unavailable', () => {
  const p = Object.assign({}, shirt, { vloaded: false, vid: undefined, vbase: undefined });
  const a = env([p], { 'S~Red-M': 1 });
  eq(a.optIssue(), null); eq(a.lbase('S~Red-M'), 3000, 'falls back to the product price');
});
t('a complete valid cart has no issue', () => {
  eq(env([shirt, legacy], { 'S~Red-M': 1, L: 1 }).optIssue(), null);
});
t('totals, offers, review sheet and coupon minimum no longer use the product-level price', () => {
  ok(!/p\.price\*cart\[/.test(APP), 'no p.price*cart[...] left');
  ok(!/p\.base\*cart\[/.test(APP), 'no p.base*cart[...] left');
  ok(/lp\(id\)\*cart\[id\]/.test(APP) && /lbase\(k\)\*cart\[k\]/.test(APP) && /lbase\(k2\)\*cart\[k2\]/.test(APP) && /lp\(k\)\*cart\[k\]/.test(APP), 'tot, offerDisc, coupon and review sheet use line helpers');
});
t('the paystack create payload is built with itm (variant_id + option label)', () => {
  ok(/action:"create",items:items/.test(APP) && /\.map\(itm\)/.test(APP), 'payload built from itm');
});
t('checkout is guarded twice and variants.js is only loaded lazily', () => {
  ok(/function checkout\(\)\{var is=optIssue\(\);if\(is\)/.test(APP), 'checkout guard');
  ok(/if\(k==="order"\)\{if\(miss\(d,\["name","phone","addr","pm"\]\)\)return;var oi=optIssue\(\)/.test(APP), 'place-order guard');
  ok(/s\.src="js\/variants\.js"/.test(APP), 'lazy loader present');
  const idx = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  ok(!/variants\.js/.test(idx), 'variants.js is not an eager script in index.html');
});


/* Checkout must fail CLOSED when the variant lookup fails (Codex 2 P1 on #134). withVar is taken from the real js/app.js. */
const ta = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { failed++; console.error('FAIL ' + name + '\n     ' + (e && e.message || e)); } };
const WV = grab(/function withVar\(fn\)\{[^\n]*\n/, 'withVar');
async function runWithVar(ensure, loadOk = true) {
  const notes = [], placed = [], ctx = { cart: { 'S~Red-M': 1 }, pid: (k) => String(k).split('~')[0], Promise,
    Supa: { on: () => true }, notify: (m, k) => notes.push([m, k]), loadVar: () => loadOk ? Promise.resolve() : Promise.reject(new Error('options')),
    Variants: { ensure } };
  ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(WV + 'this.go=withVar;', ctx);
  ctx.go(() => placed.push('checkout'));
  for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r));
  return { notes, placed, cart: ctx.cart };
}
await ta('checkout does not start when the variant lookup fails; the cart is kept and a retry message is shown', async () => {
  const r = await runWithVar(() => Promise.reject(new Error('Failed to fetch')));
  eq(r.placed, []); eq(r.cart, { 'S~Red-M': 1 }); eq(r.notes.length, 1); eq(r.notes[0][1], 'err'); ok(/try again|Checkout again/i.test(r.notes[0][0]) && /cart is saved/.test(r.notes[0][0]), 'retry message');
});
await ta('checkout does not start when the options script itself fails to load', async () => {
  const r = await runWithVar(() => Promise.resolve(true), false);
  eq(r.placed, []); eq(r.notes.length, 1);
});
await ta('checkout starts after a successful lookup, and after a successful EMPTY lookup (legacy products)', async () => {
  for (const v of [true, false]) { const r = await runWithVar(() => Promise.resolve(v)); eq(r.placed, ['checkout']); eq(r.notes, []); }
});
t('a failed lookup never reaches Place order or the Paystack create call', () => {
  const co = grab(/if\(k==="checkout"\)\{withVar\([^\n]*\n/, 'checkout click');
  ok(!/then\(fn,\s*fn\)/.test(APP), 'withVar no longer calls fn on rejection');
  ok(/withVar\(function\(\)\{if\(!user\)login/.test(co), 'checkout goes through withVar');
});

if (failed) { console.error(failed + ' app-variants test(s) failed'); process.exit(1); }
console.log('app-variants tests passed: ' + passed);
