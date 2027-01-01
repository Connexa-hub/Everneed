// FIN-03 offline manual-reconciliation evidence review-readiness boundary.
//
// Custody, operator-response authorization, provider provenance, replay
// consumption, and receipt acceptance are separate pending decisions. Their
// presence or caller-supplied positive claims do not establish that an
// authorized operator may inspect or disposition a refund evidence packet.
// This contract is intentionally opaque-input, frozen, and deny-only.

export type RefundSubmissionManualReconciliationEvidenceReviewReadinessDecision = Readonly<{
  evidenceReviewReadiness: "manual_reconciliation_evidence_review_pending";
  custodyDecisionTrust: "unverified";
  operatorAuthorizationTrust: "unverified";
  providerProvenanceTrust: "unverified";
  replayConsumptionTrust: "unverified";
  receiptAcceptanceTrust: "unverified";
  evidenceReviewAllowed: false;
  evidenceReadAllowed: false;
  evidenceDisclosureAllowed: false;
  operatorDispositionAllowed: false;
  reconciliationAllowed: false;
  evidencePersistenceAllowed: false;
  receiptIssueAllowed: false;
  receiptAcceptanceAllowed: false;
  replayConsumptionAllowed: false;
  queueingAllowed: false;
  notificationAllowed: false;
  providerCallAllowed: false;
  dispatchAllowed: false;
  refundSuccessAllowed: false;
  journalWriteAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "authoritative_custody_operator_authority_provider_provenance_replay_and_receipt_acceptance_not_verified";
}>;

/**
 * Keep each predecessor decision opaque. A caller-supplied "verified",
 * "accepted", "authorized", "consumed", or "complete" property cannot make
 * evidence review ready. No input property is read or coerced; no clock,
 * storage, hashing, file/network/DB I/O, mutation, provider call, queue,
 * dispatch, journal operation, or positive path exists here.
 */
export function decideRefundSubmissionManualReconciliationEvidenceReviewReadiness(
  _evidenceCustodyDecision: unknown,
  _operatorResponseAuthorizationDecision: unknown,
  _providerResponseProvenanceDecision: unknown,
  _replayConsumptionDecision: unknown,
  _receiptAcceptanceDecision: unknown,
): RefundSubmissionManualReconciliationEvidenceReviewReadinessDecision {
  return Object.freeze({
    evidenceReviewReadiness: "manual_reconciliation_evidence_review_pending",
    custodyDecisionTrust: "unverified",
    operatorAuthorizationTrust: "unverified",
    providerProvenanceTrust: "unverified",
    replayConsumptionTrust: "unverified",
    receiptAcceptanceTrust: "unverified",
    evidenceReviewAllowed: false,
    evidenceReadAllowed: false,
    evidenceDisclosureAllowed: false,
    operatorDispositionAllowed: false,
    reconciliationAllowed: false,
    evidencePersistenceAllowed: false,
    receiptIssueAllowed: false,
    receiptAcceptanceAllowed: false,
    replayConsumptionAllowed: false,
    queueingAllowed: false,
    notificationAllowed: false,
    providerCallAllowed: false,
    dispatchAllowed: false,
    refundSuccessAllowed: false,
    journalWriteAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "authoritative_custody_operator_authority_provider_provenance_replay_and_receipt_acceptance_not_verified",
  });
}
