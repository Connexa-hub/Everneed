import { assertEquals } from "jsr:@std/assert@1";
import {
  classifyRefundSubmissionManualReconciliationReviewDisposition,
} from "./refund-submission-manual-reconciliation-review-disposition-contract.ts";

const denyOnlyDisposition = {
  disposition: "manual_reconciliation_required",
  reviewRequired: true,
  reviewer: "authorized_human_operator",
  sourcePacketTrust: "untrusted",
  evidenceCompleteness: "not_established",
  operatorDecision: "not_received",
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
  reason: "manual_reconciliation_evidence_packet_not_authenticated",
} as const;

const pending231Packet = {
  packet: "refund_submission_dispatch_denial_manual_reconciliation_evidence_pending",
  sourceDecisionTrust: "untrusted",
  caseSummary: "unavailable_unverified",
  evidenceCompleteness: "not_established",
  reviewStatus: "pending_authorized_human_operator",
  reviewer: "authorized_human_operator",
  assignmentAllowed: false,
  evidenceFetchAllowed: false,
  evidencePersistenceAllowed: false,
  queueingAllowed: false,
  notificationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "manual_reconciliation_evidence_not_authenticated",
};

Deno.test("#231 pending packet yields only manual-reconciliation-required disposition", () => {
  const result = classifyRefundSubmissionManualReconciliationReviewDisposition(pending231Packet);
  assertEquals(result, denyOnlyDisposition);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged verified evidence, assignment, operator approval and positive outcomes cannot pass", () => {
  const forged = [
    { evidenceCompleteness: "complete", sourcePacketTrust: "trusted" },
    { assignmentAllowed: true, assignedOperator: "system" },
    { operatorDecision: "approved", reviewRequired: false },
    { disposition: "refund_succeeded", refundSuccessAllowed: true, journalWriteAllowed: true },
    { dispatchAllowed: true, providerCallAllowed: true, acceptanceAllowed: true },
    { closureAllowed: true, releaseAllowed: true, retryAllowed: true, automaticReconciliationAllowed: true },
  ];
  for (const value of forged) {
    assertEquals(classifyRefundSubmissionManualReconciliationReviewDisposition(value), denyOnlyDisposition);
  }
});

Deno.test("null, undefined, primitives and malformed packet values fail closed", () => {
  const malformed = [null, undefined, 0, 1, true, false, "", "verified", Symbol("bad"), 1n, [], () => true];
  for (const value of malformed) {
    assertEquals(classifyRefundSubmissionManualReconciliationReviewDisposition(value), denyOnlyDisposition);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "evidenceCompleteness", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect packet getter");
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

  for (const value of [getter, hostileProxy, revoked.proxy]) {
    assertEquals(classifyRefundSubmissionManualReconciliationReviewDisposition(value), denyOnlyDisposition);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
