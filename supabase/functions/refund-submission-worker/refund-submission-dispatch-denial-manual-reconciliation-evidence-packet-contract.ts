// FIN-03 offline dispatch-denial manual-reconciliation evidence packet.
//
// #230's escalation decision is not authenticated evidence or operator
// authority. Until an authenticated evidence source and assignment workflow
// exist, this packet remains a fixed, non-actionable placeholder.
export type RefundSubmissionDispatchDenialManualReconciliationEvidencePacket = Readonly<{
  packet: "refund_submission_dispatch_denial_manual_reconciliation_evidence_pending";
  sourceDecisionTrust: "untrusted";
  caseSummary: "unavailable_unverified";
  evidenceCompleteness: "not_established";
  reviewStatus: "pending_authorized_human_operator";
  reviewer: "authorized_human_operator";
  assignmentAllowed: false;
  evidenceFetchAllowed: false;
  evidencePersistenceAllowed: false;
  queueingAllowed: false;
  notificationAllowed: false;
  dispatchAllowed: false;
  providerCallAllowed: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "manual_reconciliation_evidence_not_authenticated";
}>;

/**
 * Convert the #230 decision into a fixed pending evidence placeholder.
 * The input is intentionally opaque: shape checks cannot authenticate its
 * provenance and property access may invoke hostile getters or Proxy traps.
 * No case, queue item, notification, evidence read/write, or state transition
 * is created by this pure contract.
 */
export function createRefundSubmissionDispatchDenialManualReconciliationEvidencePacket(
  _manualReconciliationDecision: unknown,
): RefundSubmissionDispatchDenialManualReconciliationEvidencePacket {
  return Object.freeze({
    packet: "refund_submission_dispatch_denial_manual_reconciliation_evidence_pending",
    sourceDecisionTrust: "untrusted",
    caseSummary: "unavailable_unverified",
    evidenceCompleteness: "not_established",
    reviewStatus: "pending_authorized_human_operator",
    reviewer: "authorized_human_operator",
    assignmentAllowed: false,
    evidenceFetchAllowed: false,
    evidencePersistenceAllowed: false,
    queueingAllowed: false,
    notificationAllowed: false,
    dispatchAllowed: false,
    providerCallAllowed: false,
    acceptanceAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "manual_reconciliation_evidence_not_authenticated",
  });
}
