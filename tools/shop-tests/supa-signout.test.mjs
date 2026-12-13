// SHOP-03: js/supa.js sign-out race, 401 refresh-and-retry, session-lost event. Offline: stubbed fetch/S/Busy/A.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../../js/supa.js', import.meta.url), 'utf8');
const tick = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
let failed = 0, passed = 0;
const eq = (a, b, m) => { if (a !== b) throw new Error((m || 'expected equal') + ': got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b)); };
const ok = (c, m) => { if (!c) throw new Error(m); };
const t = (name, fn) => fn().then(() => { passed++; console.log('ok   ' + name); }, (e) => { failed++; console.error('FAIL ' + name + '\n     ' + (e && e.message || e)); });

function env(initialSess, responders, user) {
  const store = { sess: initialSess };
  const calls = [], events = [], signouts = [], notes = [];
  const target = new EventTarget();
  const res = (status, body) => ({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(body == null ? '' : JSON.stringify(body)) });
  const ctx = {
    CFG: { supabase: { url: 'https://x.supabase.co', key: 'ANON' } },
    S: { get: (k, d) => (store[k] == null ? d : store[k]), set: (k, v) => { store[k] = v; } },
    Busy: { inc() {}, dec() {} },
    A: { user: () => user, signout: () => signouts.push(1), notify: (m, k) => notes.push([k, m]) },
    Event, Promise, Date, JSON, Object, Error, Uint8Array, encodeURIComponent, atob: (s) => s,
    fetch: (url, o) => { calls.push({ url, auth: o.headers.Authorization, m: o.method }); const r = responders.shift(); return typeof r === 'function' ? r(url, o, res) : Promise.reject(new TypeError('no responder')); },
  };
  ctx.window = ctx;
  ctx.addEventListener = (n, f) => target.addEventListener(n, f);
  ctx.dispatchEvent = (e) => target.dispatchEvent(e);
  target.addEventListener('en:session-lost', () => events.push(1));
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return { Supa: ctx.Supa, store, calls, events, signouts, notes, res };
}
const soon = () => ({ access_token: 'old', refresh_token: 'r1', expires_at: Date.now() + 1000, uid: 'u1' });
const fresh = () => ({ access_token: 'old', refresh_token: 'r1', expires_at: Date.now() + 3600e3, uid: 'u1' });

await t('sign-out while a refresh is in flight does not bring the session back', async () => {
  let release;
  const e = env(soon(), [(u, o, res) => new Promise((r) => { release = () => r(res(200, { access_token: 'new', refresh_token: 'r2', expires_in: 3600, user: { id: 'u1' } })); }), (u, o, res) => Promise.resolve(res(204))]);
  const p = e.Supa.ready(); await tick();
  e.Supa.out(); await tick();
  release(); await p; await tick();
  eq(e.store.sess, null, 'stored session stays cleared');
  eq(e.Supa.sess(), null, 'in-memory session stays cleared');
  eq(e.events.length, 0, 'a person-initiated sign-out is not a "session lost" event');
});

await t('401 refreshes once and repeats the request with the new token', async () => {
  const e = env(fresh(), [
    (u, o, res) => Promise.resolve(res(401, { message: 'JWT expired' })),
    (u, o, res) => Promise.resolve(res(200, { access_token: 'new', refresh_token: 'r2', expires_in: 3600 })),
    (u, o, res) => Promise.resolve(res(200, [{ id: 'o1' }])),
  ]);
  const r = await e.Supa.list('orders');
  eq(JSON.stringify(r), '[{"id":"o1"}]'); eq(e.calls.length, 3, 'request, refresh, repeat');
  eq(e.calls[0].auth, 'Bearer old'); eq(e.calls[2].auth, 'Bearer new', 'repeat uses the refreshed token');
});

await t('a second 401 is not retried again', async () => {
  const e = env(fresh(), [
    (u, o, res) => Promise.resolve(res(401, { message: 'JWT expired' })),
    (u, o, res) => Promise.resolve(res(200, { access_token: 'new', refresh_token: 'r2', expires_in: 3600 })),
    (u, o, res) => Promise.resolve(res(401, { message: 'still no' })),
  ]);
  let err; try { await e.Supa.list('orders'); } catch (x) { err = x; }
  ok(err && err.status === 401, 'surfaces the 401'); eq(e.calls.length, 3);
});

await t('401 and the server refuses the refresh: session dropped, event fired once, original error kept', async () => {
  const e = env(fresh(), [
    (u, o, res) => Promise.resolve(res(401, { message: 'JWT expired' })),
    (u, o, res) => Promise.resolve(res(400, { error_description: 'Invalid Refresh Token: Already Used' })),
  ]);
  let err; try { await e.Supa.list('orders'); } catch (x) { err = x; }
  ok(err && /JWT expired/.test(err.message), 'caller sees the original error');
  eq(e.store.sess, null); eq(e.events.length, 1, 'one session-lost event');
});

await t('offline during refresh keeps the session and fires nothing', async () => {
  const e = env(soon(), [() => Promise.reject(new TypeError('Failed to fetch')), (u, o, res) => Promise.resolve(res(200, []))]);
  await e.Supa.ready();
  ok(e.store.sess && e.store.sess.refresh_token === 'r1', 'session kept'); eq(e.events.length, 0);
});

await t('anonymous calls and 401 without a session are never retried', async () => {
  const e = env(null, [(u, o, res) => Promise.resolve(res(401, { message: 'no' }))]);
  let err; try { await e.Supa.q('/rest/v1/x'); } catch (x) { err = x; }
  ok(err && err.status === 401); eq(e.calls.length, 1);
});

await t('session-lost signs the screen out only when someone is signed in', async () => {
  const a = env(fresh(), [(u, o, res) => Promise.resolve(res(401, {})), (u, o, res) => Promise.resolve(res(400, {}))], { id: 'u1' });
  try { await a.Supa.list('orders'); } catch (x) {}
  await tick(); eq(a.signouts.length, 1, 'signed out'); ok(a.notes.some((n) => n[0] === 'err' && /session ended/i.test(n[1])), 'told the person');
  const b = env(fresh(), [(u, o, res) => Promise.resolve(res(401, {})), (u, o, res) => Promise.resolve(res(400, {}))], null);
  try { await b.Supa.list('orders'); } catch (x) {}
  await tick(); eq(b.signouts.length, 0, 'no sign-out for a guest');
});

if (failed) { console.error(failed + ' supa test(s) failed'); process.exit(1); }
console.log('supa tests passed: ' + passed);
