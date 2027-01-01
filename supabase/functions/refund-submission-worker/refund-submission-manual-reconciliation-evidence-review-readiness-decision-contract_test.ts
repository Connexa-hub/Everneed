import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationEvidenceReviewReadiness,
} from "./refund-submission-manual-reconciliation-evidence-review-readiness-decision-contract.ts";

const pending = {
  evidenceReviewReadiness: "manual_reconciliation_evidence_review_pending",
  custodyDecisionTrust: "unverified",
  operatorAuthorizationTrust: "unverified",
  providerProvenanceTrust: "unverified",
  replayConsumptionTrust: "unverified",
  receiptAcceptanceTrust: "unverified",
  evidenceReviewAllowed: false,
  evidenceReadAllowed: false,
  evidenceDisclosureAllowed: false,
  operatorDispositionAllowed: false,
  reconciliationAllowed: false,
  evidencePersistenceAllowed: false,
  receiptIssueAllowed: false,
  receiptAcceptanceAllowed: false,
  replayConsumptionAllowed: false,
  queueingAllowed: false,
  notificationAllowed: false,
  providerCallAllowed: false,
  dispatchAllowed: false,
  refundSuccessAllowed: false,
  journalWriteAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "authoritative_custody_operator_authority_provider_provenance_replay_and_receipt_acceptance_not_verified",
} as const;

type Inputs = [unknown, unknown, unknown, unknown, unknown];

function assertDenied(inputs: Inputs) {
  const result = decideRefundSubmissionManualReconciliationEvidenceReviewReadiness(...inputs);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
}

Deno.test("evidence review readiness is frozen and pending when predecessor decisions are absent", () => {
  assertDenied([null, null, null, null, null]);
});

Deno.test("forged positive custody, authority, provenance, replay, and receipt claims never unlock review", () => {
  assertDenied([
    { evidenceCustodyDecision: "verified", custodyContinuity: "verified", evidenceReadAllowed: true },
    { authorized: true, assigned: true, operatorIdentity: "operator-1", operatorDispositionAllowed: true },
    { signatureValid: true, providerTrusted: true, refundCaseMatched: true },
    { nonceDurablyConsumed: true, replayRejected: true, replayConsumptionAllowed: true },
    { receiptAccepted: true, receiptAcceptanceAllowed: true, durable: true },
  ]);
});

Deno.test("missing predecessor decisions and incomplete case binding remain denied", () => {
  const present = { state: "verified", refundId: "r-1", currency: "NGN", amountMinor: 12500 };
  for (const inputs of [
    [present, null, present, present, present],
    [null, present, present, present, present],
    [present, present, null, present, present],
    [present, present, present, null, present],
    [present, present, present, present, null],
    [present, { ...present, operatorId: "" }, present, present, present],
    [present, present, { ...present, refundId: "r-other" }, present, present],
  ] as Inputs[]) assertDenied(inputs);
});

Deno.test("wrong refund, amount, currency, provider reference, or custody binding remains denied", () => {
  const base = { refundId: "r-1", amountMinor: 12500, currency: "NGN", providerReference: "rf-1" };
  for (const changed of [
    { ...base, refundId: "r-2" },
    { ...base, amountMinor: 12501 },
    { ...base, currency: "USD" },
    { ...base, providerReference: "rf-2" },
  ]) assertDenied([changed, base, changed, base, base]);
});

Deno.test("duplicate, missing, and out-of-order custody or receipt events remain denied", () => {
  const duplicate = [{ id: "a", sequence: 1 }, { id: "a", sequence: 1 }];
  const missing = [{ id: "a", sequence: 1 }, { id: "c", sequence: 3 }];
  const outOfOrder = [{ id: "b", sequence: 2 }, { id: "a", sequence: 1 }];
  for (const events of [duplicate, missing, outOfOrder]) {
    assertDenied([events, events, events, events, events]);
  }
});

Deno.test("malformed primitives and hostile-shaped values remain denied", () => {
  const values: unknown[] = [undefined, null, 0, -1, true, false, "", "verified", Symbol("gate"), 1n, [], () => true];
  for (const value of values) assertDenied([value, value, value, value, value]);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "verified", {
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
  assertDenied([getter, hostile, revoked.proxy, getter, hostile]);
  assertDenied([revoked.proxy, getter, hostile, revoked.proxy, getter]);
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
