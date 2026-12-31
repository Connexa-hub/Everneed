import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationClosureEligibility,
} from "./refund-submission-manual-reconciliation-closure-eligibility-decision-contract.ts";

const notEligible = {
  closureEligibilityDecision: "manual_reconciliation_closure_not_eligible",
  outcomeAttestationDecisionTrust: "unverified",
  closureEvidenceTrust: "unverified",
  closureEvidenceCompleteness: "not_established",
  reconciliationTrust: "unverified",
  caseBindingTrust: "unverified",
  eventOrderTrust: "unverified",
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
  reason: "authoritative_outcome_and_closure_evidence_not_verified",
} as const;

function assertDenied(outcome: unknown, closure: unknown) {
  const result = decideRefundSubmissionManualReconciliationClosureEligibility(outcome, closure);
  assertEquals(result, notEligible);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
}

Deno.test("missing outcome-attestation decision or closure evidence is not eligible", () => {
  assertDenied(null, null);
  assertDenied(undefined, { closure: "complete" });
  assertDenied({ outcomeVerification: "verified" }, undefined);
});

Deno.test("forged verified, complete, reconciled, closed, or released claims never pass", () => {
  const forged = [
    { outcomeVerification: "verified", outcomeVerificationAllowed: true },
    { closure: "complete", closureAllowed: true },
    { reconciliation: "complete", reconciliationAllowed: true },
    { closed: true, reconciliationClosureAllowed: true },
    { releaseAllowed: true, refundSuccessAllowed: true },
  ];
  for (const value of forged) assertDenied(value, value);
});

Deno.test("wrong refund, amount, currency, provider reference, and predecessor binding remain denied", () => {
  const expected = { refundId: "refund-a", amountMinor: 12500, currency: "NGN", providerReference: "rf-a" };
  const mismatches = [
    { ...expected, refundId: "refund-b" },
    { ...expected, amountMinor: 12501 },
    { ...expected, currency: "USD" },
    { ...expected, providerReference: "rf-b" },
  ];
  for (const value of mismatches) assertDenied(expected, value);
  assertDenied({ ...expected, outcomeDecisionId: "outcome-a" }, { ...expected, outcomeDecisionId: "outcome-b" });
});

Deno.test("duplicate, missing, and out-of-order closure evidence events remain denied", () => {
  const duplicate = [{ id: "event-a", sequence: 1 }, { id: "event-a", sequence: 1 }];
  const missing = [{ id: "event-a", sequence: 1 }, { id: "event-c", sequence: 3 }];
  const outOfOrder = [{ id: "event-b", sequence: 2 }, { id: "event-a", sequence: 1 }];
  for (const events of [duplicate, missing, outOfOrder]) assertDenied(events, events);
});

Deno.test("malformed primitives and non-record closure evidence remain not eligible", () => {
  const malformed: unknown[] = [null, undefined, 0, -1, true, false, "", "closed", Symbol("closure"), 1n, [], () => true];
  for (const value of malformed) assertDenied(value, value);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "closure", {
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

Deno.test("closure eligibility cannot post journals, release, retry, dispatch, or execute", () => {
  const result = decideRefundSubmissionManualReconciliationClosureEligibility(
    { outcomeVerification: "verified", refundSuccessAllowed: true },
    {
      reconciliationClosureAllowed: true,
      closureAllowed: true,
      journalWriteAllowed: true,
      releaseAllowed: true,
      execution: "completed",
    },
  );
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
  assertEquals(result.closureEligibilityDecision, "manual_reconciliation_closure_not_eligible");
  assertEquals(result.execution, "not_attempted");
});
