// FIN-03 offline dispatch-denial receipt manual-reconciliation escalation.
//
// #229's acceptance decision is not authenticated evidence or an operator
// capability. This downstream boundary always routes the unresolved outcome
// to human review in its decision envelope and denies every automated action.
export type RefundSubmissionDispatchDenialManualReconciliationDecision = Readonly<{
  decision: "manual_reconciliation_required";
  reviewRequired: true;
  reviewer: "authorized_human_operator";
  sourceAcceptanceTrust: "untrusted";
  dispatchDenialReceiptAccepted: false;
  manualReconciliationRequired: true;
  automaticReconciliationAllowed: false;
  dispatchAllowed: false;
  providerCallAllowed: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  execution: "not_attempted";
  reason: "dispatch_denial_receipt_acceptance_not_authoritative";
}>;

/**
 * Escalate the #229 outcome to a manual-review requirement without inspecting
 * caller-controlled input. This is only a frozen decision envelope: it does
 * not create a case, enqueue work, notify an operator, reconcile a refund, or
 * change state. Hostile getters and Proxy traps remain inert.
 */
export function decideRefundSubmissionDispatchDenialManualReconciliation(
  _acceptanceDecision: unknown,
): RefundSubmissionDispatchDenialManualReconciliationDecision {
  return Object.freeze({
    decision: "manual_reconciliation_required",
    reviewRequired: true,
    reviewer: "authorized_human_operator",
    sourceAcceptanceTrust: "untrusted",
    dispatchDenialReceiptAccepted: false,
    manualReconciliationRequired: true,
    automaticReconciliationAllowed: false,
    dispatchAllowed: false,
    providerCallAllowed: false,
    acceptanceAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    execution: "not_attempted",
    reason: "dispatch_denial_receipt_acceptance_not_authoritative",
  });
}
