import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationClosureExecutionReadiness,
} from "./refund-submission-manual-reconciliation-closure-execution-readiness-decision-contract.ts";

const notReady = {
  closureExecutionReadinessDecision: "manual_reconciliation_closure_execution_readiness_pending",
  closureAuthorizationDecisionTrust: "unverified",
  executionReadinessEvidenceTrust: "unverified",
  executionAuthority: "not_established",
  executionScope: "not_established",
  environmentReadiness: "unverified",
  operatorReadiness: "unverified",
  dependencyReadiness: "unverified",
  evidenceIntegrity: "unverified",
  executionReadinessAllowed: false,
  reconciliationClosureExecutionAllowed: false,
  reconciliationClosureAllowed: false,
  closureAllowed: false,
  reconciliationAllowed: false,
  outcomeVerificationAllowed: false,
  refundSuccessAllowed: false,
  refundFailureAllowed: false,
  evidenceReadAllowed: false,
  evidenceDisclosureAllowed: false,
  evidencePersistenceAllowed: false,
  receiptIssueAllowed: false,
  receiptAcceptanceAllowed: false,
  replayConsumptionAllowed: false,
  queueingAllowed: false,
  notificationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  journalWriteAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  migrationAllowed: false,
  stagingWriteAllowed: false,
  productionWriteAllowed: false,
  execution: "not_attempted",
  reason: "authoritative_execution_readiness_and_operational_authority_not_verified",
} as const;

function assertDenied(authorization: unknown, readiness: unknown) {
  const result = decideRefundSubmissionManualReconciliationClosureExecutionReadiness(authorization, readiness);
  assertEquals(result, notReady);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
}

Deno.test("missing closure authorization decision or execution-readiness evidence remains pending", () => {
  assertDenied(null, null);
  assertDenied(undefined, { ready: true });
  assertDenied({ closureAuthorizationDecision: "authorized" }, undefined);
});

Deno.test("forged authorization, readiness, approval, and completed-execution claims never pass", () => {
  const forged = [
    { closureAuthorizationDecision: "authorized", executionReadinessAllowed: true },
    { authorized: true, ready: true, execution: "ready" },
    { approved: true, operatorReady: true, environmentReady: true },
    { executionAuthority: "finance_admin", reconciliationClosureExecutionAllowed: true },
    { execution: "completed", closureAllowed: true, releaseAllowed: true },
  ];
  for (const value of forged) assertDenied(value, value);
});

Deno.test("wrong refund, amount, currency, provider reference, and authorization-decision binding remain denied", () => {
  const expected = { refundId: "refund-a", amountMinor: 12500, currency: "NGN", providerReference: "rf-a" };
  const mismatches = [
    { ...expected, refundId: "refund-b" },
    { ...expected, amountMinor: 12501 },
    { ...expected, currency: "USD" },
    { ...expected, providerReference: "rf-b" },
  ];
  for (const value of mismatches) assertDenied(expected, value);
  assertDenied(
    { ...expected, authorizationDecisionId: "auth-a" },
    { ...expected, authorizationDecisionId: "auth-b" },
  );
});

Deno.test("wrong operator, environment, authority scope, and dependency evidence remain denied", () => {
  const cases = [
    { operatorId: "operator-a", assignedOperatorId: "operator-b" },
    { environment: "production", environmentApproval: "missing" },
    { authority: "read_only", scope: "another_case" },
    { dependency: "provider", dependencyState: "unverified" },
    { caseId: "case-a", assignedCaseId: "case-b" },
  ];
  for (const value of cases) assertDenied(value, value);
});

Deno.test("stale, expired, duplicate, revoked, and out-of-order readiness evidence remains denied", () => {
  const cases = [
    { issuedAt: 10, expiresAt: 9, status: "ready" },
    { issuedAt: 10, expiresAt: 10, status: "ready" },
    [{ id: "readiness-a", sequence: 1 }, { id: "readiness-a", sequence: 1 }],
    { revoked: true, status: "ready" },
    [{ id: "readiness-b", sequence: 2 }, { id: "readiness-a", sequence: 1 }],
  ];
  for (const value of cases) assertDenied(value, value);
});

Deno.test("malformed primitives and non-record readiness evidence remain denied", () => {
  const malformed: unknown[] = [null, undefined, 0, -1, true, false, "", "ready", Symbol("readiness"), 1n, [], () => true];
  for (const value of malformed) assertDenied(value, value);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected and execution stays disabled", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "readiness", {
    get() { getterCalls += 1; throw new Error("getter invoked"); },
  });
  const hostile = new Proxy({}, {
    get() { proxyCalls += 1; throw new Error("get trap"); },
    ownKeys() { proxyCalls += 1; throw new Error("ownKeys trap"); },
    getPrototypeOf() { proxyCalls += 1; throw new Error("prototype trap"); },
    has() { proxyCalls += 1; throw new Error("has trap"); },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertDenied(getter, hostile);
  assertDenied(hostile, revoked.proxy);
  assertDenied(revoked.proxy, getter);
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
  const result = decideRefundSubmissionManualReconciliationClosureExecutionReadiness(
    { authorized: true, executionReadinessAllowed: true },
    { ready: true, execution: "completed", dispatchAllowed: true, migrationAllowed: true },
  );
  assertEquals(result.execution, "not_attempted");
  assertEquals(result.dispatchAllowed, false);
  assertEquals(result.migrationAllowed, false);
  assertEquals(result.stagingWriteAllowed, false);
  assertEquals(result.productionWriteAllowed, false);
});
