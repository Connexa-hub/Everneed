// FIN-03 offline manual-reconciliation operator identity/assignment gate.
//
// The preceding receipt-decision boundary (#234) cannot authenticate an
// operator or establish case assignment. Caller-supplied identity, role,
// session, and assignment claims are untrusted and must not unlock a response.
export type RefundSubmissionManualReconciliationOperatorResponseAuthAssignmentDecision =
  Readonly<{
    authorizationDecision: "manual_reconciliation_operator_response_authorization_pending";
    identityTrust: "untrusted";
    assignmentTrust: "untrusted";
    operatorIdentity: "not_authenticated";
    operatorAuthority: "not_established";
    caseAssignment: "not_verified";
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
    reason: "operator_identity_and_case_assignment_not_independently_verified";
  }>;

/**
 * Keep identity and assignment evidence opaque. Reading caller-controlled
 * fields could execute hostile getters/Proxy traps; shape claims cannot prove
 * authentication, role authority, or assignment to a specific case.
 *
 * This function is intentionally deny-only and performs no I/O or state change.
 */
export function decideRefundSubmissionManualReconciliationOperatorResponseAuthAssignment(
  _operatorIdentityEvidence: unknown,
  _caseAssignmentEvidence: unknown,
): RefundSubmissionManualReconciliationOperatorResponseAuthAssignmentDecision {
  return Object.freeze({
    authorizationDecision: "manual_reconciliation_operator_response_authorization_pending",
    identityTrust: "untrusted",
    assignmentTrust: "untrusted",
    operatorIdentity: "not_authenticated",
    operatorAuthority: "not_established",
    caseAssignment: "not_verified",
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
    reason: "operator_identity_and_case_assignment_not_independently_verified",
  });
}
