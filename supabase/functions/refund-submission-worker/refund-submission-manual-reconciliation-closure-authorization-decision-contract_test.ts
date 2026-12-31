import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationClosureAuthorization,
} from "./refund-submission-manual-reconciliation-closure-authorization-decision-contract.ts";

const notAuthorized = {
  closureAuthorizationDecision: "manual_reconciliation_closure_authorization_pending",
  closureEligibilityDecisionTrust: "unverified",
  authorizationEvidenceTrust: "unverified",
  authorizationAuthority: "not_established",
  authorizationScope: "not_established",
  operatorIdentityTrust: "unverified",
  operatorAssignmentTrust: "unverified",
  caseBindingTrust: "unverified",
  authorizationFreshnessTrust: "unverified",
  reconciliationClosureAuthorizationAllowed: false,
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
  execution: "not_attempted",
  reason: "authoritative_closure_authorization_and_operator_scope_not_verified",
} as const;

function assertDenied(eligibility: unknown, authorization: unknown) {
  const result = decideRefundSubmissionManualReconciliationClosureAuthorization(eligibility, authorization);
  assertEquals(result, notAuthorized);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
}

Deno.test("missing closure eligibility decision or authorization evidence remains unauthorized", () => {
  assertDenied(null, null);
  assertDenied(undefined, { authorized: true });
  assertDenied({ closureEligibilityDecision: "eligible" }, undefined);
});

Deno.test("forged eligible, authorized, approved, assigned, and closure claims never pass", () => {
  const forged = [
    { closureEligibilityDecision: "eligible", reconciliationClosureAllowed: true },
    { authorized: true, closureAllowed: true },
    { approved: true, reconciliationClosureAuthorizationAllowed: true },
    { operatorAssigned: true, releaseAllowed: true },
    { authority: "finance_admin", execution: "completed" },
  ];
  for (const value of forged) assertDenied(value, value);
});

Deno.test("wrong refund, amount, currency, provider reference, and eligibility-decision binding remain denied", () => {
  const expected = { refundId: "refund-a", amountMinor: 12500, currency: "NGN", providerReference: "rf-a" };
  const mismatches = [
    { ...expected, refundId: "refund-b" },
    { ...expected, amountMinor: 12501 },
    { ...expected, currency: "USD" },
    { ...expected, providerReference: "rf-b" },
  ];
  for (const value of mismatches) assertDenied(expected, value);
  assertDenied(
    { ...expected, eligibilityDecisionId: "eligibility-a" },
    { ...expected, eligibilityDecisionId: "eligibility-b" },
  );
});

Deno.test("wrong operator identity, authority scope, assignment, and case binding remain denied", () => {
  const cases = [
    { operatorId: "operator-a", assignedOperatorId: "operator-b" },
    { operatorId: "operator-a", authority: "read_only" },
    { operatorId: "operator-a", authority: "refund_admin", scope: "another_case" },
    { operatorId: "operator-a", assignmentId: "assignment-other", caseId: "case-a" },
  ];
  for (const value of cases) assertDenied(value, value);
});

Deno.test("stale, expired, duplicate, revoked, and out-of-order authorization evidence remains denied", () => {
  const cases = [
    { issuedAt: 10, expiresAt: 9, status: "approved" },
    { issuedAt: 10, expiresAt: 10, status: "approved" },
    [{ id: "auth-a", sequence: 1 }, { id: "auth-a", sequence: 1 }],
    { revoked: true, status: "approved" },
    [{ id: "auth-b", sequence: 2 }, { id: "auth-a", sequence: 1 }],
  ];
  for (const value of cases) assertDenied(value, value);
});

Deno.test("malformed primitives and non-record authorization evidence remain denied", () => {
  const malformed: unknown[] = [null, undefined, 0, -1, true, false, "", "approved", Symbol("authorization"), 1n, [], () => true];
  for (const value of malformed) assertDenied(value, value);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "authorization", {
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
});

Deno.test("authorization cannot close reconciliation, post journals, release, dispatch, or execute", () => {
  const result = decideRefundSubmissionManualReconciliationClosureAuthorization(
    { closureEligibilityDecision: "eligible", reconciliationClosureAllowed: true },
    {
      authorizationAuthority: "finance_admin",
      authorizationScope: "refund-case",
      reconciliationClosureAuthorizationAllowed: true,
      closureAllowed: true,
      journalWriteAllowed: true,
      releaseAllowed: true,
      execution: "completed",
    },
  );
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
  assertEquals(result.closureAuthorizationDecision, "manual_reconciliation_closure_authorization_pending");
  assertEquals(result.execution, "not_attempted");
});
