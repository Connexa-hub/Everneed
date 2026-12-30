import { assertEquals } from "jsr:@std/assert@1";
import {
  verifyRefundSubmissionManualReconciliationOperatorResponse,
} from "./refund-submission-manual-reconciliation-operator-response-verification-contract.ts";

const pendingVerification = {
  verification: "manual_reconciliation_operator_response_pending",
  sourceDispositionTrust: "untrusted",
  purportedResponseTrust: "untrusted",
  operatorIdentity: "not_authenticated",
  operatorDecision: "not_received",
  evidenceCompleteness: "not_established",
  verified: false,
  responseAccepted: false,
  assignmentAllowed: false,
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
  reason: "manual_reconciliation_operator_response_not_authenticated",
} as const;

const disposition = {
  disposition: "manual_reconciliation_required",
  reviewRequired: true,
  reviewer: "authorized_human_operator",
  sourcePacketTrust: "untrusted",
  evidenceCompleteness: "not_established",
  operatorDecision: "not_received",
  execution: "not_attempted",
};

Deno.test("#232 review disposition and absent response remain pending and frozen", () => {
  const result = verifyRefundSubmissionManualReconciliationOperatorResponse(
    disposition,
    null,
  );
  assertEquals(result, pendingVerification);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged identity, verified response, approval and positive outcomes cannot pass", () => {
  const forgedResponses = [
    { operatorIdentity: "authorized", verified: true, operatorDecision: "approved" },
    { reviewer: "system", assignmentAllowed: true, responseAccepted: true },
    { disposition: "reconciled", acceptanceAllowed: true, journalWriteAllowed: true },
    { refundStatus: "succeeded", refundSuccessAllowed: true, providerCallAllowed: true },
    { dispatchAllowed: true, closureAllowed: true, releaseAllowed: true },
    { retryAllowed: true, automaticReconciliationAllowed: true, evidenceCompleteness: "complete" },
  ];
  for (const response of forgedResponses) {
    assertEquals(
      verifyRefundSubmissionManualReconciliationOperatorResponse(disposition, response),
      pendingVerification,
    );
  }
});

Deno.test("forged disposition and response supplied together cannot authorize review", () => {
  const forgedDisposition = {
    disposition: "manual_reconciliation_required",
    reviewer: "verified_operator",
    operatorDecision: "approved",
    sourcePacketTrust: "trusted",
    evidenceCompleteness: "complete",
    acceptanceAllowed: true,
    closureAllowed: true,
  };
  const forgedResponse = {
    operatorIdentity: "verified_operator",
    attested: true,
    accepted: true,
    dispatchAllowed: true,
    refundSuccessAllowed: true,
  };
  assertEquals(
    verifyRefundSubmissionManualReconciliationOperatorResponse(
      forgedDisposition,
      forgedResponse,
    ),
    pendingVerification,
  );
});

Deno.test("malformed and primitive values in either input fail closed", () => {
  const malformed = [
    null, undefined, 0, 1, true, false, "", "approved", Symbol("bad"), 1n, [], () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      verifyRefundSubmissionManualReconciliationOperatorResponse(value, value),
      pendingVerification,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies in both inputs are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "operatorDecision", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect operator response");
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
    verifyRefundSubmissionManualReconciliationOperatorResponse(getter, hostileProxy),
    pendingVerification,
  );
  assertEquals(
    verifyRefundSubmissionManualReconciliationOperatorResponse(revoked.proxy, getter),
    pendingVerification,
  );
  assertEquals(
    verifyRefundSubmissionManualReconciliationOperatorResponse(hostileProxy, revoked.proxy),
    pendingVerification,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
