// FIN-03 offline settlement-instruction immutable refund-binding decision.
//
// All inputs are opaque and untrusted. This decision does not resolve or
// compare identities, amounts, currencies, or persisted records. It remains
// pending-only even when caller-supplied fields appear to match.

export type RefundSubmissionManualReconciliationSettlementInstructionImmutableRefundBindingDecision = Readonly<{
  settlementInstructionImmutableRefundBindingDecision: "manual_reconciliation_settlement_instruction_immutable_refund_binding_pending";
  evidenceProvenanceDecisionTrust: "unverified";
  settlementInstructionDecisionTrust: "unverified";
  immutableCaseIdentity: "unverified";
  immutableRefundIdentity: "unverified";
  immutableRefundVersion: "unverified";
  immutableInstructionIdentity: "unverified";
  immutableInstructionVersion: "unverified";
  caseIdentityBinding: "unverified";
  refundIdentityBinding: "unverified";
  amountMinorBinding: "unverified";
  currencyBinding: "unverified";
  amountCurrencyPairBinding: "unverified";
  persistedSnapshotBinding: "unverified";
  identityUniqueness: "unverified";
  identityImmutability: "unverified";
  bindingConsistency: "unverified";
  settlementInstructionRefundBound: false;
  immutableIdentityMatched: false;
  amountMinorMatched: false;
  currencyMatched: false;
  amountCurrencyPairMatched: false;
  persistedSnapshotMatched: false;
  bindingAccepted: false;
  settlementAuthorized: false;
  settlementAllowed: false;
  reconciliationClosureAllowed: false;
  closureAllowed: false;
  evidenceReadAllowed: false;
  evidenceDisclosureAllowed: false;
  evidencePersistenceAllowed: false;
  receiptIssueAllowed: false;
  receiptAcceptanceAllowed: false;
  replayConsumptionAllowed: false;
  queueingAllowed: false;
  notificationAllowed: false;
  dispatchAllowed: false;
  providerCallAllowed: false;
  settlementSubmissionAllowed: false;
  settlementReleaseAllowed: false;
  journalWriteAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  migrationAllowed: false;
  stagingWriteAllowed: false;
  productionWriteAllowed: false;
  execution: "not_attempted";
  reason: "immutable_case_refund_amount_currency_binding_not_verified";
}>;

/**
 * Inputs are intentionally opaque. No property access, coercion, iteration,
 * comparison, hashing, clock, storage, I/O, mutation, provider call, queue,
 * dispatch, journal operation, migration, settlement, or execution occurs.
 */
export function decideRefundSubmissionManualReconciliationSettlementInstructionImmutableRefundBinding(
  _evidenceProvenanceDecision: unknown,
  _settlementInstructionDecision: unknown,
  _immutableRefundSnapshot: unknown,
): RefundSubmissionManualReconciliationSettlementInstructionImmutableRefundBindingDecision {
  return Object.freeze({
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
  });
}
