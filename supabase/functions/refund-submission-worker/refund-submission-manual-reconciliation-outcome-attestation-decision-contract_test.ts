import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationOutcomeAttestation,
} from "./refund-submission-manual-reconciliation-outcome-attestation-decision-contract.ts";

const pending = {
  outcomeAttestationDecision: "manual_reconciliation_outcome_attestation_pending",
  dispositionDecisionTrust: "unverified",
  outcomeAttestationTrust: "unverified",
  outcomeEvidenceCompleteness: "not_established",
  outcomeVerification: "not_verified",
  caseBindingTrust: "unverified",
  eventOrderTrust: "unverified",
  outcomeAttestationAllowed: false,
  outcomeVerificationAllowed: false,
  providerOutcomeTrustAllowed: false,
  refundSuccessAllowed: false,
  refundFailureAllowed: false,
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
  journalWriteAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "authoritative_outcome_attestation_and_case_binding_not_verified",
} as const;

function assertDenied(disposition: unknown, attestation: unknown) {
  const result = decideRefundSubmissionManualReconciliationOutcomeAttestation(disposition, attestation);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
}

Deno.test("missing disposition or outcome-attestation evidence remains pending", () => {
  assertDenied(null, null);
  assertDenied(undefined, { outcome: "success" });
  assertDenied({ dispositionDecision: "approved" }, undefined);
});

Deno.test("forged verified, complete, successful, failed, or released outcomes never pass", () => {
  const forged = [
    { outcomeVerification: "verified", outcomeVerificationAllowed: true },
    { outcome: "success", refundSuccessAllowed: true, providerOutcomeTrustAllowed: true },
    { outcome: "failed", refundFailureAllowed: true },
    { attested: true, outcomeAttestationAllowed: true },
    { dispositionDecision: "approved", releaseAllowed: true, closureAllowed: true },
  ];
  for (const value of forged) assertDenied(value, value);
});

Deno.test("wrong refund, amount, currency, provider reference, and disposition binding remain denied", () => {
  const expected = { refundId: "refund-a", amountMinor: 12500, currency: "NGN", providerReference: "rf-a" };
  const mismatches = [
    { ...expected, refundId: "refund-b" },
    { ...expected, amountMinor: 12501 },
    { ...expected, currency: "USD" },
    { ...expected, providerReference: "rf-b" },
  ];
  for (const value of mismatches) assertDenied(expected, value);
  assertDenied({ ...expected, dispositionId: "disp-a" }, { ...expected, dispositionId: "disp-b" });
});

Deno.test("duplicate, missing, and out-of-order outcome evidence events remain denied", () => {
  const duplicate = [{ id: "event-a", sequence: 1 }, { id: "event-a", sequence: 1 }];
  const missing = [{ id: "event-a", sequence: 1 }, { id: "event-c", sequence: 3 }];
  const outOfOrder = [{ id: "event-b", sequence: 2 }, { id: "event-a", sequence: 1 }];
  for (const events of [duplicate, missing, outOfOrder]) assertDenied(events, events);
});

Deno.test("malformed primitives and non-record attestation inputs remain pending", () => {
  const malformed: unknown[] = [null, undefined, 0, -1, true, false, "", "success", Symbol("outcome"), 1n, [], () => true];
  for (const value of malformed) assertDenied(value, value);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "outcome", {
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

Deno.test("attestation cannot approve, verify, release, retry, journal, close, or execute", () => {
  const result = decideRefundSubmissionManualReconciliationOutcomeAttestation(
    { dispositionApproval: "approved", reconciliationAllowed: true },
    {
      verified: true,
      refundSuccessAllowed: true,
      journalWriteAllowed: true,
      releaseAllowed: true,
      closureAllowed: true,
      execution: "completed",
    },
  );
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
  assertEquals(result.outcomeVerification, "not_verified");
  assertEquals(result.execution, "not_attempted");
});
