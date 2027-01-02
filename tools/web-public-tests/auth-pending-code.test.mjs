// Pending email-code step (web/assets/js/site.js): minimising to the mailbox,
// tab discard and reload must restore the confirmation-code box, never a fresh
// Welcome back page. Only flow metadata is stored — never code/password/token.
// Run: node --test tools/web-public-tests/auth-pending-code.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const SITE = read("web/assets/js/site.js");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function setup({ pending = null, uid = null } = {}) {
  const store = new Map();
  if (pending) store.set("en_pending_auth_code", JSON.stringify(pending));
  const calls = { toast: [], verifyRecovery: [], signUp: [] };
  const ctx = { console, URLSearchParams, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.location = { origin: "https://staging.connexahub.dpdns.org", pathname: "/sign-in", search: "", hash: "" };
  ctx.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  ctx.CFG = { env: "staging", turnstileSitekey: "", countries: { NG: "Nigeria" }, supabase: { url: "https://example.supabase.co", key: "anon" } };
  ctx.Core = {
    V: {}, A: {}, F: {}, esc, me: () => null,
    toast: (m, e) => calls.toast.push([m, !!e]),
    go() {}, reset() {}, empty: (t, s) => `<div>${esc(t)} ${esc(s)}</div>`,
  };
  ctx.Supa = {
    uid: () => uid,
    profile: async () => ({ role: "customer" }),
    verifyRecovery: async (email, code) => { calls.verifyRecovery.push([email, code]); return {}; },
    signUp: async (email) => { calls.signUp.push(email); return { confirm: true }; },
  };
  vm.createContext(ctx);
  vm.runInContext(SITE, ctx);
  return { ctx, store, calls };
}
const fresh = (flow = "recovery") => ({
  v: 1, email: "ada@example.com", flow, up: false,
  coolUntil: Date.now() + 30000, expiresAt: Date.now() + 9 * 60 * 1000,
});

test("reload/return restores the confirmation-code box for password reset", () => {
  const { ctx } = setup({ pending: fresh("recovery") });
  const page = ctx.Core.V.login([]);
  assert.match(page.html, /Check your inbox\./);
  assert.match(page.html, /ada@example\.com/);
  assert.match(page.html, /Enter confirmation code/);
  assert.doesNotMatch(page.html, /Welcome back\./);
});

test("expired pending flow is cleared and sign-in starts fresh", () => {
  const old = fresh(); old.expiresAt = Date.now() - 1000;
  const { ctx, store } = setup({ pending: old });
  const page = ctx.Core.V.login([]);
  assert.match(page.html, /Welcome back\./);
  assert.equal(store.has("en_pending_auth_code"), false);
});

test("signed-in account change clears a stale pending flow", () => {
  const { ctx, store } = setup({ pending: fresh(), uid: "user-2" });
  ctx.Core.V.login([]);
  assert.equal(store.has("en_pending_auth_code"), false);
});

test("successful recovery-code verification clears pending metadata", async () => {
  const { ctx, store, calls } = setup({ pending: fresh("recovery") });
  const state = { flow: "recovery", verifying: true, email: "ada@example.com" };
  const form = { dataset: { mode: "verify" }, __authState: state, __authRender() {}, querySelector: () => ({ disabled: false }) };
  ctx.Core.F.auth(form, { email: "ada@example.com", otp: "123456" });
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(calls.verifyRecovery, [["ada@example.com", "123456"]]);
  assert.equal(state.flow, "newpw");
  assert.equal(store.has("en_pending_auth_code"), false);
});

test("signup confirmation saves only metadata, never code or password", async () => {
  const { ctx, store } = setup();
  const state = { flow: "signup", verifying: false, email: "" };
  const form = { dataset: { mode: "up" }, __authState: state, __authRender() {}, __captcha: () => undefined, querySelector: () => ({ disabled: false }) };
  ctx.Core.F.auth(form, { name: "Ada", email: "ada@example.com", pw: "secret-password", pw2: "secret-password" });
  await new Promise((r) => setTimeout(r, 0));
  const saved = JSON.parse(store.get("en_pending_auth_code"));
  assert.equal(saved.email, "ada@example.com");
  assert.equal(saved.flow, "signup");
  assert.ok(saved.expiresAt > Date.now() && saved.expiresAt <= Date.now() + 10 * 60 * 1000 + 1000);
  assert.doesNotMatch(JSON.stringify(saved), /secret-password|123456|otp|token/i);
});

test("visibility/pageshow/pagehide restore hooks are wired, back cancels", () => {
  assert.match(SITE, /addEventListener\("pageshow",restorePending\)/);
  assert.match(SITE, /visibilitychange/);
  assert.match(SITE, /addEventListener\("pagehide"/);
  assert.match(SITE, /if\(back\)\{if\(state\.verifying\)\{pendingClear\(\)/);
});
