// FIN-03 offline manual-reconciliation operator-response receipt decision.
//
// #233 deliberately leaves operator identity and response verification
// unauthenticated. A purported verification result or receipt is therefore
// opaque/untrusted; this boundary can only withhold receipt issuance.
export type RefundSubmissionManualReconciliationOperatorResponseReceiptDecision =
  Readonly<{
    receiptDecision: "manual_reconciliation_operator_response_receipt_pending";
    verificationTrust: "untrusted";
    purportedReceiptTrust: "untrusted";
    operatorIdentity: "not_authenticated";
    operatorDecision: "not_received";
    evidenceCompleteness: "not_established";
    receiptEligible: false;
    receiptIssued: false;
    receiptAccepted: false;
    durableReceiptWriteAllowed: false;
    assignmentAllowed: false;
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
    reason: "manual_reconciliation_operator_response_verification_not_authenticated";
  }>;

/**
 * Keep the upstream verification and any proposed receipt opaque. Inspecting
 * either could execute hostile getters or Proxy traps, and caller-supplied
 * fields cannot authenticate an operator or establish a durable receipt.
 * This pure decision never issues/accepts/persists a receipt or changes state.
 */
export function decideRefundSubmissionManualReconciliationOperatorResponseReceipt(
  _operatorResponseVerification: unknown,
  _purportedReceipt: unknown,
): RefundSubmissionManualReconciliationOperatorResponseReceiptDecision {
  return Object.freeze({
    receiptDecision: "manual_reconciliation_operator_response_receipt_pending",
    verificationTrust: "untrusted",
    purportedReceiptTrust: "untrusted",
    operatorIdentity: "not_authenticated",
    operatorDecision: "not_received",
    evidenceCompleteness: "not_established",
    receiptEligible: false,
    receiptIssued: false,
    receiptAccepted: false,
    durableReceiptWriteAllowed: false,
    assignmentAllowed: false,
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
    reason: "manual_reconciliation_operator_response_verification_not_authenticated",
  });
}
