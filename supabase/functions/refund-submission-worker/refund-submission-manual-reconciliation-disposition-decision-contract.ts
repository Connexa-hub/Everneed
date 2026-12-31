// FIN-03 offline manual-reconciliation disposition decision boundary.
//
// Evidence-review readiness and operator disposition evidence are distinct
// predecessor decisions. Neither caller-supplied positive claims nor packet
// shape establish an authorized, correctly bound, complete disposition.
// Inputs remain opaque so hostile getters and Proxy traps are never invoked.
// This contract is pure, frozen, pending-only, and grants no capability.

export type RefundSubmissionManualReconciliationDispositionDecision = Readonly<{
  dispositionDecision: "manual_reconciliation_disposition_pending";
  evidenceReviewReadinessTrust: "unverified";
  operatorDispositionEvidenceTrust: "unverified";
  dispositionEvidenceCompleteness: "not_established";
  dispositionApproval: "not_received";
  caseBindingTrust: "unverified";
  eventOrderTrust: "unverified";
  reviewReadAllowed: false;
  operatorDispositionAllowed: false;
  dispositionApprovalAllowed: false;
  reconciliationAllowed: false;
  evidenceReadAllowed: false;
  evidenceDisclosureAllowed: false;
  evidencePersistenceAllowed: false;
  receiptIssueAllowed: false;
  receiptAcceptanceAllowed: false;
  replayConsumptionAllowed: false;
  queueingAllowed: false;
  notificationAllowed: false;
  dispatchAllowed: false;
  providerCallAllowed: false;
  refundSuccessAllowed: false;
  journalWriteAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "authoritative_operator_disposition_evidence_and_case_binding_not_verified";
}>;

/**
 * Keep both predecessor decisions opaque. Even apparently approved, complete,
 * correctly bound, or ordered caller data cannot authorize a disposition.
 * No property is read or coerced; no clock, storage, I/O, mutation, provider
 * call, queue, dispatch, journal operation, or positive outcome exists here.
 */
export function decideRefundSubmissionManualReconciliationDisposition(
  _evidenceReviewReadinessDecision: unknown,
  _operatorDispositionEvidence: unknown,
): RefundSubmissionManualReconciliationDispositionDecision {
  return Object.freeze({
    dispositionDecision: "manual_reconciliation_disposition_pending",
    evidenceReviewReadinessTrust: "unverified",
    operatorDispositionEvidenceTrust: "unverified",
    dispositionEvidenceCompleteness: "not_established",
    dispositionApproval: "not_received",
    caseBindingTrust: "unverified",
    eventOrderTrust: "unverified",
    reviewReadAllowed: false,
    operatorDispositionAllowed: false,
    dispositionApprovalAllowed: false,
    reconciliationAllowed: false,
    evidenceReadAllowed: false,
    evidenceDisclosureAllowed: false,
    evidencePersistenceAllowed: false,
    receiptIssueAllowed: false,
    receiptAcceptanceAllowed: false,
    replayConsumptionAllowed: false,
    queueingAllowed: false,
    notificationAllowed: false,
    dispatchAllowed: false,
    providerCallAllowed: false,
    refundSuccessAllowed: false,
    journalWriteAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "authoritative_operator_disposition_evidence_and_case_binding_not_verified",
  });
}
