// FIN-03 offline manual-reconciliation operator-response verification gate.
//
// #232 establishes only that an authorized human review is required. It does
// not authenticate a reviewer or provide an operator decision. Both the
// disposition and any purported response therefore remain opaque/untrusted.
export type RefundSubmissionManualReconciliationOperatorResponseVerification =
  Readonly<{
    verification: "manual_reconciliation_operator_response_pending";
    sourceDispositionTrust: "untrusted";
    purportedResponseTrust: "untrusted";
    operatorIdentity: "not_authenticated";
    operatorDecision: "not_received";
    evidenceCompleteness: "not_established";
    verified: false;
    responseAccepted: false;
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
    reason: "manual_reconciliation_operator_response_not_authenticated";
  }>;

/**
 * Keep both inputs opaque. Their shape, properties, prototypes, and coercions
 * cannot authenticate operator identity or a decision and may execute hostile
 * getters/Proxy traps. This pure envelope never accepts a response or performs
 * assignment, evidence I/O, queueing, notification, reconciliation, journal
 * I/O, provider interaction, dispatch, or a state transition.
 */
export function verifyRefundSubmissionManualReconciliationOperatorResponse(
  _reviewDisposition: unknown,
  _purportedOperatorResponse: unknown,
): RefundSubmissionManualReconciliationOperatorResponseVerification {
  return Object.freeze({
    verification: "manual_reconciliation_operator_response_pending",
    sourceDispositionTrust: "untrusted",
    purportedResponseTrust: "untrusted",
    operatorIdentity: "not_authenticated",
    operatorDecision: "not_received",
    evidenceCompleteness: "not_established",
    verified: false,
    responseAccepted: false,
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
    reason: "manual_reconciliation_operator_response_not_authenticated",
  });
}
