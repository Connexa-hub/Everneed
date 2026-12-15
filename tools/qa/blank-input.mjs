// QA blank-input E2E: for every form we can reach, submit it EMPTY and then with WHITESPACE ONLY, in a real Chromium at 360 px,
// with every Supabase call stubbed and RECORDED. Nothing here talks to a real project.
//
//   node tools/qa/blank-input.mjs --site web            run all cases
//   node tools/qa/blank-input.mjs --site web --only sign-in,create-account
//   add --strict to fail on silent forms too (a blank submit that gives the person no visible feedback)
//
// Hard failures (exit 1): a blank or whitespace-only submit sends a write or an auth request to the server; an uncaught page error;
// a blank screen afterwards; any request to the production Supabase ref.
// Soft findings (listed, exit 0 unless --strict): the form accepted the click and showed nothing (no message, no invalid field, no disabled button).
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const SITE = resolve(opt('--site', 'web'));
const OUT = resolve(opt('--out', join(here, 'out')));
const PROD_REF = 'zpgasfweaixwsktlueje';
const require = createRequire(import.meta.url);
let chromium;
for (const m of ['playwright', 'playwright-core']) { try { ({ chromium } = require(m)); break; } catch {} }
if (!chromium) { console.error('FAIL no playwright or playwright-core available'); process.exit(2); }

const REALTIME_STANDIN = 'window.supabase={createClient:function(){function c(){var f=function(){return c()};return new Proxy(f,{get:function(t,k){return k==="then"?undefined:c()},apply:function(){return c()}})}return c()}};';
const SESSION_KEY = 'en_web_sess';
const SESSIONS = {
  buyer: { uid: '00000000-0000-4000-8000-0000000000d1', profile: { role: 'customer', full_name: 'QA Buyer' } },
  admin: { uid: '00000000-0000-4000-8000-0000000000a1', profile: { role: 'admin', full_name: 'QA Admin' } },
  seller: { uid: '00000000-0000-4000-8000-0000000000b1', profile: { role: 'merchant', full_name: 'QA Seller' },
    store: { id: '00000000-0000-4000-8000-0000000000c1', owner_id: '00000000-0000-4000-8000-0000000000b1', name: 'QA Store', slug: 'qa-store', status: 'approved', activation_status: 'live', country: 'NG', currency: 'NGN' } },
};

// Every case is a page where a person types something. `opens` are buttons or links to click first to reveal the form (matched by visible text).
const fillVisible = async (page, vals) => { const els = await page.locator(TEXTY).all(); let k = 0; for (const el of els) { if (!(await el.isVisible().catch(() => false))) continue; const v = vals[k++]; if (v == null) break; await el.fill(v, { timeout: 1500 }).catch(() => {}); } };
const clickText = async (page, re) => { const b = page.locator('button, a, [role=button]').filter({ hasText: re }).filter({ visible: true }).first(); if (await b.count()) await b.click({ timeout: 2000 }); await page.waitForTimeout(600); };
const advance = async (page) => {
  for (const el of await page.locator(TEXTY).all()) {
    if (!(await el.isVisible().catch(() => false))) continue;
    const type = ((await el.getAttribute('type')) || 'text').toLowerCase(), ph = ((await el.getAttribute('placeholder')) || '') + ((await el.getAttribute('name')) || '') + ((await el.getAttribute('autocomplete')) || '');
    const v = type === 'email' || /email/i.test(ph) ? 'qa-blank@everneed.test' : type === 'password' ? 'Passw0rd!xQA' : type === 'tel' || /phone/i.test(ph) ? '08012345678' : type === 'date' ? '1990-01-01' : type === 'number' ? '5' : /otp|code|token/i.test(ph) ? '123456' : 'QA Test';
    await el.fill(v, { timeout: 1500 }).catch(() => {});
  }
  const btn = page.locator('button').filter({ visible: true }).filter({ hasText: /^\s*(continue|next|sign in|create|verify|save|send)/i }).first();
  if (await btn.count()) await btn.click({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(600);
};
const after = (n) => async (page) => { for (let i = 0; i < n; i++) await advance(page); };
// Multi-step auth flows: arm the QA stub's own 400 on every auth call, so reaching a later step only needs a valid-looking value, never a real account.
const CASES = [
  { name: 'sign-in', path: '/sign-in' },
  { name: 'create-account', path: '/create-account' },
  { name: 'forgot-password', path: '/sign-in', opens: [/forgot/i] },
  ...[1, 2, 3, 4].map((n) => ({ name: 'sign-in-step-' + (n + 1), path: '/sign-in', pre: after(n) })),
  ...[1, 2, 3, 4].map((n) => ({ name: 'create-account-step-' + (n + 1), path: '/create-account', pre: after(n) })),
  { name: 'help-newsletter', path: '/help' },
  { name: 'seller-apply', path: '/sell' },
  { name: 'become-seller-setup', path: '/portal', as: 'buyer', opens: [/yes, i want/i] },
  { name: 'seller-products', path: '/portal/products', as: 'seller' },
  { name: 'seller-add-product', path: '/portal/products', as: 'seller', opens: [/add product|new product|^add$|\+ add|create product/i] },
  { name: 'seller-orders', path: '/portal/orders', as: 'seller' },
  { name: 'seller-settings', path: '/portal/settings', as: 'seller' },
  { name: 'seller-inbox', path: '/portal/inbox', as: 'seller' },
  { name: 'seller-earnings', path: '/portal/earnings', as: 'seller' },
  { name: 'seller-team', path: '/portal/team', as: 'seller' },
  { name: 'admin-home', path: '/admin', as: 'admin' },
  { name: 'admin-orders', path: '/admin/orders', as: 'admin' },
  { name: 'admin-disputes', path: '/admin/disputes', as: 'admin' },
  { name: 'admin-hub', path: '/admin/hub', as: 'admin' },
  { name: 'admin-sellers', path: '/admin/sellers', as: 'admin' },
  { name: 'admin-settings', path: '/admin/settings', as: 'admin' },
  { name: 'help', path: '/help' },
];

// Buttons that are submit-like. Destructive or navigation-only words are left out on purpose (sign out, delete, cancel, close, back).
const SUBMIT = /^\s*(save|submit|send|create|continue|next|sign in|log in|login|publish|add|post|apply|update|confirm|verify|reset|register|request|get started|start|finish|done|set password|search|join|yes, i want)\b/i;
const DANGER = /(add an option|live chat|support chat|sign out|log out|delete|remove|cancel|close|back|dismiss|decline|reject|suspend|refund|confirm payment)/i;
const TEXTY = 'input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file]):not([type=button]):not([type=submit]):not([type=range]):not([type=color]), textarea';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let f = join(SITE, url);
  if (!f.startsWith(SITE) || !existsSync(f) || statSync(f).isDirectory()) f = join(SITE, 'index.html');
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch(process.env.QA_CHROMIUM_CHANNEL ? { channel: process.env.QA_CHROMIUM_CHANNEL } : {});
mkdirSync(OUT, { recursive: true });

// A request counts as "reaching the server with intent" when it writes, sends credentials or a code, or calls a function.
const isWrite = (method, u) => {
  if (!/\.supabase\.co$/.test(u.host)) return false;
  const read = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
  if (u.pathname.includes('/auth/v1/')) return !read && !/\/auth\/v1\/logout$/.test(u.pathname);
  if (u.pathname.includes('/functions/v1/')) return true;
  if (u.pathname.includes('/storage/v1/')) return !read;
  if (u.pathname.includes('/rest/v1/')) return !read && !/\/rpc\/(my_access|get_|list_|can_)/.test(u.pathname);
  return false;
};

async function openCase(c) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const sess = c.as ? SESSIONS[c.as] : null;
  if (sess) await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, [SESSION_KEY, { access_token: 'qa.stub.token', refresh_token: 'qa-stub-refresh', expires_at: Date.now() + 3600e3, uid: sess.uid }]);
  const page = await ctx.newPage();
  const rec = { writes: [], errors: [], prod: [], armed: false };
  page.on('pageerror', (e) => rec.errors.push(String(e.message || e)));
  await page.route('**/*', (rt) => {
    const req = rt.request(), u = new URL(req.url()), method = req.method();
    if (u.origin === ORIGIN) return rt.continue();
    if (u.host.includes(PROD_REF)) { rec.prod.push(u.pathname); return rt.abort(); }
    if (u.host === 'cdn.jsdelivr.net' && /\/@supabase\/supabase-js@/.test(u.pathname)) return rt.fulfill({ status: 200, contentType: 'text/javascript', body: REALTIME_STANDIN });
    if (u.host.endsWith('.supabase.co')) {
      if (rec.armed && isWrite(method, u)) { rec.writes.push(method + ' ' + u.pathname); return rt.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'QA stub: write refused', error_description: 'QA stub' }) }); }
      if (sess && u.pathname.endsWith('/rest/v1/profiles') && u.searchParams.get('id') === 'eq.' + sess.uid) return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: sess.uid, ...sess.profile }]) });
      if (sess && sess.store && u.pathname.endsWith('/rest/v1/stores') && u.searchParams.get('owner_id') === 'eq.' + sess.uid) return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([sess.store]) });
      if (u.pathname.endsWith('/rpc/my_access')) return rt.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Could not find the function public.my_access' }) });
      const body = u.pathname.includes('/rest/v1/rpc/') ? 'null' : u.pathname.includes('/rest/v1/') ? '[]' : '{}';
      return rt.fulfill({ status: u.pathname.includes('/auth/v1/') ? 400 : 200, contentType: 'application/json', body });
    }
    return rt.fulfill({ status: 204, body: '' });
  });
  await page.goto(ORIGIN + c.path, { waitUntil: 'load' }).catch(() => {});
  await page.waitForTimeout(900);
  for (const re of c.opens || []) {
    const b = page.locator('button, a, [role=button]').filter({ hasText: re }).first();
    if (await b.count()) { await b.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); }
  }
  if (c.pre) { await c.pre(page).catch(() => {}); await page.waitForTimeout(500); }
  return { ctx, page, rec };
}

// Visible submit-like controls on the current screen. `i` is the index among ALL visible buttons, so a reload finds the same one.
const listSubmits = (page) => page.evaluate(({ submit, danger }) => {
  const S = new RegExp(submit.s, submit.f), D = new RegExp(danger.s, danger.f);
  const vis = (e) => { const r = e.getBoundingClientRect(), st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none'; };
  return [...document.querySelectorAll('button, [role=button], input[type=submit]')].filter(vis).map((e, i) => ({ i, t: (e.innerText || e.value || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60), isSubmit: e.getAttribute('type') === 'submit' }))
    .filter((x) => x.t && !D.test(x.t) && (S.test(x.t) || x.isSubmit));
}, { submit: { s: SUBMIT.source, f: SUBMIT.flags }, danger: { s: DANGER.source, f: DANGER.flags } });

// A cheap fingerprint of what the person can see and which fields are marked, to tell whether a click changed anything.
const snapshot = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const msgs = [...document.querySelectorAll('[role=alert], [aria-live], .err, .error, .msg, .toast, .help, .hint, .field-error, [class*=error], [class*=toast], [class*=invalid]')].filter(vis).map((e) => (e.innerText || '').trim()).filter(Boolean);
  const bad = [...document.querySelectorAll('input, textarea, select')].filter((e) => e.getAttribute('aria-invalid') === 'true' || (e.willValidate && !e.checkValidity() && vis(e)) || /invalid|error/.test(e.className)).length;
  const dis = [...document.querySelectorAll('button')].filter((e) => e.disabled && vis(e)).length;
  return { msgs: msgs.join('|'), bad, dis, text: document.body.innerText.length, url: location.pathname + location.hash, scroll: Math.round(window.scrollY), active: (document.activeElement && document.activeElement.tagName) || '', focusInvalid: !!(document.activeElement && document.activeElement.matches && document.activeElement.matches(':invalid')) };
});

if (flag("--list")) { for (const c of CASES) { const p = await openCase(c); await p.page.waitForTimeout(1200); const t = await p.page.evaluate(() => ({ btn: [...document.querySelectorAll("button,[role=button],a.btn")].map((e) => (e.innerText||"").trim().replace(/\s+/g," ").slice(0,28)).filter(Boolean).slice(0,14), inputs: document.querySelectorAll("input,textarea,select").length, path: location.pathname + location.hash })); console.log(c.name, JSON.stringify(t)); await p.ctx.close(); } await browser.close(); server.close(); process.exit(0); }
const ONLY = opt('--only', null);
const plan = CASES.filter((c) => !ONLY || ONLY.split(',').includes(c.name));
const results = [];
let hard = 0, soft = 0;
for (const c of plan) {
  const probe = await openCase(c);
  const subs = await listSubmits(probe.page);
  let fields = 0; for (const el of await probe.page.locator(TEXTY).all()) if (await el.isVisible().catch(() => false)) fields++;
  await probe.ctx.close();
  const row = { name: c.name, path: c.path, fields, controls: subs.map((s) => s.t), attempts: [] };
  if (!fields) { row.note = 'no visible text fields on this screen (review or confirm step: nothing to leave blank)'; results.push(row); continue; }
  if (!subs.length) { row.note = fields ? 'text fields but no submit-like control found' : 'no form on this screen (nothing to submit)'; results.push(row); continue; }
  for (const s of subs) for (const mode of ['empty', 'whitespace']) {
    const { ctx, page, rec } = await openCase(c);
    const list = await listSubmits(page);
    const target = list.find((x) => x.t === s.t);
    const a = { control: s.t, mode, writes: [], errors: [], feedback: false, problems: [] };
    if (!target) { a.problems.push('control not found on reload'); row.attempts.push(a); hard++; await ctx.close(); continue; }
    // Clear every visible text field first (a multi-step flow may have carried values over), then type whitespace in whitespace mode.
    for (const el of await page.locator(TEXTY).all()) {
      if (!(await el.isVisible().catch(() => false))) continue;
      const type = (await el.getAttribute('type')) || 'text';
      await el.fill(mode === 'whitespace' && !['email', 'number', 'tel', 'url', 'date'].includes(type) ? '   ' : '', { timeout: 1500 }).catch(() => {});
    }
    const before = await snapshot(page);
    rec.armed = true;
    await page.locator('button, [role=button], input[type=submit]').filter({ visible: true }).nth(target.i).click({ timeout: 2500 }).catch((e) => a.problems.push('click failed: ' + String(e.message).split('\n')[0]));
    await page.waitForTimeout(700);
    const after = await snapshot(page);
    a.writes = rec.writes; a.errors = rec.errors;
    a.shot = (!rec.writes.length) ? null : null;
    a.feedback = before.msgs !== after.msgs || after.bad > before.bad || after.dis > before.dis || before.url !== after.url || (before.active !== after.active && after.active === 'INPUT') || after.focusInvalid || Math.abs(after.scroll - before.scroll) > 40;
    if (rec.prod.length) a.problems.push('PRODUCTION request: ' + rec.prod[0]);
    if (rec.writes.length) a.problems.push('blank submit reached the server: ' + rec.writes.join(', '));
    if (rec.errors.length) a.problems.push('uncaught page error: ' + rec.errors[0]);
    if (after.text < 20) a.problems.push('screen went blank');
    if (!a.feedback || a.problems.length) { const f = `blank-${c.name}-${mode}-${a.control.replace(/\W+/g, '_').slice(0, 20)}.png`; await page.screenshot({ path: join(OUT, f) }).catch(() => {}); a.shot = f; }
    hard += a.problems.length;
    if (!a.feedback && !a.problems.length) soft++;
    row.attempts.push(a);
    await ctx.close();
  }
  results.push(row);
}
await browser.close(); server.close();

writeFileSync(join(OUT, 'blank-input.json'), JSON.stringify({ hard, soft, results }, null, 1));
for (const r of results) {
  if (!r.attempts.length) { console.log('SKIP    ' + r.name.padEnd(22) + ' ' + r.note); continue; }
  const bad = r.attempts.filter((a) => a.problems.length), silent = r.attempts.filter((a) => !a.problems.length && !a.feedback);
  console.log((bad.length ? 'FAIL    ' : silent.length ? 'SILENT  ' : 'PASS    ') + r.name.padEnd(22) + ' ' + r.attempts.length + ' attempts, controls: ' + [...new Set(r.controls)].join(' / '));
  for (const a of bad) console.log('     - [' + a.mode + '] "' + a.control + '": ' + a.problems.join('; '));
  for (const a of silent) console.log('     ~ [' + a.mode + '] "' + a.control + '": no visible feedback');
}
console.log(`blank-input: ${hard} hard problem(s), ${soft} silent attempt(s) across ${results.filter((r) => r.attempts.length).length} form screen(s)`);
process.exit(hard || (flag('--strict') && soft) ? 1 : 0);
