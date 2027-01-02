import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationDisposition,
} from "./refund-submission-manual-reconciliation-disposition-decision-contract.ts";

const pending = {
  dispositionDecision: "manual_reconciliation_disposition_pending",
  evidenceReviewReadinessTrust: "unverified",
  operatorDispositionEvidenceTrust: "unverified",
  dispositionEvidenceCompleteness: "not_established",
  dispositionApproval: "not_received",
  caseBindingTrust: "unverified",
  eventOrderTrust: "unverified",
  reviewReadAllowed: false,
  operatorDispositionAllowed: false,
  dispositionApprovalAllowed: false,
  reconciliationAllowed: false,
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
  refundSuccessAllowed: false,
  journalWriteAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "authoritative_operator_disposition_evidence_and_case_binding_not_verified",
} as const;

function assertDenied(readiness: unknown, disposition: unknown) {
  const result = decideRefundSubmissionManualReconciliationDisposition(readiness, disposition);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
}

Deno.test("missing evidence-review readiness or operator disposition evidence remains pending", () => {
  assertDenied(null, null);
  assertDenied(undefined, { decision: "approved" });
  assertDenied({ readiness: "ready" }, undefined);
});

Deno.test("forged complete, approved, released, or successful disposition claims never pass", () => {
  const forged = [
    { disposition: "approved", dispositionApprovalAllowed: true },
    { operatorDecision: "approve", operatorDispositionAllowed: true },
    { disposition: "release", releaseAllowed: true, refundSuccessAllowed: true },
    { reconciliationAllowed: true, journalWriteAllowed: true, closureAllowed: true },
    { evidenceReviewReadiness: "ready", reviewReadAllowed: true },
  ];
  for (const value of forged) assertDenied(value, value);
});

Deno.test("wrong refund, amount, currency, provider reference, and predecessor binding remain denied", () => {
  const bound = { refundId: "refund-a", amountMinor: 12500, currency: "NGN", providerReference: "rf-a" };
  const mismatches = [
    { ...bound, refundId: "refund-b" },
    { ...bound, amountMinor: 12501 },
    { ...bound, currency: "USD" },
    { ...bound, providerReference: "rf-b" },
  ];
  for (const value of mismatches) assertDenied(bound, value);
  assertDenied({ ...bound, readiness: "pending" }, { ...bound, readiness: "ready" });
});

Deno.test("duplicate, missing, and out-of-order disposition evidence events remain denied", () => {
  const duplicate = [{ id: "event-a", sequence: 1 }, { id: "event-a", sequence: 1 }];
  const missing = [{ id: "event-a", sequence: 1 }, { id: "event-c", sequence: 3 }];
  const outOfOrder = [{ id: "event-b", sequence: 2 }, { id: "event-a", sequence: 1 }];
  for (const events of [duplicate, missing, outOfOrder]) assertDenied(events, events);
});

Deno.test("malformed primitives and hostile-shaped values remain pending", () => {
  const malformed: unknown[] = [null, undefined, 0, -1, true, false, "", "approved", Symbol("disposition"), 1n, [], () => true];
  for (const value of malformed) assertDenied(value, value);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "operatorDecision", {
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

Deno.test("every approval, acceptance, release, retry, and execution capability stays false", () => {
  const result = decideRefundSubmissionManualReconciliationDisposition(
    { evidenceReviewAllowed: true, operatorDispositionAllowed: true },
    { approved: true, releaseAllowed: true, execution: "completed" },
  );
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
  assertEquals(result.dispositionApproval, "not_received");
  assertEquals(result.execution, "not_attempted");
});
