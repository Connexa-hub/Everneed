// QA-01 smoke run: loads the assembled website in Chromium at 360 px with every Supabase call stubbed.
//
//   node tools/qa/smoke.mjs --site <dir>            run, compare with tools/qa/baseline.json
//   node tools/qa/smoke.mjs --site <dir> --update-baseline
//   add --require-axe in CI so a missing axe-core is a failure, not a skip
//
// <dir> is the web/ folder after the Pages copy step (see .github/workflows/web-checks.yml).
// Nothing here talks to a real Supabase project; any request to the production ref fails the run.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { routeFixtureDecision } from './route-fixtures.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const SITE = resolve(opt('--site', 'web'));
const OUT = resolve(opt('--out', join(here, 'out')));
const BASELINE = join(here, 'baseline.json');
const WIDTH = 360; // primary width: touch-target and axe baselines are kept for this one only
// QA-04 viewport matrix. Fixed sizes on purpose: with isMobile, window.innerWidth grows to fit overflowing content.
// Extra widths check overflow, page errors, boot overlay and shell only; their results are named <route>@<width>.
const MATRIX = { 360: { h: 780, mobile: true }, 412: { h: 915, mobile: true }, 768: { h: 1024, mobile: true }, 1280: { h: 800, mobile: false } };
const WIDTHS = opt('--widths', '360,412,768,1280').split(',').map(Number);
for (const w of WIDTHS) if (!MATRIX[w]) { console.error('unknown width ' + w + '; use ' + Object.keys(MATRIX).join(',')); process.exit(2); }
const PROD_REF = 'zpgasfweaixwsktlueje';
const require = createRequire(import.meta.url);

let chromium;
for (const m of ['playwright', 'playwright-core']) { try { ({ chromium } = require(m)); break; } catch {} }
if (!chromium) { console.error('FAIL no playwright or playwright-core available'); process.exit(2); }
let axeSource = null;
try { axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch {}
if (!axeSource && flag('--require-axe')) { console.error('FAIL axe-core is required (--require-axe) but not installed'); process.exit(2); }

// Fixture for the admin disputes page (the real CX-01 staging dispute, read-only). Answers GET /rest/v1/<table> on the routes that carry it.
const DISPUTE_FIXTURE = {
  disputes: [{ id: '4d095dbf-de88-4f41-b73e-ba82dfaa1be9', order_id: '10032bae-47e7-4901-91ec-305d57d39db2', seller_order_id: '3470710b-67ff-452d-8d95-1255334e17d7',
    opened_by: 'b1eb7804-30d2-4aaf-b580-688cd8a77b2c', reason: 'CX-01 QA dispute fixture: damaged item reported at hub', status: 'open',
    created_at: '2026-11-27T12:31:01.636216+00:00', resolved_at: null, resolution: null, resolved_by: null }],
  seller_orders: [{ id: '3470710b-67ff-452d-8d95-1255334e17d7', store_id: '382b0000-0000-4000-8000-000000000001', status: 'issue', subtotal: 30000 }],
  stores: [{ id: '382b0000-0000-4000-8000-000000000001', name: 'Shopflow' }],
  profiles: [{ id: 'b1eb7804-30d2-4aaf-b580-688cd8a77b2c', name: 'QA Customer', email: 'qa-customer@everneed.test', phone: null }],
  orders: [{ id: '10032bae-47e7-4901-91ec-305d57d39db2', ref: null, total: 31000, status: 'preparing', payment_status: 'partially_refunded' }],
  refunds: [{ id: 'r1', amount: 1000, status: 'processed', reason: 'CX01 staging simulated refund test', created_at: '2026-11-27T12:37:23Z' }],
  conversations: [],
  audit_log: [],
};

// Fixture for the admin orders monitor (WEB-AD08, #80): invented QA rows, read-only. Only GET /rest/v1/<table> is answered from it.
const BUYER = '00000000-0000-4000-8000-0000000000d1';
const ORDER_ROWS = [
  { id: 'EN-QA-0001', user_id: BUYER, total: 5000, currency: 'NGN', pm: 'bank_transfer', status: 'payment_reported', payment_status: 'payment_reported', at: 1796000000000, ref: 'QA-TRANSFER-REF', payment_note: 'QA note', route: 'hub', delivery_fee: 500, discount: 0, paid_at: null, received_at: null },
  { id: 'EN-QA-0002', user_id: BUYER, total: 12000, currency: 'NGN', pm: 'card', status: 'awaiting_payment', payment_status: 'awaiting_payment', at: 1795990000000 },
  { id: 'EN-QA-0003', user_id: BUYER, total: 8000, currency: 'NGN', pm: 'card', status: 'paid', payment_status: 'paid', at: 1795980000000 },
  { id: 'EN-QA-0004', user_id: BUYER, total: 3000, currency: 'NGN', pm: 'bank_transfer', status: 'cancelled', payment_status: 'awaiting_transfer', at: 1795970000000 },
  { id: 'EN-QA-0005', user_id: BUYER, total: 9000, currency: 'NGN', pm: 'card', status: 'disputed', payment_status: 'paid', at: 1795960000000 },
];
const ORDERS_FIXTURE = {
  orders: ORDER_ROWS,
  profiles: [{ id: BUYER, name: 'QA Buyer', email: 'qa-buyer@everneed.test' }],
  seller_orders: [{ id: 'so-qa-1', store_id: '00000000-0000-4000-8000-0000000000c1', status: 'pending', subtotal: 4500, released: true, accept_by: '2026-12-06T00:00:00Z', created_at: '2026-11-30T10:00:00Z' }],
  stores: [{ id: '00000000-0000-4000-8000-0000000000c1', name: 'QA Store' }],
  deliveries: [{ id: 'd-qa-1', mode: 'hub', status: 'pending' }],
};

// Public routes from the router in web/assets/js/core.js, plus the not-found screen.
const ROUTES = [
  { path: '/', name: 'home' },
  { path: '/about', name: 'about' },
  { path: '/how-it-works', name: 'how-it-works' },
  { path: '/sell', name: 'sell' },
  { path: '/help', name: 'help' },
  { path: '/shop', name: 'shop' }, // WEB-M10 app handoff page: lazy-loaded, so networkidle waits for it; its copy changes once the app is published
  { path: '/sign-in', name: 'sign-in' },
  { path: '/create-account', name: 'create-account' },
  { path: '/no-such-page', name: 'not-found', expectText: 'Page not found' },
  // Signed-in shells. `as` picks the stubbed session (see SESSIONS); every Supabase call is still stubbed.
  { path: '/admin', name: 'admin-home', as: 'admin' },
  { path: '/admin/hub', name: 'admin-hub', as: 'admin' },
  { path: '/admin/disputes', name: 'admin-disputes-empty', as: 'admin' },
  { path: '/admin/disputes', name: 'admin-disputes', as: 'admin', stub: DISPUTE_FIXTURE },
  { path: '/admin/disputes/4d095dbf-de88-4f41-b73e-ba82dfaa1be9', name: 'admin-dispute-case', as: 'admin', stub: DISPUTE_FIXTURE },
  // Orders monitor states. `hang` never answers the table (loading state), `fail` answers it with a 500 (error state), no stub gives [] (empty state).
  { path: '/admin/orders', name: 'admin-orders-loading', as: 'admin', hang: ['orders'] },
  { path: '/admin/orders', name: 'admin-orders-empty', as: 'admin', expect: 'No orders yet' },
  { path: '/admin/orders', name: 'admin-orders', as: 'admin', stub: ORDERS_FIXTURE, expect: 'EN-QA-0001' },
  { path: '/admin/orders', name: 'admin-orders-error', as: 'admin', fail: ['orders'], expect: 'could not load' },
  { path: '/admin/orders/EN-QA-0001', name: 'admin-order-detail', as: 'admin', stub: ORDERS_FIXTURE, expect: 'Confirm payment received' },
  { path: '/portal', name: 'seller-home', as: 'seller' },
  { path: '/portal/products', name: 'seller-products', as: 'seller' },
  { path: '/portal/orders', name: 'seller-orders', as: 'seller' },
];

// chat.js loads supabase-js from jsDelivr for realtime. Offline it would show the boot "couldn't load" overlay, so a stand-in is served
// whose every call returns another stand-in. Realtime itself is therefore NOT exercised by this smoke run.
const REALTIME_STANDIN = 'window.supabase={createClient:function(){function c(){var f=function(){return c()};return new Proxy(f,{get:function(t,k){return k==="then"?undefined:c()},apply:function(){return c()}})}return c()}};';
// Stubbed signed-in sessions. The key is the website's session key from shared/supa.js (no window.EV_SESSION_KEY on the website).
// The token is not a real JWT and never reaches a server: every Supabase request is answered here.
const SESSION_KEY = 'en_web_sess';
const SESSIONS = {
  admin: { uid: '00000000-0000-4000-8000-0000000000a1', profile: { role: 'admin', full_name: 'QA Admin' } },
  seller: { uid: '00000000-0000-4000-8000-0000000000b1', profile: { role: 'merchant', full_name: 'QA Seller' },
    // An approved, live store, so the real seller shell renders instead of the "become a seller" setup.
    store: { id: '00000000-0000-4000-8000-0000000000c1', owner_id: '00000000-0000-4000-8000-0000000000b1', name: 'QA Store', slug: 'qa-store', status: 'approved', activation_status: 'live', country: 'NG', currency: 'NGN' } },
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let f = join(SITE, url);
  if (!f.startsWith(SITE) || !existsSync(f) || statSync(f).isDirectory()) f = join(SITE, 'index.html'); // _redirects: /* /index.html 200
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : { routes: {} };
mkdirSync(OUT, { recursive: true });
// CI uses the runner's installed Chrome (QA_CHROMIUM_CHANNEL=chrome); locally the bundled Chromium is used.
const browser = await chromium.launch(process.env.QA_CHROMIUM_CHANNEL ? { channel: process.env.QA_CHROMIUM_CHANNEL } : {});
const results = [];
let failures = 0;
const fail = (r, msg) => { r.problems.push(msg); failures++; };

const ONLY = opt('--only', null); // comma-separated route names: run just those (local debugging)
if (ONLY && flag('--update-baseline')) { console.error('refusing --update-baseline together with --only: it would drop the other routes from the baseline'); process.exit(2); }
const PLAN = ROUTES.filter((x) => !ONLY || ONLY.split(',').includes(x.name)).flatMap((route) => WIDTHS.map((w) => ({ route, w })));
for (const { route, w: VW } of PLAN) {
  const primary = VW === WIDTH;
  const ctx = await browser.newContext({ viewport: { width: VW, height: MATRIX[VW].h }, deviceScaleFactor: 1, isMobile: MATRIX[VW].mobile, hasTouch: MATRIX[VW].mobile });
  const sess = route.as ? SESSIONS[route.as] : null;
  if (sess) await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, [SESSION_KEY, { access_token: 'qa.stub.token', refresh_token: 'qa-stub-refresh', expires_at: Date.now() + 3600e3, uid: sess.uid }]);
  const page = await ctx.newPage();
  const r = { name: primary ? route.name : route.name + '@' + VW, width: VW, path: route.path, problems: [], notes: [], external: new Set(), touchSmall: 0, axe: null };
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e.message || e)));
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
  await page.route('**/*', (rt) => {
    const u = new URL(rt.request().url());
    if (u.origin === ORIGIN) return rt.continue();
    r.external.add(u.host);
    if (u.host.includes(PROD_REF)) { fail(r, 'request reached the PRODUCTION Supabase project: ' + u.pathname); return rt.abort(); }
    if (u.host === 'cdn.jsdelivr.net' && /\/@supabase\/supabase-js@/.test(u.pathname)) return rt.fulfill({ status: 200, contentType: 'text/javascript', body: REALTIME_STANDIN });
    if (u.host.endsWith('.supabase.co')) {
      if (sess && u.pathname.endsWith('/rest/v1/profiles') && u.searchParams.get('id') === 'eq.' + sess.uid) return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: sess.uid, ...sess.profile }]) });
      if (sess && sess.store && u.pathname.endsWith('/rest/v1/stores') && u.searchParams.get('owner_id') === 'eq.' + sess.uid) return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([sess.store]) });
      if (u.pathname.endsWith('/rpc/my_access')) return rt.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Could not find the function public.my_access' }) }); // not on staging yet
      // Read-only guard: a smoke run must never write. Any non-GET REST call that is not a read-style RPC, and any RPC that sounds like a write, fails the run.
      const method = rt.request().method();
      if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS' && /\/rest\/v1\//.test(u.pathname) && (!/\/rpc\//.test(u.pathname) || /\/rpc\/[a-z_]*(confirm|cancel|refund|resolve|suspend|approve|reject|review|dispatch|release)[a-z_]*$/.test(u.pathname))) {
        fail(r, 'WRITE attempted during the smoke run: ' + method + ' ' + u.pathname);
        return rt.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ message: 'QA smoke is read-only' }) });
      }
      const tbl = (u.pathname.match(/\/rest\/v1\/([a-z_]+)$/) || [])[1];
      if (route.hang && tbl && route.hang.includes(tbl)) return; // never answered: the page stays in its loading state
      if (route.fail && tbl && route.fail.includes(tbl)) return rt.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'QA stub: forced failure' }) });
      // Optional per-route fixture rows: route.stub = { <table>: [rows] } answers GET /rest/v1/<table> (never writes anywhere).
      const table = (u.pathname.match(/\/rest\/v1\/([a-z_]+)$/) || [])[1];
      const fixture = routeFixtureDecision(rt.request().method(), route.stub, table);
      if (fixture) return rt.fulfill({ status: fixture.status, contentType: 'application/json', body: JSON.stringify(fixture.body) });
      const body = u.pathname.includes('/rest/v1/rpc/') ? 'null' : u.pathname.includes('/rest/v1/') ? '[]' : '{}';
      return rt.fulfill({ status: u.pathname.includes('/auth/v1/') ? 400 : 200, contentType: 'application/json', body });
    }
    return rt.abort();
  });
  try {
    if (route.hang) { await page.goto(ORIGIN + route.path, { waitUntil: 'domcontentloaded', timeout: 30000 }); await page.waitForTimeout(1800); }
    else { await page.goto(ORIGIN + route.path, { waitUntil: 'networkidle', timeout: 30000 }); await page.waitForTimeout(400); }
  } catch (e) { fail(r, 'navigation failed: ' + e.message); }

  const m = await page.evaluate(() => {
    const root = document.getElementById('root');
    const vis = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const small = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab]')]
      .filter(vis).filter((el) => { const b = el.getBoundingClientRect(); return b.width < 44 || b.height < 44; })
      .map((el) => { const b = el.getBoundingClientRect(); const sel = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''); return { sel, cls: typeof el.className === 'string' ? el.className.trim() : '', w: Math.round(b.width), h: Math.round(b.height), text: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.value || '').trim().slice(0, 30), type: el.getAttribute('type') || '' }; });
    return { rootText: root ? root.innerText.trim().length : -1, text: document.body.innerText.slice(0, 4000), shellTabs: !!document.querySelector('.ax-tabs, .ax-rail'), scrollW: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), small: small.map((x) => x.sel), smallDetail: small };
  });
  if (sess) {
    // The stubbed session must actually be in effect: a redirect (to sign-in or the account page) or the no-store setup screen means it was not.
    const finalPath = new URL(page.url()).pathname.replace(/\/+$/, '') || '/';
    if (finalPath !== route.path) fail(r, 'signed-in route ended at ' + finalPath + ' instead of ' + route.path + ' (session stub not accepted?)');
    if (!m.shellTabs && !route.hang) fail(r, 'app shell not rendered (no .ax-tabs or .ax-rail): the stubbed ' + route.as + ' session or store was not accepted');
    if (sess.store && /Would you like to become a seller/.test(m.text)) fail(r, 'seller stub not recognised: the "become a seller" setup screen was shown');
  }
  if (route.expect && !m.text.includes(route.expect)) fail(r, 'expected "' + route.expect + '" on screen (state not reached)');
  if (pageErrors.length) fail(r, 'uncaught page errors: ' + pageErrors.slice(0, 3).join(' | '));
  if (consoleErrors.length) fail(r, 'console errors: ' + consoleErrors.slice(0, 3).join(' | '));
  if (route.hang && m.rootText < 20) r.notes.push('loading state paints nothing at all: no shell, spinner or skeleton while the request is pending (router-wide: /admin/sellers and /admin/hub behave the same)');
  if (m.rootText < 20 && !route.hang) fail(r, 'page rendered almost nothing (root text ' + m.rootText + ' chars)');
  if (route.expectText ? !m.text.includes(route.expectText) : /Something went wrong/.test(m.text)) fail(r, route.expectText ? 'expected "' + route.expectText + '" on screen' : 'error screen shown ("Something went wrong")');
  if (/couldn[’']t load this page/i.test(m.text)) fail(r, 'boot diagnostics overlay shown ("Everneed couldn’t load this page"): ' + (m.text.match(/\[load\][^\n]*\n?[^\n]*/) || [''])[0].slice(0, 160));
  if (m.scrollW > VW + 1) fail(r, 'horizontal overflow at ' + VW + ' px: content is ' + m.scrollW + ' px wide');
  r.touchSmall = m.small.length;
  if (primary) r.touchDetail = m.smallDetail;
  r.touchSample = [...new Set(m.small)].slice(0, 6);

  if (axeSource && primary) {
    await page.addScriptTag({ content: axeSource });
    const a = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] }, resultTypes: ['violations'] }).then((x) => x.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }))));
    r.axe = Object.fromEntries(a.map((v) => [v.id, v.nodes]));
    r.axeImpact = Object.fromEntries(a.map((v) => [v.id, v.impact]));
  }
  await page.screenshot({ path: join(OUT, route.name + '-' + VW + '.png'), fullPage: true });
  await ctx.close();
  results.push(r);
}
await browser.close();
server.close();

if (flag('--update-baseline')) {
  const next = { note: 'QA-01 baseline: counts of KNOWN touch-target and axe issues per route. The run fails only when a count goes UP. Lower the numbers as issues are fixed.', routes: {} };
  for (const r of results.filter((x) => x.width === WIDTH)) next.routes[r.name] = { touchSmall: r.touchSmall, ...(r.axe ? { axe: r.axe } : {}) };
  writeFileSync(BASELINE, JSON.stringify(next, null, 2) + '\n');
  console.log('baseline written to ' + BASELINE);
} else {
  for (const r of results.filter((x) => x.width === WIDTH)) {
    const b = baseline.routes[r.name];
    if (!b) r.notes.push('no baseline for this route (run with --update-baseline)');
    else {
      if (r.touchSmall > b.touchSmall) fail(r, 'touch targets under 44 px went up: ' + b.touchSmall + ' -> ' + r.touchSmall + ' (e.g. ' + r.touchSample.join(', ') + ')');
      if (r.axe) {
        if (!b.axe) r.notes.push('axe baseline missing: ' + JSON.stringify(r.axe));
        else for (const [id, n] of Object.entries(r.axe)) if (n > (b.axe[id] || 0)) fail(r, 'axe ' + id + ' (' + r.axeImpact[id] + '): ' + (b.axe[id] || 0) + ' -> ' + n + ' elements');
      }
    }
  }
}

for (const r of results) {
  console.log((r.problems.length ? 'FAIL ' : 'PASS ') + r.name.padEnd(15) + ' touch<44px: ' + String(r.touchSmall).padStart(3) + (r.axe ? '  axe rules: ' + Object.keys(r.axe).length : '') + (r.external.size ? '  external: ' + [...r.external].join(',') : ''));
  for (const p of r.problems) console.log('     - ' + p);
  for (const n of r.notes) console.log('     . ' + n);
}
if (!axeSource) console.log('NOTE axe-core not installed: accessibility rules were NOT checked in this run.');
writeFileSync(join(OUT, 'report.json'), JSON.stringify(results.map((r) => ({ ...r, external: [...r.external] })), null, 2));
console.log(failures ? failures + ' problem(s)' : 'smoke run clean');
process.exit(failures ? 1 : 0);
