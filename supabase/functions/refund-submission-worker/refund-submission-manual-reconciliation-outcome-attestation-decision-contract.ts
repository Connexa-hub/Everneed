// FIN-03 offline refund outcome-attestation decision boundary.
//
// A manual-reconciliation disposition and purported outcome-attestation
// evidence are separate predecessor inputs. Their presence, shape, or
// caller-supplied positive claims cannot establish an authoritative outcome.
// Inputs remain opaque so hostile getters and Proxy traps are never invoked.
// This contract is pure, frozen, pending-only, and grants no capability.

export type RefundSubmissionManualReconciliationOutcomeAttestationDecision = Readonly<{
  outcomeAttestationDecision: "manual_reconciliation_outcome_attestation_pending";
  dispositionDecisionTrust: "unverified";
  outcomeAttestationTrust: "unverified";
  outcomeEvidenceCompleteness: "not_established";
  outcomeVerification: "not_verified";
  caseBindingTrust: "unverified";
  eventOrderTrust: "unverified";
  outcomeAttestationAllowed: false;
  outcomeVerificationAllowed: false;
  providerOutcomeTrustAllowed: false;
  refundSuccessAllowed: false;
  refundFailureAllowed: false;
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
  journalWriteAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "authoritative_outcome_attestation_and_case_binding_not_verified";
}>;

/**
 * Keep the disposition decision and purported outcome evidence opaque. Even
 * apparently verified, matched, complete, approved, or successful caller data
 * cannot attest a refund outcome. No property is read or coerced; no clock,
 * storage, I/O, mutation, provider call, queue, dispatch, journal operation,
 * or positive outcome exists here.
 */
export function decideRefundSubmissionManualReconciliationOutcomeAttestation(
  _dispositionDecision: unknown,
  _outcomeAttestationEvidence: unknown,
): RefundSubmissionManualReconciliationOutcomeAttestationDecision {
  return Object.freeze({
    outcomeAttestationDecision: "manual_reconciliation_outcome_attestation_pending",
    dispositionDecisionTrust: "unverified",
    outcomeAttestationTrust: "unverified",
    outcomeEvidenceCompleteness: "not_established",
    outcomeVerification: "not_verified",
    caseBindingTrust: "unverified",
    eventOrderTrust: "unverified",
    outcomeAttestationAllowed: false,
    outcomeVerificationAllowed: false,
    providerOutcomeTrustAllowed: false,
    refundSuccessAllowed: false,
    refundFailureAllowed: false,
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
    journalWriteAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "authoritative_outcome_attestation_and_case_binding_not_verified",
  });
}
