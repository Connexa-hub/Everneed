import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationSettlementInstructionImmutableRefundBinding,
} from "./refund-submission-manual-reconciliation-settlement-instruction-immutable-refund-binding-decision-contract.ts";

const pending = {
  settlementInstructionImmutableRefundBindingDecision: "manual_reconciliation_settlement_instruction_immutable_refund_binding_pending",
  evidenceProvenanceDecisionTrust: "unverified",
  settlementInstructionDecisionTrust: "unverified",
  immutableCaseIdentity: "unverified",
  immutableRefundIdentity: "unverified",
  immutableRefundVersion: "unverified",
  immutableInstructionIdentity: "unverified",
  immutableInstructionVersion: "unverified",
  caseIdentityBinding: "unverified",
  refundIdentityBinding: "unverified",
  amountMinorBinding: "unverified",
  currencyBinding: "unverified",
  amountCurrencyPairBinding: "unverified",
  persistedSnapshotBinding: "unverified",
  identityUniqueness: "unverified",
  identityImmutability: "unverified",
  bindingConsistency: "unverified",
  settlementInstructionRefundBound: false,
  immutableIdentityMatched: false,
  amountMinorMatched: false,
  currencyMatched: false,
  amountCurrencyPairMatched: false,
  persistedSnapshotMatched: false,
  bindingAccepted: false,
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
  reason: "immutable_case_refund_amount_currency_binding_not_verified",
} as const;

function assertPending(evidence: unknown, instruction: unknown, snapshot: unknown) {
  const result = decideRefundSubmissionManualReconciliationSettlementInstructionImmutableRefundBinding(
    evidence,
    instruction,
    snapshot,
  );
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (typeof value === "boolean") assertEquals(value, false, key);
  }
}

Deno.test("missing, null, and malformed evidence, instruction, or snapshot remain pending", () => {
  assertPending(null, null, null);
  assertPending(undefined, undefined, undefined);
  assertPending("verified", 42, []);
});

Deno.test("forged immutable identity and successful binding claims never pass", () => {
  const forged = {
    immutableCaseIdentity: "case-1",
    immutableRefundIdentity: "refund-1",
    immutableIdentityMatched: true,
    settlementInstructionRefundBound: true,
    bindingAccepted: true,
  };
  assertPending({ trusted: true }, forged, forged);
});

Deno.test("case and refund identity mismatches remain unverified", () => {
  const cases = [
    [{ caseId: "case-a" }, { caseId: "case-b" }],
    [{ refundId: "refund-a" }, { refundId: "refund-b" }],
    [{ caseId: "case-a", refundId: "refund-a" }, { caseId: "case-b", refundId: "refund-b" }],
  ];
  for (const [instruction, snapshot] of cases) {
    assertPending({ provenance: "verified" }, instruction, snapshot);
  }
});

Deno.test("immutable identity version, uniqueness, and mutation claims remain unverified", () => {
  const variants = [
    { refundVersion: 1, snapshotVersion: 2 },
    { instructionId: "duplicate", unique: false },
    { immutable: false, mutated: true },
    { caseId: "case-1", refundId: "refund-1", version: 3, supersedes: 2 },
  ];
  for (const variant of variants) assertPending({}, variant, variant);
});

Deno.test("amount-minor and currency mismatches are never accepted", () => {
  const variants = [
    { amount_minor: 12500, snapshot_amount_minor: 12501, currency: "NGN" },
    { amount_minor: 12500, snapshot_amount_minor: 12500, currency: "NGN", snapshot_currency: "USD" },
    { amount_minor: 1.5, currency: "NGN" },
    { amount_minor: -1, currency: "NGN" },
    { amount_minor: 12500, currency: "ngn" },
  ];
  for (const variant of variants) assertPending({}, variant, variant);
});

Deno.test("matching-looking amount and currency fields still do not establish immutable binding", () => {
  const matching = {
    caseId: "case-1",
    refundId: "refund-1",
    amount_minor: 12500,
    currency: "NGN",
    immutable: true,
    version: 1,
  };
  assertPending({ provenanceVerified: true }, matching, matching);
});

Deno.test("hostile getters, Proxy traps, and revoked Proxies are never evaluated", () => {
  const getter = Object.defineProperty({}, "refundId", {
    get() { throw new Error("getter executed"); },
  });
  const hostile = new Proxy({}, {
    get() { throw new Error("get trap executed"); },
    ownKeys() { throw new Error("ownKeys trap executed"); },
    getOwnPropertyDescriptor() { throw new Error("descriptor trap executed"); },
  });
  assertPending(getter, hostile, getter);
  assertPending(hostile, getter, hostile);
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertPending(revoked.proxy, revoked.proxy, revoked.proxy);
});
