// Shopper-app viewport QA (root index.html): onboarding + Home at Hot 70 widths.
//   node tools/qa/app-viewport.mjs [--out <dir>] [--widths 360,390,412]
// Supabase is stubbed read-only (fixture rows for the populated Home, [] for the
// empty Home); no real project is contacted and any write attempt fails the run.
// Fails on: page/console errors, document horizontal overflow
// (scrollWidth > clientWidth), or the tab bar not being fixed and fully inside
// the viewport on Home. Rails (.store-rail/.chips/.bn) may scroll internally.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const ROOT = resolve(opt('--root', join(here, '..', '..')));
const OUT = resolve(opt('--out', join(here, 'out', 'app-viewport')));
const HEIGHTS = { 360: 780, 390: 844, 412: 915 };
const WIDTHS = opt('--widths', '360,390,412').split(',').map(Number);
for (const w of WIDTHS) if (!HEIGHTS[w]) { console.error('unknown width ' + w + '; use ' + Object.keys(HEIGHTS).join(',')); process.exit(2); }
const require = createRequire(import.meta.url);
let chromium;
for (const m of ['playwright', 'playwright-core']) { try { ({ chromium } = require(m)); break; } catch {} }
if (!chromium) { console.error('FAIL no playwright or playwright-core available (npm install first)'); process.exit(2); }

// QA-only fixture rows (never shipped as app data): two stores, discounted and
// full-price products, so deals/stores/hot-deals/store-names all render.
const img = (label, bg) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${bg}"/><text x="200" y="260" font-size="42" font-family="sans-serif" font-weight="bold" fill="#0b3d2e" text-anchor="middle">${label}</text></svg>`);
const STORES = [
  { id: 'qa-store-1', slug: 'qa-gadgets', name: 'QA Gadgets Lagos', tagline: '', about: '', logo_url: '', cover_url: '', country: 'NG', state: 'Lagos', city: 'Ikeja', is_official: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'qa-store-2', slug: 'qa-glow', name: 'QA Glow NG', tagline: '', about: '', logo_url: '', cover_url: '', country: 'NG', state: 'Lagos', city: 'Lekki', is_official: false, created_at: '2026-01-02T00:00:00Z' },
  { id: 'qa-store-3', slug: 'qa-home', name: 'QA HomeStyle', tagline: '', about: '', logo_url: '', cover_url: '', country: 'NG', state: 'Abuja', city: 'Wuse', is_official: false, created_at: '2026-01-03T00:00:00Z' },
];
const PRODUCTS = [
  { id: 'qa-p1', name: 'QA Wireless Earbuds Pro', col: 'Accessories', price: 21000, old: 30000, stock: 9, cty: ['NG'], img: img('Earbuds', '#e7f0ed'), descr: 'QA fixture', store_id: 'qa-store-1', status: 'published', at: Date.now() },
  { id: 'qa-p2', name: 'QA Shea Glow Cream 200ml', col: 'Skincare', price: 8500, old: 12000, stock: 14, cty: ['NG'], img: img('Glow', '#f4e9e1'), descr: 'QA fixture', store_id: 'qa-store-2', status: 'published', at: Date.now() },
  { id: 'qa-p3', name: 'QA Table Lamp', col: 'Electricals', price: 18500, old: 0, stock: 4, cty: ['NG'], img: img('Lamp', '#e8efed'), descr: 'QA fixture', store_id: 'qa-store-3', status: 'published', at: Date.now() },
  { id: 'qa-p4', name: 'QA Everyday Sneakers', col: 'Accessories', price: 32000, old: 40000, stock: 6, cty: ['NG'], img: img('Sneakers', '#e7f0ed'), descr: 'QA fixture', store_id: 'qa-store-1', status: 'published', at: Date.now() },
];
const FIXTURES = {
  populated: { products: PRODUCTS, banners: [], collections: [], settings: [], size_charts: [], product_ratings: [], auto_offers: [], public_stores: STORES, orders: [] },
  empty: { products: [], banners: [], collections: [], settings: [], size_charts: [], product_ratings: [], auto_offers: [], public_stores: [], orders: [] },
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' };
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let f = join(ROOT, url === '/' ? 'index.html' : url);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) f = join(ROOT, 'index.html');
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
// --file serves from disk instead (sandboxed browsers that cannot reach localhost).
const BASE = argv.includes('--file') ? 'file://' + join(ROOT, 'index.html') : ORIGIN + '/';

const launchOpts = {};
if (process.env.QA_CHROMIUM_PATH) launchOpts.executablePath = process.env.QA_CHROMIUM_PATH;
else if (process.env.QA_CHROMIUM_CHANNEL) launchOpts.channel = process.env.QA_CHROMIUM_CHANNEL;
else if (existsSync('/opt/meta-chromium/chrome')) launchOpts.executablePath = '/opt/meta-chromium/chrome';
const browser = await chromium.launch(launchOpts);
mkdirSync(OUT, { recursive: true });

const SCREENS = [
  { name: 'onboarding', hash: '#/welcome', onb: false, data: 'empty', expect: 'One marketplace.', tabs: false },
  { name: 'home', hash: '#/', onb: true, data: 'populated', expect: 'Hot deals today', tabs: true },
  { name: 'home-empty', hash: '#/', onb: true, data: 'empty', expect: 'No stores near you yet', tabs: true },
];
const results = [];
let failures = 0;
for (const screen of SCREENS) {
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHTS[w] }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript((onb) => { try { localStorage.setItem('en_cty', JSON.stringify('NG')); if (onb) localStorage.setItem('en_onb', '1'); } catch (e) {} }, screen.onb);
    const page = await ctx.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push('page error: ' + (e.message || e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push('console error: ' + m.text()); });
    await page.route('**/*', (rt) => {
      const u = new URL(rt.request().url());
      if (u.origin === ORIGIN || u.protocol === 'data:' || u.protocol === 'file:') return rt.continue();
      if (u.host.endsWith('.supabase.co')) {
        if (rt.request().method() !== 'GET') { problems.push('WRITE attempted: ' + rt.request().method() + ' ' + u.pathname); return rt.fulfill({ status: 403, contentType: 'application/json', body: '{}' }); }
        const table = (u.pathname.match(/\/rest\/v1\/([a-z_]+)$/) || [])[1];
        const rows = FIXTURES[screen.data][table];
        return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows !== undefined ? rows : (u.pathname.includes('/rpc/') ? null : [])) });
      }
      return rt.abort();
    });
    await page.goto(BASE + screen.hash, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1400);
    const m = await page.evaluate(() => {
      const tabs = document.getElementById('tabs');
      const tr = tabs ? tabs.getBoundingClientRect() : null;
      const ts = tabs ? getComputedStyle(tabs) : null;
      return {
        text: document.body.innerText.slice(0, 6000),
        clientW: document.documentElement.clientWidth,
        scrollW: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        innerW: window.innerWidth, innerH: window.innerHeight,
        tabs: tr ? { x: tr.x, y: tr.y, w: tr.width, h: tr.height, right: tr.right, bottom: tr.bottom, pos: ts.position, display: ts.display, labels: tabs.innerText.replace(/\s+/g, ' ').trim() } : null,
      };
    });
    m.text = m.text.replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
    if (!m.text.includes(screen.expect)) problems.push('expected "' + screen.expect + '" on screen');
    if (screen.name === 'home') {
      for (const needle of ["Today's deals", 'Stores near you', 'QA Gadgets Lagos', '−30%', 'Up to 30% OFF'])
        if (!m.text.includes(needle)) problems.push('home missing "' + needle + '"');
      if (/stories|matches/i.test(m.text)) problems.push('home contains banned stories/matches copy');
    }
    if (screen.name === 'onboarding')
      for (const needle of ['Skip', 'Countless stores.', 'Start shopping', 'Sell on'])
        if (!m.text.includes(needle)) problems.push('onboarding missing "' + needle + '"');
    if (m.scrollW > m.clientW + 1) problems.push(`horizontal overflow: scrollWidth ${m.scrollW} > clientWidth ${m.clientW}`);
    if (screen.tabs) {
      if (!m.tabs || m.tabs.display === 'none' || m.tabs.h === 0) problems.push('tab bar not visible');
      else {
        if (m.tabs.pos !== 'fixed') problems.push('tab bar position is ' + m.tabs.pos + ', not fixed');
        if (m.tabs.x < 0 || m.tabs.right > m.innerW + 1) problems.push(`tab bar outside viewport horizontally: ${m.tabs.x}..${m.tabs.right} of ${m.innerW}`);
        if (m.tabs.bottom > m.innerH + 1 || m.tabs.y < 0) problems.push(`tab bar outside viewport vertically: ${m.tabs.y}..${m.tabs.bottom} of ${m.innerH}`);
      }
    }
    const shot = join(OUT, `${screen.name}-${w}.png`);
    await page.screenshot({ path: shot });
    await page.screenshot({ path: join(OUT, `${screen.name}-${w}-full.png`), fullPage: true });
    await ctx.close();
    if (problems.length) failures += problems.length;
    if (problems.length) console.log('     text: ' + m.text.replace(/\s+/g, ' ').slice(0, 500));
    results.push({ screen: screen.name, width: w, height: HEIGHTS[w], clientW: m.clientW, scrollW: m.scrollW, tabs: m.tabs, screenshot: shot, problems });
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${screen.name} @${w}x${HEIGHTS[w]} scrollW=${m.scrollW} clientW=${m.clientW}` +
      (m.tabs ? ` tabs=${Math.round(m.tabs.x)},${Math.round(m.tabs.y)} ${Math.round(m.tabs.w)}x${Math.round(m.tabs.h)} ${m.tabs.pos}` : '') +
      (problems.length ? '\n     ' + problems.join('\n     ') : ''));
  }
}
await browser.close();
server.close();
writeFileSync(join(OUT, 'report.json'), JSON.stringify({ widths: WIDTHS, results }, null, 2) + '\n');
console.log(failures ? failures + ' viewport problem(s)' : 'All viewport checks passed');
process.exit(failures ? 1 : 0);
