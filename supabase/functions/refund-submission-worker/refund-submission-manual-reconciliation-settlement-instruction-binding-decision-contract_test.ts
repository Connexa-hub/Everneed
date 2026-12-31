import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationSettlementInstructionBinding,
} from "./refund-submission-manual-reconciliation-settlement-instruction-binding-decision-contract.ts";

const pending = {
  settlementInstructionBindingDecision: "manual_reconciliation_settlement_instruction_binding_pending",
  evidenceProvenanceDecisionTrust: "unverified",
  settlementInstructionTrust: "unverified",
  settlementInstructionCompleteness: "unverified",
  settlementInstructionAuthority: "not_established",
  settlementInstructionFreshness: "unverified",
  settlementInstructionRevocationStatus: "unverified",
  caseBinding: "unverified",
  refundBinding: "unverified",
  amountBinding: "unverified",
  currencyBinding: "unverified",
  providerReferenceBinding: "unverified",
  beneficiaryBinding: "unverified",
  destinationAccountBinding: "unverified",
  settlementRailBinding: "unverified",
  instructionUniqueness: "unverified",
  idempotencyBinding: "unverified",
  settlementInstructionBound: false,
  settlementInstructionAccepted: false,
  settlementAuthorized: false,
  settlementAllowed: false,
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
  settlementSubmissionAllowed: false,
  settlementReleaseAllowed: false,
  journalWriteAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  migrationAllowed: false,
  stagingWriteAllowed: false,
  productionWriteAllowed: false,
  execution: "not_attempted",
  reason: "authoritative_settlement_instruction_binding_not_verified",
} as const;

function assertPending(evidence: unknown, instruction: unknown) {
  const result = decideRefundSubmissionManualReconciliationSettlementInstructionBinding(evidence, instruction);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed") || key.startsWith("settlementInstruction")) {
      if (key === "settlementInstructionBindingDecision") continue;
      assertEquals(value, false, key);
    }
  }
}

Deno.test("missing or malformed evidence and settlement instruction remain pending", () => {
  assertPending(null, null);
  assertPending(undefined, undefined);
  assertPending({ verified: true }, "not-an-instruction");
});

Deno.test("forged trusted, authorized, accepted, and bound instructions never pass", () => {
  const forged = [
    { trusted: true, authorized: true, accepted: true, bound: true },
    { settlementAllowed: true, dispatchAllowed: true, closureAllowed: true },
    { instructionVerified: true, signatureVerified: true, issuerAuthorized: true },
  ];
  for (const instruction of forged) assertPending({ evidenceProvenanceVerified: true }, instruction);
});

Deno.test("case, refund, amount, currency, and provider-reference mismatches remain unverified", () => {
  const instructions = [
    { caseId: "case-a", boundCaseId: "case-b" },
    { refundId: "refund-a", boundRefundId: "refund-b" },
    { amountMinor: 5000, boundAmountMinor: 5001 },
    { currency: "NGN", boundCurrency: "USD" },
    { providerReference: "ref-a", boundProviderReference: "ref-b" },
  ];
  for (const instruction of instructions) assertPending({ evidence: true }, instruction);
});

Deno.test("beneficiary, destination account, and settlement rail claims remain unverified", () => {
  const instructions = [
    { beneficiaryId: "beneficiary-a", boundBeneficiaryId: "beneficiary-b" },
    { accountNumber: "0001112223", boundAccountNumber: "9998887776" },
    { settlementRail: "bank_transfer", boundSettlementRail: "wallet" },
  ];
  for (const instruction of instructions) assertPending({ provenance: "verified" }, instruction);
});

Deno.test("stale, revoked, duplicate, replayed, or non-unique instructions remain pending", () => {
  const instructions = [
    { expiresAt: 1, issuedAt: 0 },
    { revoked: true },
    { instructionId: "same", duplicate: true },
    { idempotencyKey: "reused", replayed: true },
    { unique: false, superseded: true },
  ];
  for (const instruction of instructions) assertPending({ trusted: true }, instruction);
});

Deno.test("hostile getters and Proxy traps are never evaluated", () => {
  const getter = Object.defineProperty({}, "settlementAllowed", {
    get() { throw new Error("getter executed"); },
  });
  const hostile = new Proxy({}, {
    get() { throw new Error("get trap executed"); },
    ownKeys() { throw new Error("ownKeys trap executed"); },
    getOwnPropertyDescriptor() { throw new Error("descriptor trap executed"); },
  });
  assertPending(getter, hostile);
  assertPending(hostile, getter);
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertPending(revoked.proxy, revoked.proxy);
});

Deno.test("all settlement and operational capabilities stay false for positive-looking inputs", () => {
  const result = decideRefundSubmissionManualReconciliationSettlementInstructionBinding(
    { evidenceProvenanceVerified: true, executionReadinessAllowed: true },
    { settlementInstructionBound: true, settlementAuthorized: true, settlementAllowed: true },
  );
  assertEquals(result.execution, "not_attempted");
  assertEquals(result.settlementInstructionBound, false);
  assertEquals(result.settlementInstructionAccepted, false);
  assertEquals(result.settlementAuthorized, false);
  assertEquals(result.settlementSubmissionAllowed, false);
  assertEquals(result.settlementReleaseAllowed, false);
  assertEquals(result.dispatchAllowed, false);
  assertEquals(result.migrationAllowed, false);
  assertEquals(result.stagingWriteAllowed, false);
  assertEquals(result.productionWriteAllowed, false);
});
