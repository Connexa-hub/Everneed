// FIN-03 offline manual-reconciliation review disposition gate.
//
// The #231 evidence packet is a pending placeholder, not authenticated
// evidence, assignment, or an operator review. Keep it opaque and never
// inspect caller-controlled properties; every input yields a deny-only
// manual-review disposition.
export type RefundSubmissionManualReconciliationReviewDisposition = Readonly<{
  disposition: "manual_reconciliation_required";
  reviewRequired: true;
  reviewer: "authorized_human_operator";
  sourcePacketTrust: "untrusted";
  evidenceCompleteness: "not_established";
  operatorDecision: "not_received";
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
  reason: "manual_reconciliation_evidence_packet_not_authenticated";
}>;

/**
 * Classify the #231 packet boundary without treating its shape or contents as
 * proof. The input is intentionally opaque to avoid getters and Proxy traps.
 * This pure envelope does not create a case, assign a reviewer, fetch/store
 * evidence, queue/notify, reconcile, write a journal, or change state.
 */
export function classifyRefundSubmissionManualReconciliationReviewDisposition(
  _evidencePacket: unknown,
): RefundSubmissionManualReconciliationReviewDisposition {
  return Object.freeze({
    disposition: "manual_reconciliation_required",
    reviewRequired: true,
    reviewer: "authorized_human_operator",
    sourcePacketTrust: "untrusted",
    evidenceCompleteness: "not_established",
    operatorDecision: "not_received",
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
    reason: "manual_reconciliation_evidence_packet_not_authenticated",
  });
}
