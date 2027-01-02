// FIN-03 offline reconciliation-closure eligibility decision boundary.
//
// An outcome-attestation decision and purported closure evidence are distinct
// predecessor inputs. Neither caller-supplied positive claims nor packet shape
// establish verified outcome, complete reconciliation, or authorized closure.
// Inputs remain opaque so hostile getters and Proxy traps are never invoked.
// This contract is pure, frozen, pending-only, and grants no capability.

export type RefundSubmissionManualReconciliationClosureEligibilityDecision = Readonly<{
  closureEligibilityDecision: "manual_reconciliation_closure_not_eligible";
  outcomeAttestationDecisionTrust: "unverified";
  closureEvidenceTrust: "unverified";
  closureEvidenceCompleteness: "not_established";
  reconciliationTrust: "unverified";
  caseBindingTrust: "unverified";
  eventOrderTrust: "unverified";
  reconciliationClosureAllowed: false;
  closureAllowed: false;
  reconciliationAllowed: false;
  outcomeVerificationAllowed: false;
  refundSuccessAllowed: false;
  refundFailureAllowed: false;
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
  journalWriteAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "authoritative_outcome_and_closure_evidence_not_verified";
}>;

/**
 * Keep the predecessor outcome-attestation decision and purported closure
 * evidence opaque. Even apparently verified, complete, matched, approved, or
 * closed caller data cannot establish eligibility. No property is read or
 * coerced; no clock, storage, I/O, mutation, provider call, queue, dispatch,
 * journal operation, or positive closure exists here.
 */
export function decideRefundSubmissionManualReconciliationClosureEligibility(
  _outcomeAttestationDecision: unknown,
  _closureEvidence: unknown,
): RefundSubmissionManualReconciliationClosureEligibilityDecision {
  return Object.freeze({
    closureEligibilityDecision: "manual_reconciliation_closure_not_eligible",
    outcomeAttestationDecisionTrust: "unverified",
    closureEvidenceTrust: "unverified",
    closureEvidenceCompleteness: "not_established",
    reconciliationTrust: "unverified",
    caseBindingTrust: "unverified",
    eventOrderTrust: "unverified",
    reconciliationClosureAllowed: false,
    closureAllowed: false,
    reconciliationAllowed: false,
    outcomeVerificationAllowed: false,
    refundSuccessAllowed: false,
    refundFailureAllowed: false,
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
    journalWriteAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "authoritative_outcome_and_closure_evidence_not_verified",
  });
}
