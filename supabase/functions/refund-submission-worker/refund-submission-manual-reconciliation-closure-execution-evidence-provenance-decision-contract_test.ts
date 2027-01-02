import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationClosureExecutionEvidenceProvenance,
} from "./refund-submission-manual-reconciliation-closure-execution-evidence-provenance-decision-contract.ts";

const pending = {
  closureExecutionEvidenceProvenanceDecision: "manual_reconciliation_closure_execution_evidence_provenance_pending",
  executionReadinessDecisionTrust: "unverified",
  evidenceCompleteness: "unverified",
  evidenceProvenance: "unverified",
  issuerIdentity: "unverified",
  issuerAuthority: "not_established",
  signatureVerification: "unverified",
  integrityVerification: "unverified",
  caseBinding: "unverified",
  refundBinding: "unverified",
  amountCurrencyBinding: "unverified",
  providerReferenceBinding: "unverified",
  evidenceOrdering: "unverified",
  evidenceFreshness: "unverified",
  revocationStatus: "unverified",
  custodyChain: "unverified",
  custodyContinuity: "unverified",
  retentionStatus: "unverified",
  executionEvidenceComplete: false,
  executionEvidenceTrusted: false,
  executionEvidenceProvenanceVerified: false,
  executionEvidenceAccepted: false,
  executionReadinessAllowed: false,
  reconciliationClosureExecutionAllowed: false,
  reconciliationClosureAllowed: false,
  closureAllowed: false,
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
  migrationAllowed: false,
  stagingWriteAllowed: false,
  productionWriteAllowed: false,
  execution: "not_attempted",
  reason: "authoritative_evidence_completeness_and_provenance_not_verified",
} as const;

function assertPending(readiness: unknown, packet: unknown) {
  const result = decideRefundSubmissionManualReconciliationClosureExecutionEvidenceProvenance(readiness, packet);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed") || key.startsWith("executionEvidence")) assertEquals(value, false, key);
  }
}

Deno.test("missing readiness decision or evidence packet remains pending", () => {
  assertPending(null, null);
  assertPending(undefined, { complete: true });
  assertPending({ executionReadinessAllowed: true }, undefined);
});

Deno.test("forged complete, trusted, signed, accepted, and authoritative evidence never passes", () => {
  const forged = [
    { complete: true, trusted: true, accepted: true },
    { signatureVerified: true, issuerAuthorized: true, integrityVerified: true },
    { evidenceProvenanceVerified: true, custodyComplete: true, retentionValid: true },
    { executionEvidenceComplete: true, executionReadinessAllowed: true },
    { decision: "approved", dispatchAllowed: true, closureAllowed: true },
  ];
  for (const value of forged) assertPending(value, value);
});

Deno.test("missing or mismatched required evidence categories and identifiers remain unverified", () => {
  const packets = [
    { issuer: null, signature: null, digest: null },
    { caseId: "case-a", boundCaseId: "case-b" },
    { refundId: "refund-a", boundRefundId: "refund-b" },
    { amountMinor: 12500, boundAmountMinor: 12501, currency: "NGN" },
    { providerReference: "rf-a", boundProviderReference: "rf-b" },
    { requiredEvidence: ["operator", "environment", "dependency"], suppliedEvidence: ["operator"] },
  ];
  for (const packet of packets) assertPending({ ready: true }, packet);
});

Deno.test("untrusted issuer, signature, digest, and custody provenance claims remain denied", () => {
  const packets = [
    { issuer: "unknown", issuerAuthority: "unverified" },
    { signature: "forged", signatureVerified: true },
    { digest: "00", integrityVerified: true, algorithm: "unknown" },
    { custodyEvents: [], custodyContinuity: true },
    { previousCustodian: "operator-a", nextCustodian: "operator-c", chainVerified: true },
  ];
  for (const packet of packets) assertPending({ ready: true }, packet);
});

Deno.test("stale, expired, revoked, duplicated, reordered, and retention-deficient evidence stays pending", () => {
  const packets = [
    { issuedAt: 20, expiresAt: 19 },
    { issuedAt: 20, expiresAt: 20 },
    { revoked: true, status: "valid" },
    [{ evidenceId: "ev-a" }, { evidenceId: "ev-a" }],
    [{ sequence: 2 }, { sequence: 1 }],
    { retentionPolicy: null, retentionUntil: null },
  ];
  for (const packet of packets) assertPending({ ready: true }, packet);
});

Deno.test("malformed primitives, arrays, functions, and coercion-hostile values remain pending", () => {
  const malformed: unknown[] = [null, undefined, 0, -1, true, false, "", "complete", Symbol("evidence"), 1n, [], () => true];
  for (const value of malformed) assertPending(value, value);
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "evidence", {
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
  assertPending(getter, hostile);
  assertPending(hostile, revoked.proxy);
  assertPending(revoked.proxy, getter);
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
  const result = decideRefundSubmissionManualReconciliationClosureExecutionEvidenceProvenance(
    { executionReadinessAllowed: true },
    { complete: true, trusted: true, signatureVerified: true, dispatchAllowed: true },
  );
  assertEquals(result.execution, "not_attempted");
  assertEquals(result.dispatchAllowed, false);
  assertEquals(result.migrationAllowed, false);
  assertEquals(result.stagingWriteAllowed, false);
  assertEquals(result.productionWriteAllowed, false);
});
