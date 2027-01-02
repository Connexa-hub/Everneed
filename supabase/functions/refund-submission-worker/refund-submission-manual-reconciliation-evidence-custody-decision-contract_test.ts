import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationEvidenceCustody,
} from "./refund-submission-manual-reconciliation-evidence-custody-decision-contract.ts";

const pending = {
  evidenceCustodyDecision: "manual_reconciliation_evidence_custody_pending",
  evidencePersistenceTrust: "unverified",
  sourceAuthenticity: "unverified",
  refundCaseBinding: "not_verified",
  manifestCompleteness: "not_established",
  custodyContinuity: "not_established",
  hashChainIntegrity: "not_verified",
  retentionProof: "not_verified",
  evidenceReadAllowed: false,
  evidencePersistenceAllowed: false,
  durableEvidenceWriteAllowed: false,
  evidenceExportAllowed: false,
  evidenceDisclosureAllowed: false,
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
  reason: "authoritative_evidence_provenance_case_binding_custody_integrity_and_retention_not_verified",
} as const;

function assertDenied(args: [unknown, unknown, unknown, unknown, unknown]) {
  const result = decideRefundSubmissionManualReconciliationEvidenceCustody(...args);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed")) assertEquals(value, false, key);
  }
}

Deno.test("evidence custody is frozen, pending, and deny-only for absent inputs", () => {
  assertDenied([null, null, null, null, null]);
});

Deno.test("forged trusted, complete, signed, matching-case manifest and custody claims never authorize", () => {
  assertDenied([
    { evidencePersistenceDecision: "persisted", evidencePersistenceAllowed: true },
    { manifestId: "m-1", complete: true, signed: true, trusted: true, entries: [{ id: "e-1", hash: "sha256:a" }] },
    { sourceAuthenticated: true, signatureValid: true, refundId: "r-1", amountMinor: 12500, currency: "NGN", providerReference: "rf-1", caseBinding: "matched" },
    [{ event: "created", sequence: 1, hash: "sha256:a", predecessor: null }, { event: "stored", sequence: 2, hash: "sha256:b", predecessor: "sha256:a" }],
    { durable: true, persisted: true, retainedUntil: "2099-01-01", retentionSatisfied: true },
  ]);
});

Deno.test("missing manifest, source provenance, case identifiers, and retention proof remain denied", () => {
  const validish = { manifestId: "m-1", entries: [{ id: "e-1" }] };
  const provenance = { source: "provider", refundId: "r-1", amountMinor: 100, currency: "NGN", providerReference: "rf-1" };
  const events = [{ event: "created", sequence: 1 }];
  for (const args of [
    [null, null, null, null, null],
    [{}, null, provenance, events, { retained: true }],
    [{}, validish, null, events, { retained: true }],
    [{}, validish, { ...provenance, refundId: "" }, events, { retained: true }],
    [{}, validish, { ...provenance, amountMinor: undefined }, events, { retained: true }],
    [{}, validish, provenance, events, null],
  ] as [unknown, unknown, unknown, unknown, unknown][]) assertDenied(args);
});

Deno.test("wrong refund, amount, currency, provider reference, or manifest binding remains denied", () => {
  const manifest = { manifestId: "m-1", refundId: "r-1", entries: [{ id: "e-1" }] };
  const claims = { refundId: "r-1", amountMinor: 12500, currency: "NGN", providerReference: "rf-1" };
  for (const changed of [
    { ...claims, refundId: "r-other" },
    { ...claims, amountMinor: 12501 },
    { ...claims, currency: "USD" },
    { ...claims, providerReference: "rf-other" },
  ]) assertDenied([{}, manifest, changed, [], { retained: true }]);
  assertDenied([{}, { ...manifest, refundId: "r-other" }, claims, [], { retained: true }]);
});

Deno.test("duplicate, missing, and out-of-order custody events remain denied", () => {
  const manifest = { manifestId: "m-1", entries: [{ id: "e-1" }, { id: "e-2" }] };
  const claims = { refundId: "r-1", amountMinor: 100, currency: "NGN", providerReference: "rf-1" };
  const duplicate = [{ event: "created", sequence: 1 }, { event: "created", sequence: 1 }];
  const missing = [{ event: "created", sequence: 1 }, { event: "retained", sequence: 3 }];
  const outOfOrder = [{ event: "retained", sequence: 2 }, { event: "created", sequence: 1 }];
  for (const events of [duplicate, missing, outOfOrder]) assertDenied([{}, manifest, claims, events, { retained: true }]);
});

Deno.test("broken hash and predecessor claims remain denied without computing hashes", () => {
  const manifest = { manifestId: "m-1", entries: [{ id: "e-1", hash: "sha256:expected" }] };
  const claims = { refundId: "r-1", amountMinor: 100, currency: "NGN", providerReference: "rf-1" };
  assertDenied([{}, manifest, claims, [{ sequence: 1, hash: "sha256:forged", predecessor: null }], { retained: true }]);
  assertDenied([{}, manifest, claims, [{ sequence: 1, hash: "sha256:a", predecessor: "sha256:wrong" }], { retained: true }]);
});

Deno.test("retention refusal, expiry, short duration, and forged durable receipt remain denied", () => {
  const inputs = [
    { retentionAccepted: false },
    { expired: true, retainedUntil: "2000-01-01" },
    { retentionDays: 0, retentionSatisfied: true },
    { durable: true, persisted: true, storageReceipt: "forged" },
  ];
  for (const retention of inputs) assertDenied([{}, {}, {}, [], retention]);
});

Deno.test("primitive and malformed inputs remain denied", () => {
  const values: unknown[] = [null, undefined, 0, 1, true, false, "", "manifest", Symbol("custody"), 1n, [], () => true];
  for (const value of values) assertDenied([value, value, value, value, value]);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "entries", { get() { getterCalls += 1; throw new Error("getter invoked"); } });
  let proxyCalls = 0;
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
