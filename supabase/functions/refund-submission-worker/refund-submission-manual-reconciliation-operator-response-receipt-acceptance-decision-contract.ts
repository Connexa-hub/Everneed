// FIN-03 offline operator-response receipt acceptance gate.
//
// #237's authorization envelope and #238's provider provenance/replay
// envelope remain pending. The existing receipt-decision contract also
// withholds issuance. No authenticated receipt issuer, independently
// verified response provenance, or durable receipt-acceptance store is
// available here. Keep every input opaque and deny acceptance by default.

export type RefundSubmissionManualReconciliationOperatorResponseReceiptAcceptanceDecision =
  Readonly<{
    acceptanceDecision: "manual_reconciliation_operator_response_receipt_acceptance_pending";
    operatorAuthorizationTrust: "unverified";
    providerResponseTrust: "unverified";
    providerResponseCorrelation: "not_independently_verified";
    replayStatus: "not_checked";
    receiptTrust: "untrusted";
    receiptBinding: "not_verified";
    receiptAcceptance: "not_accepted";
    durableAcceptance: "not_persisted";
    receiptEligible: false;
    receiptIssued: false;
    receiptAccepted: false;
    receiptAcceptanceAllowed: false;
    receiptBindingVerified: false;
    replayRejected: false;
    durableReceiptWriteAllowed: false;
    evidenceFetchAllowed: false;
    evidencePersistenceAllowed: false;
    queueingAllowed: false;
    notificationAllowed: false;
    dispatchAllowed: false;
    providerCallAllowed: false;
    refundSuccessAllowed: false;
    journalWriteAllowed: false;
    acceptanceAllowed: false;
    closureAllowed: false;
    releaseAllowed: false;
    retryAllowed: false;
    automaticReconciliationAllowed: false;
    execution: "not_attempted";
    reason: "operator_response_receipt_provenance_binding_and_durable_acceptance_not_verified";
  }>;

/**
 * Compose #237 authorization, #238 provider provenance/replay, receipt
 * issuance, purported receipt, and durable acceptance evidence as opaque
 * prerequisites. A caller-supplied receipt ID, signature/trust flag,
 * matching correlation tuple, accepted marker, or persistence assertion
 * cannot establish receipt authenticity, exact response binding, replay
 * protection, or durable acceptance.
 *
 * This pure offline contract has no positive path and performs no property
 * access, clock read, I/O, persistence, provider call, or state mutation.
 */
export function decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance(
  _operatorResponseAuthorizationDecision: unknown,
  _providerResponseProvenanceReplayDecision: unknown,
  _receiptIssuanceDecision: unknown,
  _purportedReceipt: unknown,
  _durableReceiptAcceptanceEvidence: unknown,
): RefundSubmissionManualReconciliationOperatorResponseReceiptAcceptanceDecision {
  return Object.freeze({
    acceptanceDecision: "manual_reconciliation_operator_response_receipt_acceptance_pending",
    operatorAuthorizationTrust: "unverified",
    providerResponseTrust: "unverified",
    providerResponseCorrelation: "not_independently_verified",
    replayStatus: "not_checked",
    receiptTrust: "untrusted",
    receiptBinding: "not_verified",
    receiptAcceptance: "not_accepted",
    durableAcceptance: "not_persisted",
    receiptEligible: false,
    receiptIssued: false,
    receiptAccepted: false,
    receiptAcceptanceAllowed: false,
    receiptBindingVerified: false,
    replayRejected: false,
    durableReceiptWriteAllowed: false,
    evidenceFetchAllowed: false,
    evidencePersistenceAllowed: false,
    queueingAllowed: false,
    notificationAllowed: false,
    dispatchAllowed: false,
    providerCallAllowed: false,
    refundSuccessAllowed: false,
    journalWriteAllowed: false,
    acceptanceAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "operator_response_receipt_provenance_binding_and_durable_acceptance_not_verified",
  });
}
