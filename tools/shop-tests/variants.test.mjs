// BUYER-VARIANT-01: js/variants.js adapter. Offline: stubbed Supa/S/A/document; real js/opts.js and js/variants.js.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const OPTS = rd('../../js/opts.js'), VARS = rd('../../js/variants.js');
const tick = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
let failed = 0, passed = 0;
const eq = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((m || 'expected equal') + ': got ' + x + ', want ' + y); };
const ok = (c, m) => { if (!c) throw new Error(m); };
const t = (name, fn) => fn().then(() => { passed++; console.log('ok   ' + name); }, (e) => { failed++; console.error('FAIL ' + name + '\n     ' + (e && e.message || e)); });

function env(products, responses) {
  const calls = [], listeners = {}, errs = [];
  const ctx = {
    S: { products: () => products },
    Supa: { on: () => true, q: (url, m, quiet) => { calls.push({ url, m, quiet }); const r = responses.shift(); return r instanceof Error ? Promise.reject(r) : Promise.resolve(r); } },
    A: { cur: () => ['p', 'p1'], byId: (id) => products.filter((p) => p.id === id)[0], fmt: (n) => '₦' + n, netErr: (e) => errs.push(e.message) },
    Ctx: { conv: (n) => n },
    Shop: { size: () => '' },
    document: { addEventListener: (ev, fn) => { listeners[ev] = fn; }, querySelector: () => null },
    Date, Promise, JSON, Object, Number, String, Math, isFinite, encodeURIComponent,
    setTimeout: (f) => f(),
  };
  ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(OPTS, ctx); vm.runInContext(VARS, ctx);
  return { ctx, V: ctx.Variants, Opts: ctx.Opts, calls, errs, listeners };
}
const V = (id, ov, price, extra) => Object.assign({ id: 'v' + id, product_id: 'p1', sku: 'SKU' + id, option_values: ov, price, sale_price: null, sale_starts_at: null, sale_ends_at: null, stock: 5, track_stock: true, allow_backorder: false }, extra || {});
const prod = () => ({ id: 'p1', name: 'Tee', price: 9999, old: 12000, stock: 77, sizes: [], stocks: null });

await t('colour + size options become two-axis chips the existing UI understands', async () => {
  const p = prod();
  const e = env([p], [[V(1, { Size: 'M', Colour: 'Red' }, 5000), V(2, { Size: 'L', Colour: 'Red' }, 5000), V(3, { Size: 'M', Colour: 'Blue' }, 5500)]]);
  eq(await e.V.ensure(['p1']), true);
  eq(p.sizes.slice().sort(), ['Blue-M', 'Red-L', 'Red-M']);
  eq(p.axes, ['Colour', 'Size']);
  const o = e.Opts.parse(p);
  ok(o.two, 'parsed as two axes'); eq(o.colors.slice().sort(), ['Blue', 'Red']); eq(o.sizes.slice().sort(), ['L', 'M']);
  eq(e.Opts.find(o, 'Red', 'M'), 'Red-M');
});

await t('every option keeps its own variant id and effective price; the product shows the lowest', async () => {
  const p = prod();
  const e = env([p], [[V(1, { Size: 'M' }, 5000), V(2, { Size: 'L' }, 6500)]]);
  await e.V.ensure(['p1']);
  eq(p.vid, { M: 'v1', L: 'v2' }); eq(p.vbase, { M: 5000, L: 6500 });
  eq(p.price, 5000); eq(p.old, 0, 'stale product-level old price is hidden');
});

await t('sale window follows the server rule (active, not started, ended)', async () => {
  const now = Date.now(), h = 36e5;
  const iso = (d) => new Date(now + d).toISOString();
  const p = prod();
  const e = env([p], [[
    V(1, { Size: 'S' }, 5000, { sale_price: 4000, sale_starts_at: iso(-h), sale_ends_at: iso(h) }),      // live
    V(2, { Size: 'M' }, 5000, { sale_price: 4000, sale_starts_at: iso(h) }),                              // not started
    V(3, { Size: 'L' }, 5000, { sale_price: 4000, sale_ends_at: iso(-h) }),                               // ended
    V(4, { Size: 'XL' }, 5000, { sale_price: 3000 }),                                                      // open-ended sale
  ]]);
  await e.V.ensure(['p1']);
  eq(p.vbase, { S: 4000, M: 5000, L: 5000, XL: 3000 }); eq(p.vold, { S: 5000, M: 0, L: 0, XL: 5000 });
});

await t('stock: tracked zero is sold out, backorder and untracked are not limited', async () => {
  const p = prod();
  const e = env([p], [[
    V(1, { Size: 'S' }, 100, { stock: 0 }), V(2, { Size: 'M' }, 100, { stock: 0, allow_backorder: true }),
    V(3, { Size: 'L' }, 100, { track_stock: false, stock: null }), V(4, { Size: 'XL' }, 100, { stock: 3 })]]);
  await e.V.ensure(['p1']);
  eq(p.stocks, { S: 0, XL: 3 });
  ok(!e.Opts.ok(p, 'S'), 'S is sold out'); ok(e.Opts.ok(p, 'M') && e.Opts.ok(p, 'L') && e.Opts.ok(p, 'XL'), 'others selectable');
  eq(p.stock, null, 'product-level stock no longer hides the options');
});

await t('all options sold out marks the product sold out', async () => {
  const p = prod();
  const e = env([p], [[V(1, { Size: 'S' }, 100, { stock: 0 }), V(2, { Size: 'M' }, 100, { stock: 0 })]]);
  await e.V.ensure(['p1']); eq(p.stock, 0);
});

await t('duplicate labels are made unique and the cart separator is stripped', async () => {
  const p = prod();
  const e = env([p], [[V(1, { Colour: 'Red~x' }, 100), V(2, { Colour: 'Red x' }, 100)]]);
  await e.V.ensure(['p1']);
  eq(new Set(p.sizes).size, 2, 'unique'); ok(p.sizes.every((l) => l.indexOf('~') < 0), 'no ~ in any label');
});

await t('only active variants of the requested products are read, each product once, with no writes', async () => {
  const p = prod();
  const e = env([p], [[V(1, { Size: 'M' }, 100)]]);
  await e.V.ensure(['p1', 'p1']); await e.V.ensure(['p1']);
  eq(e.calls.length, 1, 'asked once');
  ok(/product_variants\?select=/.test(e.calls[0].url) && /active=eq\.true/.test(e.calls[0].url) && /product_id=in\.\(p1\)/.test(e.calls[0].url), 'filtered read');
  ok(e.calls.every((c) => c.m === 'GET'), 'GET only');
  ok(!/cost|private/i.test(e.calls[0].url), 'no private columns requested');
});

await t('a product without variants is left exactly as it was', async () => {
  const p = prod(); p.sizes = ['A', 'B']; p.stocks = { A: 1 };
  const e = env([p], [[]]);
  eq(await e.V.ensure(['p1']), false);
  eq(p.sizes, ['A', 'B']); eq(p.price, 9999); ok(!p.vid, 'no variant fields');
});

await t('after the product list is reloaded the variant data is re-applied from cache', async () => {
  const list = [prod()];
  const e = env(list, [[V(1, { Size: 'M' }, 5000), V(2, { Size: 'L' }, 6500)]]);
  await e.V.ensure(['p1']);
  list[0] = prod();                       // S.load() replaced the product objects
  ok(!list[0].vid, 'fresh object has no variants'); e.V.apply();
  eq(list[0].vid, { M: 'v1', L: 'v2' }); eq(list[0].price, 5000);
});

await t('a failed load REJECTS (so checkout can stop), changes nothing and can be retried', async () => {
  const p = prod();
  const e = env([p], [new Error('Failed to fetch'), [V(1, { Size: 'M' }, 100)]]);
  let err = null; try { await e.V.ensure(['p1']); } catch (x) { err = x; }
  ok(err && /Failed to fetch/.test(err.message), 'ensure rejected'); eq(p.vid, undefined); ok(e.errs.length === 1, 'reported');
  eq(await e.V.ensure(['p1']), true, 'retry works'); eq(p.vid, { M: 'v1' });
});

await t('a successful EMPTY answer resolves false (legacy product), not a failure, and is not asked again', async () => {
  const p = prod();
  const e = env([p], [[]]);
  eq(await e.V.ensure(['p1']), false); eq(p.vid, undefined); eq(p.vloaded, undefined); eq(e.V.has('p1'), false);
  eq(await e.V.ensure(['p1']), false); eq(e.calls.length, 1, 'asked once');
});
await t('a second caller during a request waits for it, and sees its failure', async () => {
  const p = prod(); let rej; const e = env([p], []);
  e.ctx.Supa.q = (url) => { e.calls.push({ url }); return new Promise((_, r) => { rej = r; }); };
  const a = e.V.ensure(['p1']).then(() => 'ok', () => 'failed'), b = e.V.ensure(['p1']).then(() => 'ok', () => 'failed');
  await tick(); rej(new Error('Failed to fetch'));
  eq([await a, await b], ['failed', 'failed']); eq(e.calls.length, 1, 'one request');
  e.ctx.Supa.q = () => Promise.resolve([V(1, { Size: 'M' }, 100)]);
  eq(await e.V.ensure(['p1']), true, 'a later retry works');
});

await t('product page price: From the lowest while no option is chosen, then the chosen option (with was-price)', async () => {
  const p = prod(); const el = { innerHTML: '' };
  const e = env([p], [[V(1, { Size: 'M' }, 5000, { sale_price: 4000 }), V(2, { Size: 'L' }, 6500)]]);
  e.ctx.document.querySelector = () => el;
  await e.V.ensure(['p1']);
  e.V.paint(); ok(/^From /.test(el.innerHTML), 'from price');
  e.ctx.Shop.size = () => 'M'; e.V.paint(); eq(el.innerHTML, '₦4000 <s>₦5000</s>');
  e.ctx.Shop.size = () => 'L'; e.V.paint(); eq(el.innerHTML, '₦6500');
});

if (failed) { console.error(failed + ' variants test(s) failed'); process.exit(1); }
console.log('variants tests passed: ' + passed);
