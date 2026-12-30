// FIN-03 offline operator-review evidence packet / case-summary envelope.
//
// The #221 escalation output is opaque and untrusted. Its shape is not proof
// of provenance, authorization, evidence completeness, or permission to act.
// Since no authenticated evidence reader exists at this boundary, the packet
// deliberately contains no caller-derived case facts and remains pending.
export type RefundOperatorReviewEvidencePacket = Readonly<{
  packet: "refund_operator_review_evidence_pending";
  sourceEscalationTrust: "untrusted";
  caseSummary: "unavailable_unverified";
  evidenceCompleteness: "not_established";
  reviewStatus: "pending_authorized_human_operator";
  reviewer: "authorized_human_operator";
  assignmentAllowed: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "operator_review_evidence_not_authenticated";
}>;

/**
 * Produce a fixed, non-actionable review placeholder. The #221 input is
 * intentionally never inspected: property reads could invoke hostile getters
 * or Proxy traps and shape checks cannot authenticate escalation provenance.
 * No evidence is fetched, persisted, queued, notified, or acted upon.
 */
export function createRefundOperatorReviewEvidencePacket(
  _operatorReviewEscalation: unknown,
): RefundOperatorReviewEvidencePacket {
  return Object.freeze({
    packet: "refund_operator_review_evidence_pending",
    sourceEscalationTrust: "untrusted",
    caseSummary: "unavailable_unverified",
    evidenceCompleteness: "not_established",
    reviewStatus: "pending_authorized_human_operator",
    reviewer: "authorized_human_operator",
    assignmentAllowed: false,
    acceptanceAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "operator_review_evidence_not_authenticated",
  });
}
