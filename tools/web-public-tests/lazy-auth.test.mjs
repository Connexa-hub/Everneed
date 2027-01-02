// The sign-in/create-account showcase is loaded on demand by ds-lazy.js, never in the eager bundle.
// Runs the REAL ds-lazy.js and the REAL auth-showcase.js in one sandbox, the way the browser does.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const LAZY = read("web/assets/js/ds-lazy.js");
const SHOWCASE = read("web/assets/js/auth-showcase.js");
const HOW = read("web/assets/js/how.js");
const KB = read("web/assets/js/kb.js");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function setup({ fail = "" } = {}) {
  const appended = [];
  const ctx = { URL, setTimeout, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: "" } };
  ctx.window = ctx;
  ctx.Core = { V: {
    portal: async (p) => ({ html: "plain:" + p[0] }),
    login: () => ({ html: '<section class="auth-intro-area">OLD</section><section class="auth-form-area">FORM</section>' }),
    support: () => ({ html: "SUPPORT " + (typeof ctx.KB === "undefined" ? "no-articles" : ctx.KB.length + " articles") }),
  }, esc, me: () => null };
  ctx.document = {
    currentScript: { src: "/assets/js/ds-lazy.js" },
    createElement: (tag) => ({ tag }),
    head: { appendChild(el) {
      appended.push(el);
      setTimeout(() => {
        const isCss = el.tag === "link";
        if ((isCss && fail === "css") || (!isCss && fail === "js")) return el.onerror();
        if (!isCss) vm.runInContext(String(el.src).includes("how.js") ? HOW : String(el.src).includes("kb.js") ? KB : SHOWCASE, ctx);
        el.onload();
      }, 0);
    } },
  };
  vm.createContext(ctx);
  vm.runInContext(LAZY, ctx);
  return { ctx, appended };
}

test("other pages never load the auth showcase files", async () => {
  const { ctx, appended } = setup();
  await ctx.Core.V.portal(["orders"]);
  assert.equal(appended.length, 0);
});

test("an auth page loads the stylesheet and script once, then renders the showcase", async () => {
  const { ctx, appended } = setup();
  const r = await ctx.Core.V.login(["in"]);
  assert.match(r.html, /ae-show/);
  assert.deepEqual(appended.map((e) => e.href || e.src).sort(), ["/assets/css/auth-showcase.css", "/assets/js/auth-showcase.js"]);
  const again = await ctx.Core.V.login(["new"]);
  assert.match(again.html, /ae-show/);
  assert.equal(appended.length, 2, "files are not fetched twice");
});

test("a failed download leaves the plain auth page working", async () => {
  for (const fail of ["js", "css"]) {
    const { ctx } = setup({ fail });
    assert.match((await ctx.Core.V.login(["in"])).html, /OLD/);
  }
});

test("index.html never loads the auth showcase eagerly (eager budget)", () => {
  const html = read("web/index.html");
  assert.doesNotMatch(html, /auth-showcase/);
  assert.match(html, /ds-lazy\.js/);
});

test("how it works loads on demand only, and a failed download still opens a page", async () => {
  const { ctx, appended } = setup();
  const r = await ctx.Core.V["how-it-works"]([]);
  assert.match(r.html, /One account\. Two ways to use Everneed\./);
  assert.deepEqual(appended.map((e) => e.src), ["/assets/js/how.js"]);
  const again = await ctx.Core.V["how-it-works"]([]);
  assert.match(again.html, /How Everneed works/);
  assert.equal(appended.length, 1, "how.js is not fetched twice");
  const bad = setup({ fail: "js" });
  assert.match((await bad.ctx.Core.V["how-it-works"]([])).html, /How Everneed works/);
  assert.doesNotMatch(read("web/index.html"), /how\.js/, "how.js stays out of the eager bundle");
});

test("help articles load on demand only, and a failed download still opens support", async () => {
  const { ctx, appended } = setup();
  const r = await ctx.Core.V.support([]);
  assert.match(r.html, /SUPPORT \d+ articles/);
  assert.deepEqual(appended.map((e) => e.src), ["/assets/js/kb.js"]);
  await ctx.Core.V.support([]);
  assert.equal(appended.length, 1, "kb.js is not fetched twice");
  const bad = setup({ fail: "js" });
  assert.match((await bad.ctx.Core.V.support([])).html, /SUPPORT no-articles/);
  assert.doesNotMatch(read("web/index.html"), /kb\.js/, "kb.js stays out of the eager bundle");
});
