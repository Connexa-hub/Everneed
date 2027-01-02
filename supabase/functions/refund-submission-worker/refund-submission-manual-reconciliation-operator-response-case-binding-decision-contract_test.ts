import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding,
} from "./refund-submission-manual-reconciliation-operator-response-case-binding-decision-contract.ts";

const pendingCaseBindingDecision = {
  caseBindingDecision: "manual_reconciliation_operator_response_case_binding_pending",
  responseTrust: "untrusted",
  caseBinding: "not_verified",
  freshness: "not_established",
  replayStatus: "not_checked",
  responseMatchesCase: false,
  responseFresh: false,
  replayRejected: false,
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
  reason: "operator_response_case_binding_and_freshness_not_independently_verified",
} as const;

Deno.test("case binding and freshness remain pending without an independent verifier", () => {
  const result = decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(
    null,
    null,
  );
  assertEquals(result, pendingCaseBindingDecision);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("matching-looking case and response identifiers cannot establish binding", () => {
  const response = {
    caseId: "case-123",
    responseId: "response-456",
    operatorId: "operator-1",
    decision: "approve",
  };
  const claims = [
    { caseId: "case-123", responseId: "response-456", matches: true, verified: true },
    { case_id: "case-123", response_id: "response-456", bindingVerified: true },
    { caseId: "case-other", responseId: "response-456", matches: true },
    { caseId: "case-123", responseId: "response-replayed", replayed: false },
    { trusted: true, responseMatchesCase: true, responseFresh: true, replayRejected: true },
  ];
  for (const claim of claims) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(response, claim),
      pendingCaseBindingDecision,
    );
  }
});

Deno.test("caller-supplied timestamps, expiry, challenge and nonce claims cannot prove freshness", () => {
  const response = { caseId: "case-123", responseId: "response-456", decision: "approve" };
  const freshnessClaims = [
    { issuedAt: "2026-12-30T10:00:00Z", expiresAt: "2099-01-01T00:00:00Z", fresh: true },
    { timestamp: Date.now(), withinWindow: true, notExpired: true },
    { challenge: "challenge-1", nonce: "nonce-1", challengeVerified: true },
    { nonceConsumed: true, replayDetected: false, replayRejected: true },
    { idempotencyKey: "key-1", firstUse: true, replayChecked: true },
  ];
  for (const evidence of freshnessClaims) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(response, evidence),
      pendingCaseBindingDecision,
    );
  }
});

Deno.test("malformed and primitive response or evidence inputs remain denied", () => {
  const malformed = [
    null,
    undefined,
    0,
    1,
    true,
    false,
    "",
    "approve",
    Symbol("forged"),
    1n,
    [],
    () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(value, value),
      pendingCaseBindingDecision,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const throwingGetter = Object.defineProperty({}, "caseId", {
    get() {
      getterCalls += 1;
      throw new Error("case getter must not execute");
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
    decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(
      throwingGetter,
      hostileProxy,
    ),
    pendingCaseBindingDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(
      revoked.proxy,
      throwingGetter,
    ),
    pendingCaseBindingDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(
      hostileProxy,
      revoked.proxy,
    ),
    pendingCaseBindingDecision,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
