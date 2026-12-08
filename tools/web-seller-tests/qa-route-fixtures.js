import assert from 'node:assert/strict';
import { routeFixtureDecision } from '../qa/route-fixtures.mjs';

const rows = [{ id: 'fixture-1' }];
const fixtures = { products: rows };

assert.deepEqual(routeFixtureDecision('GET', fixtures, 'products'), { status: 200, body: rows });
for (const method of ['POST', 'PATCH', 'DELETE', 'PUT']) {
  const decision = routeFixtureDecision(method, fixtures, 'products');
  assert.equal(decision.status, 405, method + ' must not receive successful fixture rows');
  assert.notDeepEqual(decision.body, rows, method + ' must not receive the GET fixture payload');
}
assert.equal(routeFixtureDecision('GET', fixtures, 'unknown_table'), null);
assert.equal(routeFixtureDecision('GET', null, 'products'), null);
console.log('QA route fixture method tests passed: GET only; POST/PATCH/DELETE/PUT blocked');
