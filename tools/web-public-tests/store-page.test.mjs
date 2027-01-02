// Public store page (/store/<slug>), share links and chat link.
// Runs the REAL pages.js in a sandbox the way the browser loads it (after core.js/ds.js),
// plus static checks that seller/admin/quick-sale build the same encoded public URLs.
// Run: node --test tools/web-public-tests/store-page.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const PAGES = read("web/assets/js/pages.js");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const SLUG = "ada & sons/ lagos";
const ENC = encodeURIComponent(SLUG);

function setup({ search = "", share = null, clipboard = null, uid = null } = {}) {
  const calls = { get: [], toast: [], go: [], shared: [], copied: [] };
  const store = {
    id: "store-1", name: "Ada & Sons", slug: SLUG, tagline: "Fresh <daily>", about: "Family store.",
    logo_url: "https://img.example/logo.png", cover_url: "https://img.example/cover.png",
    accent: "#123456", city: "Lokoja", state: "Kogi", categories: ["Food", "Home"], is_official: false,
  };
  const products = [
    { id: "p2", name: "Second", col: "Home", price: 2000, img: "", images: [], descr: "Two", stock: 0 },
    { id: "p1", name: "Shared <one>", col: "Food", price: 1500, img: "https://img.example/p1.png", images: [], descr: "One", stock: 3 },
  ];
  const ctx = { URLSearchParams, console };
  ctx.window = ctx;
  ctx.location = { origin: "https://localhost", search, hash: "" };
  ctx.CFG = { publicOrigin: "https://staging.connexahub.dpdns.org" };
  ctx.navigator = {};
  if (share) ctx.navigator.share = (d) => { calls.shared.push(d); return share(d); };
  if (clipboard) ctx.navigator.clipboard = { writeText: (t) => { calls.copied.push(t); return clipboard(t); } };
  ctx.Ico = { svg: (n, s) => `<svg data-ic="${n}" width="${s || 20}"></svg>` };
  ctx.DS = { icon: (n, s) => `<svg data-ds="${n}" width="${s || 20}"></svg>` };
  ctx.Art = { cover: () => "art-cover", col: () => "art-col", product: () => "art-p" };
  ctx.Core = {
    V: { inbox: async () => ({ layout: "portal", html: '<div class="ibx">inbox</div>' }) },
    A: {}, esc, $: () => null,
    empty: (t, s) => `<div class="empty"><b>${esc(t)}</b><p>${esc(s)}</p></div>`,
    money: (n) => "NGN " + n,
    toast: (m, e) => calls.toast.push([m, !!e]),
    go: (to) => calls.go.push(to),
    fixLinks() {},
  };
  ctx.Supa = {
    uid: () => uid,
    get: async (q) => {
      calls.get.push(q);
      if (q.startsWith("stores?slug=eq.")) return q.includes("slug=eq." + ENC) ? [store] : [];
      if (q.startsWith("stores?owner_id=eq.")) return [{ slug: SLUG, status: "approved" }];
      if (q.startsWith("products?")) return products;
      return [];
    },
    rpcAnon: async () => [{ store_id: "store-1", median_minutes: 45 }],
    rpc: async () => "conv-1",
  };
  vm.createContext(ctx);
  vm.runInContext(PAGES, ctx);
  return { ctx, calls };
}
const btn = (attrs) => ({ disabled: false, getAttribute: (k) => attrs[k] ?? null });

test("V.store is registered and renders cover, logo, products, message and share", async () => {
  const { ctx, calls } = setup({ search: "?product=p1" });
  assert.equal(typeof ctx.Core.V.store, "function");
  const r = await ctx.Core.V.store([ENC]); // router hands over the still-encoded segment
  assert.equal(r.layout, "pub");
  assert.equal(r.title, "Ada & Sons");
  assert.match(r.html, /ds-card pad0 ds-storehead/);
  assert.match(r.html, /ds-cover" style="background-image:url\('https:\/\/img\.example\/cover\.png'\)"/);
  assert.match(r.html, /ds-logo" style="width:60px;height:60px"><img[^>]+logo\.png/);
  assert.match(r.html, /Verified store/);
  assert.match(r.html, /Lokoja, Kogi/);
  assert.match(r.html, /Usually replies in about 45 minutes/);
  assert.match(r.html, /Family store\./);
  assert.match(r.html, /data-act="storechat" data-id="store-1"/);
  assert.match(r.html, new RegExp(`data-act="sharestore" data-slug="${esc(SLUG)}"`));
  // published products only, shared product first and marked, text escaped
  assert.ok(calls.get.some((q) => q.includes("status=eq.published") && q.includes("store_id=eq.store-1")));
  assert.ok(r.html.indexOf("Shared &lt;one&gt;") < r.html.indexOf("Second"));
  assert.match(r.html, /id="shared-product"/);
  assert.match(r.html, /Shared product/);
  assert.match(r.html, /NGN 1500/);
  assert.match(r.html, /In stock/);
  assert.match(r.html, /Sold out/);
  assert.doesNotMatch(r.html, /Fresh <daily>/);
});

test("V.store: no slug redirects home, unknown slug is a clean not-found", async () => {
  const { ctx } = setup();
  assert.equal((await ctx.Core.V.store([])).redirect, "/");
  const r = await ctx.Core.V.store(["no-such-store"]);
  assert.match(r.html, /Store not found/);
  assert.match(r.html, /href="\/">Go to Everneed/);
  assert.match(r.html, /href="\/sell">Sell on Everneed/);
});

test("sharestore uses the native share sheet with the encoded public URL", async () => {
  const { ctx, calls } = setup({ share: async () => {} });
  ctx.Core.A.sharestore(btn({ "data-slug": SLUG, "data-name": "Ada & Sons" }));
  assert.equal(calls.shared.length, 1);
  assert.equal(calls.shared[0].title, "Ada & Sons");
  assert.equal(calls.shared[0].text, "Ada & Sons on Everneed");
  assert.equal(calls.shared[0].url, "https://staging.connexahub.dpdns.org/store/" + ENC);
});

test("sharestore copies the link when there is no share sheet, and after a share failure", async () => {
  const a = setup({ clipboard: async () => {} });
  a.ctx.Core.A.sharestore(btn({ "data-slug": SLUG, "data-name": "Ada" }));
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(a.calls.copied, ["https://staging.connexahub.dpdns.org/store/" + ENC]);
  assert.deepEqual(a.calls.toast, [["Store link copied", false]]);

  const b = setup({ share: async () => { throw new Error("nope"); }, clipboard: async () => {} });
  b.ctx.Core.A.sharestore(btn({ "data-slug": SLUG, "data-name": "Ada" }));
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(b.calls.copied, ["https://staging.connexahub.dpdns.org/store/" + ENC]);

  const c = setup({ share: async () => { const e = new Error("x"); e.name = "AbortError"; throw e; }, clipboard: async () => {} });
  c.ctx.Core.A.sharestore(btn({ "data-slug": SLUG, "data-name": "Ada" }));
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(c.calls.copied, [], "user cancelling the share sheet must not copy");
});

test("chat landing links to the encoded store page; storechat uses real paths", async () => {
  const { ctx, calls } = setup();
  const r = await ctx.Core.V.chat([ENC]);
  assert.match(r.html, new RegExp(`href="/store/${ENC.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.match(r.html, /data-act="sharestore"/);
  ctx.Core.A.storechat(btn({ "data-id": "store-1" })); // signed out
  assert.deepEqual(calls.go, ["/create-account"]);

  const signed = setup({ uid: "user-1" });
  signed.ctx.Core.A.storechat(btn({ "data-id": "store-1" }));
  await new Promise((r2) => setTimeout(r2, 0));
  assert.deepEqual(signed.calls.go, ["/inbox/conv-1"]);
});

test("seller chat link is the real /chat/<encoded slug> path, never a hash link", async () => {
  const { ctx } = setup({ uid: "user-1" });
  const r = await ctx.Core.V.inbox([]);
  assert.match(r.html, new RegExp(`data-l="https://staging\\.connexahub\\.dpdns\\.org/chat/${ENC.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.doesNotMatch(r.html, /#\/chat\//);
});

test("seller, admin and fallback dashboards: View store encodes the slug and Share store is offered", () => {
  for (const f of ["web/assets/js/ds-seller.js", "web/assets/js/ds-admin.js", "web/assets/js/seller-flow.js"]) {
    const src = read(f);
    assert.match(src, /href="\/store\/'\+enc\(s\.slug\)/, f);
    assert.match(src, /data-act="sharestore" data-slug="'\+esc\(s\.slug\)/, f);
    assert.doesNotMatch(src, /href="\/store\/'\+esc\(s\.slug\)/, f);
  }
});

test("quick-sale shares the encoded public store URL with the product, and refuses without a slug", () => {
  const src = read("web/assets/js/ds-target.js");
  assert.match(src, /CFG\.publicOrigin\|\|location\.origin\)\+"\/store\/"\+enc\(slug\)\+"\?product="\+enc\(b\.getAttribute\("data-id"\)\)/);
  assert.match(src, /if\(!slug\)/);
  assert.doesNotMatch(src, /EV_BASE\?"\/store\/"/);
});

test("share icon exists in the DS thin-outline set", () => {
  assert.match(read("web/assets/js/ds.js"), /\n {4}share:'<circle cx="6" cy="12"/);
});

test("canonical public origin: staging always staging domain, live never localhost/native", () => {
  const CONFIG = read("shared/config.js");
  const run = (hostname, native) => {
    const ctx = { console, location: { hostname }, document: undefined };
    ctx.window = ctx;
    if (native) { ctx.EV_NATIVE_SELLER = true; ctx.EV_ENV = native; }
    vm.createContext(ctx);
    vm.runInContext(CONFIG, ctx);
    return ctx.CFG;
  };
  assert.equal(run("localhost").publicOrigin, "https://staging.connexahub.dpdns.org");
  assert.equal(run("web-portal.everneed.pages.dev").publicOrigin, "https://staging.connexahub.dpdns.org");
  assert.equal(run("localhost", "staging").publicOrigin, "https://staging.connexahub.dpdns.org");
  assert.equal(run("localhost", "live").publicOrigin, "https://everneed.pages.dev");
  assert.equal(run("everneed.pages.dev").publicOrigin, "https://everneed.pages.dev");
  assert.equal(run("everneed.connexahub.dpdns.org").publicOrigin, "https://everneed.connexahub.dpdns.org");
});
