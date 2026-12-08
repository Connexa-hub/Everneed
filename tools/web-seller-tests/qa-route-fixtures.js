const assert = require('node:assert/strict');

(async () => {
  const { routeFixtureDecision } = await import('../qa/route-fixtures.mjs');
  const rows = [{ id: 'fixture-1' }];
  const fixtures = { products: rows };

  assert.deepStrictEqual(routeFixtureDecision('GET', fixtures, 'products'), { status: 200, body: rows });
  for (const method of ['POST', 'PATCH', 'DELETE', 'PUT']) {
    const decision = routeFixtureDecision(method, fixtures, 'products');
    assert.strictEqual(decision.status, 405, method + ' must not receive successful fixture rows');
    assert.notDeepStrictEqual(decision.body, rows, method + ' must not receive the GET fixture payload');
  }
  assert.strictEqual(routeFixtureDecision('GET', fixtures, 'unknown_table'), null);
  assert.strictEqual(routeFixtureDecision('GET', null, 'products'), null);
  console.log('QA route fixture method tests passed: GET only; POST/PATCH/DELETE/PUT blocked');
})().catch((error) => { console.error(error); process.exitCode = 1; });
