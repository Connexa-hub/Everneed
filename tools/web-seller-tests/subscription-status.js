// Effective subscription status (client mirror of private.subscription_effective_status).
// Run from the repository root: node tools/web-seller-tests/subscription-status.js
const { make, J, vm } = require('./harness');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const icons = fs.readFileSync(path.join(__dirname, '../../shared/icons.js'), 'utf8');

const x = make({});
x.ctx.document = { documentElement: { classList: { toggle() {}, add() {}, remove() {} } }, body: null, getElementById: () => null, querySelector: () => null, addEventListener() {} };
vm.runInContext(icons, x.ctx);
vm.runInContext(J('ds.js'), x.ctx);
const DS = x.ctx.DS;
const eff = DS.subscriptionEffectiveStatus;
const NOW = Date.parse('2027-01-10T12:00:00Z');
const iso = (ms) => new Date(ms).toISOString();
const DAY = 864e5;
let pass = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS', name); } catch (e) { console.log('FAIL', name, '\n  ', e.message); process.exitCode = 1; } };

t('trialing before period end stays trialing', () =>
  assert.equal(eff({ status: 'trialing', current_period_end: iso(NOW + DAY) }, NOW), 'trialing'));
t('trialing 1 day past end is past_due (grace), still live', () => {
  const sub = { status: 'trialing', current_period_end: iso(NOW - DAY) };
  assert.equal(eff(sub, NOW), 'past_due');
  assert.equal(DS.subscriptionIsLive(sub, NOW), true);
});
t('trialing 4 days past end is expired even though stored status says trialing', () => {
  const sub = { status: 'trialing', current_period_end: iso(NOW - 4 * DAY) };
  assert.equal(eff(sub, NOW), 'expired');
  assert.equal(DS.subscriptionIsLive(sub, NOW), false);
});
t('active past end follows the same grace', () => {
  assert.equal(eff({ status: 'active', current_period_end: iso(NOW - 2 * DAY) }, NOW), 'past_due');
  assert.equal(eff({ status: 'active', current_period_end: iso(NOW - 3 * DAY - 1) }, NOW), 'expired');
});
t('stored past_due inside grace stays past_due, after grace expires', () => {
  assert.equal(eff({ status: 'past_due', current_period_end: iso(NOW - DAY), grace_until: iso(NOW + DAY) }, NOW), 'past_due');
  assert.equal(eff({ status: 'past_due', current_period_end: iso(NOW - 4 * DAY), grace_until: iso(NOW - DAY) }, NOW), 'expired');
});
t('grace_until beyond period end + 3 days is capped', () => {
  const sub = { status: 'past_due', current_period_end: iso(NOW - 4 * DAY), grace_until: iso(NOW + 30 * DAY) };
  assert.equal(eff(sub, NOW), 'expired');
  assert.equal(DS.subscriptionGraceUntil(sub), iso(NOW - DAY));
});
t('null period end with future grace_until fails closed', () => {
  for (const status of ['trialing', 'active', 'past_due']) {
    const sub = { status, current_period_end: null, grace_until: iso(NOW + 30 * DAY) };
    assert.equal(DS.subscriptionGraceUntil(sub), null, status + ' grace must be null');
    assert.equal(eff(sub, NOW), 'expired', status + ' must expire');
    assert.equal(DS.subscriptionIsLive(sub, NOW), false, status + ' must not be live');
  }
});
t('cancelled/expired/unknown/missing fail closed', () => {
  assert.equal(eff({ status: 'cancelled', current_period_end: iso(NOW + DAY) }, NOW), 'cancelled');
  assert.equal(eff({ status: 'expired', current_period_end: iso(NOW + DAY) }, NOW), 'expired');
  assert.equal(eff({ status: 'something_else', current_period_end: iso(NOW + DAY) }, NOW), 'expired');
  assert.equal(eff(null, NOW), 'none');
  assert.equal(eff({ status: 'trialing' }, NOW), 'expired');
});
t('seller UI reads grace_until and effective status, not stored status alone', () => {
  const app = J('ds-app.js'), seller = J('ds-seller.js');
  assert(app.includes('select=status,current_period_end,grace_until'), 'ds-app must fetch grace_until');
  assert(app.includes('subscriptionEffectiveStatus'), 'ds-app pill must use effective status');
  assert(seller.includes('select=status,current_period_end,grace_until,plan_id'), 'ds-seller must fetch grace_until');
  assert(seller.includes('e.effective_status'), 'ds-seller must prefer server effective_status');
});

console.log(pass + ' passed');
