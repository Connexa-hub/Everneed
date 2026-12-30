// FIN-03 offline manual-reconciliation operator-response case-binding gate.
//
// The preceding identity/assignment boundary (#235) deliberately does not
// authenticate an operator or verify assignment. Consequently no supplied
// response identifier, case reference, challenge, timestamp, or replay claim
// can establish that a response is fresh and bound to the intended case.
export type RefundSubmissionManualReconciliationOperatorResponseCaseBindingDecision =
  Readonly<{
    caseBindingDecision: "manual_reconciliation_operator_response_case_binding_pending";
    responseTrust: "untrusted";
    caseBinding: "not_verified";
    freshness: "not_established";
    replayStatus: "not_checked";
    responseMatchesCase: false;
    responseFresh: false;
    replayRejected: false;
    responseAuthorizationAllowed: false;
    receiptEligible: false;
    receiptIssued: false;
    receiptAccepted: false;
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
    reason: "operator_response_case_binding_and_freshness_not_independently_verified";
  }>;

/**
 * Keep the purported response and case-binding evidence opaque. Shape-only
 * case IDs, response IDs, timestamps, nonces, and replay flags are not trusted
 * proof. This pure decision performs no reads, writes, clock checks, or I/O.
 */
export function decideRefundSubmissionManualReconciliationOperatorResponseCaseBinding(
  _purportedOperatorResponse: unknown,
  _caseBindingAndFreshnessEvidence: unknown,
): RefundSubmissionManualReconciliationOperatorResponseCaseBindingDecision {
  return Object.freeze({
    caseBindingDecision: "manual_reconciliation_operator_response_case_binding_pending",
    responseTrust: "untrusted",
    caseBinding: "not_verified",
    freshness: "not_established",
    replayStatus: "not_checked",
    responseMatchesCase: false,
    responseFresh: false,
    replayRejected: false,
    responseAuthorizationAllowed: false,
    receiptEligible: false,
    receiptIssued: false,
    receiptAccepted: false,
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
    reason: "operator_response_case_binding_and_freshness_not_independently_verified",
  });
}
