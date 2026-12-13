// Route-specific QA fixtures are read-only: only GET receives fixture rows.
// Mutating requests to a fixture-backed table receive an explicit 405 instead of
// falling through to the generic successful REST stub.
export function routeFixtureDecision(method, routeStub, table) {
  if (!routeStub || !table || !Object.prototype.hasOwnProperty.call(routeStub, table)) return null;
  if (method !== 'GET') {
    return { status: 405, body: { message: 'QA route fixtures support GET only; write request blocked' } };
  }
  return { status: 200, body: routeStub[table] };
}
