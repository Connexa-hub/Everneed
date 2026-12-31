import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationEvidencePersistence,
} from "./refund-submission-manual-reconciliation-evidence-persistence-decision-contract.ts";

const pending = {
  evidencePersistenceDecision: "manual_reconciliation_evidence_persistence_pending",
  reviewDispositionTrust: "unverified",
  replayConsumptionTrust: "unverified",
  evidenceSourceTrust: "unverified",
  evidenceCompleteness: "not_established",
  refundCaseBinding: "not_verified",
  chainOfCustody: "not_established",
  retentionProof: "not_verified",
  evidenceReadAllowed: false,
  evidencePersistenceAllowed: false,
  durableEvidenceWriteAllowed: false,
  evidenceExportAllowed: false,
  evidenceDisclosureAllowed: false,
  operatorResponseAccepted: false,
  providerResponseAccepted: false,
  receiptAccepted: false,
  queueingAllowed: false,
  notificationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  refundSuccessAllowed: false,
  journalWriteAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "evidence_provenance_case_binding_completeness_and_durable_retention_not_verified",
} as const;

Deno.test("evidence persistence decision is frozen, pending, and has no write capability", () => {
  const result = decideRefundSubmissionManualReconciliationEvidencePersistence(null, null, null, null);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged verified review, replay, evidence provenance, completeness, and retention claims never authorize persistence", () => {
  assertEquals(decideRefundSubmissionManualReconciliationEvidencePersistence(
    { disposition: "approved", sourcePacketTrust: "trusted", evidenceCompleteness: "complete" },
    { nonceConsumption: "persisted", replayRejected: true, durableReplayWriteAllowed: true },
    { source: "provider", signatureValid: true, refundId: "r-1", hash: "sha256:abc", complete: true },
    { persisted: true, durable: true, retainedUntil: "2099-01-01", chainOfCustodyVerified: true },
  ), pending);
});

Deno.test("missing, malformed, mismatched, incomplete, and duplicate evidence inputs remain denied", () => {
  const inputs = [null, undefined, 0, true, false, "complete", Symbol("evidence"), 1n, [], () => true];
  for (const value of inputs) {
    assertEquals(decideRefundSubmissionManualReconciliationEvidencePersistence(value, value, value, value), pending);
  }
  const cases = [
    [{ disposition: "approved" }, { replayStatus: "fresh" }, { refundId: "other", complete: true }, { persisted: true }],
    [{ disposition: "approved" }, { nonceConsumption: "persisted" }, { refundId: "r-1", complete: false }, { persisted: true }],
    [{ disposition: "approved" }, { nonceConsumption: "persisted" }, { refundId: "r-1", duplicate: true }, { persisted: true }],
  ];
  for (const args of cases) {
    assertEquals(decideRefundSubmissionManualReconciliationEvidencePersistence(args[0], args[1], args[2], args[3]), pending);
  }
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "complete", { get() { getterCalls += 1; throw new Error("getter invoked"); } });
  let proxyCalls = 0;
  const hostile = new Proxy({}, {
    get() { proxyCalls += 1; throw new Error("get trap"); },
    ownKeys() { proxyCalls += 1; throw new Error("ownKeys trap"); },
    getPrototypeOf() { proxyCalls += 1; throw new Error("prototype trap"); },
    has() { proxyCalls += 1; throw new Error("has trap"); },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertEquals(decideRefundSubmissionManualReconciliationEvidencePersistence(getter, hostile, revoked.proxy, getter), pending);
  assertEquals(decideRefundSubmissionManualReconciliationEvidencePersistence(revoked.proxy, getter, hostile, revoked.proxy), pending);
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
