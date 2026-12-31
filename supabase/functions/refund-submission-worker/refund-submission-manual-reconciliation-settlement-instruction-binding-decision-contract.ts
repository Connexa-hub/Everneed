// FIN-03 offline settlement-instruction binding decision boundary.
//
// The evidence-provenance decision and purported settlement instruction are
// independent, untrusted inputs. This contract does not parse, validate,
// resolve, authorize, or execute settlement instructions. It is permanently
// pending-only and grants no capability.

export type RefundSubmissionManualReconciliationSettlementInstructionBindingDecision = Readonly<{
  settlementInstructionBindingDecision: "manual_reconciliation_settlement_instruction_binding_pending";
  evidenceProvenanceDecisionTrust: "unverified";
  settlementInstructionTrust: "unverified";
  settlementInstructionCompleteness: "unverified";
  settlementInstructionAuthority: "not_established";
  settlementInstructionFreshness: "unverified";
  settlementInstructionRevocationStatus: "unverified";
  caseBinding: "unverified";
  refundBinding: "unverified";
  amountBinding: "unverified";
  currencyBinding: "unverified";
  providerReferenceBinding: "unverified";
  beneficiaryBinding: "unverified";
  destinationAccountBinding: "unverified";
  settlementRailBinding: "unverified";
  instructionUniqueness: "unverified";
  idempotencyBinding: "unverified";
  settlementInstructionBound: false;
  settlementInstructionAccepted: false;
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
  reason: "authoritative_settlement_instruction_binding_not_verified";
}>;

/**
 * Keep both inputs opaque. No property access, coercion, iteration, hashing,
 * clock, storage, I/O, mutation, provider call, queue, dispatch, journal
 * operation, migration, settlement submission, or execution occurs here.
 * Even apparently complete and correctly bound instructions remain pending.
 */
export function decideRefundSubmissionManualReconciliationSettlementInstructionBinding(
  _evidenceProvenanceDecision: unknown,
  _settlementInstruction: unknown,
): RefundSubmissionManualReconciliationSettlementInstructionBindingDecision {
  return Object.freeze({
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
  });
}
