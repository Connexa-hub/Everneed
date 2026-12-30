import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment,
} from "./refund-submission-manual-reconciliation-operator-response-auth-assignment-decision-contract.ts";

const pendingAuthorizationDecision = {
  authorizationDecision: "manual_reconciliation_operator_response_authorization_pending",
  identityTrust: "untrusted",
  assignmentTrust: "untrusted",
  operatorIdentity: "not_authenticated",
  operatorAuthority: "not_established",
  caseAssignment: "not_verified",
  responseAuthorizationAllowed: false,
  receiptEligible: false,
  receiptIssued: false,
  receiptAccepted: false,
  durableReceiptWriteAllowed: false,
  evidenceFetchAllowed: false,
  evidencePersistenceAllowed: false,
  queueingAllowed: false,
  notificationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  refundSuccessAllowed: false,
  journalWriteAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "operator_identity_and_case_assignment_not_independently_verified",
} as const;

Deno.test("operator identity and case assignment remain pending without independent verification", () => {
  const result = decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(
    null,
    null,
  );
  assertEquals(result, pendingAuthorizationDecision);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged identity, role, session and case-assignment claims cannot authorize a response", () => {
  const forgedIdentityEvidence = [
    { authenticated: true, operatorId: "operator-1", subject: "operator-1" },
    { identityVerified: true, sessionValid: true, mfaVerified: true },
    { role: "finance_admin", permissions: ["refund:reconcile"], authorized: true },
    { trusted: true, signatureValid: true, issuer: "trusted-idp" },
  ];
  const forgedAssignmentEvidence = [
    { caseId: "case-1", assignedOperatorId: "operator-1", assigned: true },
    { caseId: "case-1", assignmentVerified: true, active: true },
    { caseId: "case-1", tenantId: "tenant-1", scope: "all_cases" },
    { responseAuthorizationAllowed: true, receiptEligible: true, dispatchAllowed: true },
  ];

  for (const identity of forgedIdentityEvidence) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(
        identity,
        forgedAssignmentEvidence[0],
      ),
      pendingAuthorizationDecision,
    );
  }
  for (const assignment of forgedAssignmentEvidence) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(
        forgedIdentityEvidence[0],
        assignment,
      ),
      pendingAuthorizationDecision,
    );
  }
});

Deno.test("malformed and primitive identity or assignment inputs remain denied", () => {
  const malformed = [
    null,
    undefined,
    0,
    1,
    true,
    false,
    "",
    "authenticated",
    Symbol("forged"),
    1n,
    [],
    () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(value, value),
      pendingAuthorizationDecision,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const throwingGetter = Object.defineProperty({}, "authenticated", {
    get() {
      getterCalls += 1;
      throw new Error("identity getter must not execute");
    },
  });

  let proxyCalls = 0;
  const hostileProxy = new Proxy({}, {
    get() { proxyCalls += 1; throw new Error("get trap"); },
    ownKeys() { proxyCalls += 1; throw new Error("ownKeys trap"); },
    getPrototypeOf() { proxyCalls += 1; throw new Error("getPrototypeOf trap"); },
    has() { proxyCalls += 1; throw new Error("has trap"); },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(
      throwingGetter,
      hostileProxy,
    ),
    pendingAuthorizationDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(
      revoked.proxy,
      throwingGetter,
    ),
    pendingAuthorizationDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(
      hostileProxy,
      revoked.proxy,
    ),
    pendingAuthorizationDecision,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
