// FIN-03 offline operator-response authorization composition gate.
//
// Identity/assignment (#235) and case-binding/freshness (#236) are separate
// pending decisions, not proof that a human response may be accepted. This
// composition boundary deliberately does not inspect either result or the
// purported response. No caller-controlled object can unlock authorization.
export type RefundSubmissionManualReconciliationOperatorResponseAuthorizationDecision =
  Readonly<{
    authorizationDecision: "manual_reconciliation_operator_response_authorization_pending";
    identityTrust: "unverified";
    operatorAuthority: "not_established";
    caseAssignment: "not_verified";
    responseTrust: "untrusted";
    caseBinding: "not_verified";
    freshness: "not_established";
    replayStatus: "not_checked";
    responseAuthorizationAllowed: false;
    operatorResponseAccepted: false;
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
    reason: "operator_response_prerequisites_not_independently_verified";
  }>;

/**
 * Compose the prerequisite decision envelopes without trusting their shape.
 * Authentication, assignment, case binding, freshness, and replay protection
 * require independent verifiers and authoritative state that this offline
 * boundary does not possess. Keep all inputs opaque to avoid getters/Proxy
 * traps. This function performs no I/O, clock read, persistence, or mutation.
 */
export function decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
  _authAssignmentDecision: unknown,
  _caseBindingDecision: unknown,
  _purportedOperatorResponse: unknown,
): RefundSubmissionManualReconciliationOperatorResponseAuthorizationDecision {
  return Object.freeze({
    authorizationDecision: "manual_reconciliation_operator_response_authorization_pending",
    identityTrust: "unverified",
    operatorAuthority: "not_established",
    caseAssignment: "not_verified",
    responseTrust: "untrusted",
    caseBinding: "not_verified",
    freshness: "not_established",
    replayStatus: "not_checked",
    responseAuthorizationAllowed: false,
    operatorResponseAccepted: false,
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
    reason: "operator_response_prerequisites_not_independently_verified",
  });
}
