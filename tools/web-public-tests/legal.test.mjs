// WEB-M06: /legal pages. Runs the real legal.js (and, for loading, the real ds-lazy.js) in a sandbox like the browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const LEGAL = read("web/assets/js/legal.js");
const LAZY = read("web/assets/js/ds-lazy.js");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const TEST_DOC = { id: "1", country: "NG", locale: "en", policy_type: "seller_terms", version: "test-1", title: "TEST ONLY: Seller terms (placeholder, not legal text)", content_url: "/legal/test-placeholder", content_sha256: null, effective_at: "2026-11-14T00:00:00Z" };
const REAL_DOC = { id: "2", country: "NG", locale: "en", policy_type: "customer_terms", version: "1.0", title: "Customer terms", content_url: "/legal/customer-terms-ng", content_sha256: "ab12cd34ef56ab78cd90ef12ab34cd56ef78ab90cd12ef34ab56cd78ef90ab12", effective_at: "2026-12-01T00:00:00Z" };

function make(getImpl) {
  const queries = [];
  const ctx = { URL, setTimeout, CFG: { countries: { NG: "Nigeria", GH: "Ghana" } } };
  ctx.window = ctx;
  ctx.Core = { V: { portal: async () => ({ html: "portal" }) }, esc };
  ctx.Supa = { get: (q) => { queries.push(q); return getImpl(q); } };
  vm.createContext(ctx);
  return { ctx, queries };
}
const withLegal = (getImpl) => { const m = make(getImpl); vm.runInContext(LEGAL, m.ctx); return m; };
const page = async (m, p) => m.ctx.Core.V.legal(p);

test("only asks for published English documents", async () => {
  const m = withLegal(async () => []);
  await page(m, []);
  assert.match(m.queries[0], /published=eq\.true/);
  assert.match(m.queries[0], /locale=eq\.en/);
});

test("hub lists documents by country, links /legal slugs, labels test and unapproved records honestly", async () => {
  const m = withLegal(async () => [TEST_DOC, REAL_DOC, { ...REAL_DOC, id: "3", country: "GH", content_sha256: null, content_url: "/legal/customer-terms-gh" }]);
  const r = await page(m, []);
  assert.equal(r.layout, "pub");
  assert.match(r.html, /<h2[^>]*>Nigeria<\/h2>/);
  assert.match(r.html, /<h2[^>]*>Ghana<\/h2>/);
  assert.match(r.html, /href="\/legal\/test-placeholder"/);
  assert.match(r.html, /Test only/);
  assert.match(r.html, /Fingerprint recorded/);
  assert.match(r.html, /Awaiting approval record/);
  assert.doesNotMatch(r.html, /I agree|you agree|By continuing/i);
});

test("hub with nothing published says so", async () => {
  const r = await page(withLegal(async () => []), []);
  assert.match(r.html, /No policies are published yet/);
});

test("hub shows a plain error when policies cannot be loaded", async () => {
  const r = await page(withLegal(async () => { throw new Error("network"); }), []);
  assert.match(r.html, /Policies could not be loaded/);
});

test("test placeholder page: clearly not legal text", async () => {
  const r = await page(withLegal(async () => [TEST_DOC]), ["test-placeholder"]);
  assert.match(r.html, /Test placeholder, not legal text/);
  assert.match(r.html, /<dt>Version<\/dt><dd>test-1<\/dd>/);
  assert.match(r.html, /href="\/legal"/);
});

test("a real document page shows its record and does not pretend the text is here", async () => {
  const r = await page(withLegal(async () => [REAL_DOC]), ["customer-terms-ng"]);
  assert.match(r.html, /Full text not published on this page yet/);
  assert.match(r.html, /ab12cd34ef56ab78…/);
  assert.doesNotMatch(r.html, /ab12cd34ef56ab78cd90/);
  assert.equal(r.title, "Customer terms");
});

test("unknown or hostile slugs show 'not found', never a document", async () => {
  const m = withLegal(async () => [TEST_DOC]);
  for (const s of ["nope", "..%2fetc", "<script>", "test-placeholder/extra", ""]) {
    if (!s) continue;
    assert.match((await page(m, [s])).html, /Document not found/, s);
  }
  assert.match((await page(m, ["TEST-PLACEHOLDER"])).html, /Test placeholder/, "slugs are case-insensitive");
});

test("document text from the database is escaped, and non-/legal addresses are never linked", async () => {
  const evil = { ...REAL_DOC, title: '<img src=x onerror=alert(1)>', version: '"><b>x</b>', content_url: "javascript:alert(1)" };
  const other = { ...REAL_DOC, id: "9", title: "Elsewhere", content_url: "https://evil.example/terms" };
  const r = await page(withLegal(async () => [evil, other]), []);
  assert.doesNotMatch(r.html, /<img src=x/);
  assert.doesNotMatch(r.html, /<b>x<\/b>/);
  assert.doesNotMatch(r.html, /href="javascript:/);
  assert.doesNotMatch(r.html, /href="https:\/\/evil/);
  assert.match(r.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test("ds-lazy.js: /legal loads legal.js on demand and then renders the real page", async () => {
  const appended = [];
  const m = make(async () => [TEST_DOC]);
  m.ctx.document = { currentScript: { src: "/assets/js/ds-lazy.js" }, createElement: (t) => ({ t }), head: { appendChild(el) { appended.push(el); setTimeout(() => { vm.runInContext(LEGAL, m.ctx); el.onload(); }, 0); } } };
  m.ctx.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  m.ctx.location = { search: "" };
  vm.runInContext(LAZY, m.ctx);
  const r = await m.ctx.Core.V.legal([]);
  assert.match(r.html, /Test only/);
  assert.deepEqual(appended.map((e) => e.src), ["/assets/js/legal.js"]);
  await m.ctx.Core.V.legal(["test-placeholder"]);
  assert.equal(appended.length, 1, "legal.js is fetched once");
});

test("ds-lazy.js: a failed download, or a script that never registers, gives a plain message and never loops", async () => {
  for (const mode of ["fail", "silent"]) {
    const m = make(async () => []);
    m.ctx.document = { currentScript: { src: "/assets/js/ds-lazy.js" }, createElement: (t) => ({ t }), head: { appendChild(el) { setTimeout(() => (mode === "fail" ? el.onerror() : el.onload()), 0); } } };
    m.ctx.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
    m.ctx.location = { search: "" };
    vm.runInContext(LAZY, m.ctx);
    const r = await m.ctx.Core.V.legal([]);
    assert.match(r.html, /could not be loaded/, mode);
  }
});

test("ds-lazy.js does not replace a /legal view that already exists, and index.html never loads legal.js eagerly", () => {
  const m = make(async () => []);
  const mine = () => "existing";
  m.ctx.Core.V.legal = mine;
  m.ctx.document = { currentScript: { src: "/assets/js/ds-lazy.js" }, createElement: () => ({}), head: { appendChild() {} } };
  m.ctx.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  m.ctx.location = { search: "" };
  vm.runInContext(LAZY, m.ctx);
  assert.equal(m.ctx.Core.V.legal, mine);
  assert.doesNotMatch(read("web/index.html"), /legal\.js/);
});
