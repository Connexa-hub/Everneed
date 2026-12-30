// FIN-03 offline manual/operator-review escalation decision.
//
// This downstream boundary consumes #220's decision only as opaque,
// untrusted input. #220's output shape is not a capability or authority.
// No caller-controlled property is inspected, and no positive/automatic
// financial or workflow outcome exists in this contract.
export type RefundManualOperatorReviewDecision = Readonly<{
  decision: "manual_operator_review_required";
  reviewRequired: true;
  reviewer: "authorized_human_operator";
  sourceDecisionTrust: "untrusted";
  automaticReconciliationAllowed: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  execution: "not_attempted";
  reason: "automated_refund_journal_decision_not_authoritative";
}>;

/**
 * Always require human operator review, regardless of the supplied #220
 * output. The input is intentionally opaque: inspecting shape or fields
 * cannot authenticate #220 provenance and may execute hostile getters or
 * Proxy traps. No persistence, queueing, notification, journal access,
 * provider interaction, worker execution, or state transition occurs.
 */
export function decideRefundManualOperatorReview(
  _reconciliationDecision: unknown,
): RefundManualOperatorReviewDecision {
  return Object.freeze({
    decision: "manual_operator_review_required",
    reviewRequired: true,
    reviewer: "authorized_human_operator",
    sourceDecisionTrust: "untrusted",
    automaticReconciliationAllowed: false,
    acceptanceAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    execution: "not_attempted",
    reason: "automated_refund_journal_decision_not_authoritative",
  });
}
