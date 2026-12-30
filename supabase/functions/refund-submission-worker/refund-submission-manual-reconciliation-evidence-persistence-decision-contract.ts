// FIN-03 offline evidence-provenance and persistence authorization gate.
//
// The manual-review disposition and replay-consumption decision are pending
// envelopes, not proof that source evidence is authentic, complete, bound to
// this refund, or durably retained. This boundary deliberately has no write
// capability and never inspects caller-controlled values.
export type RefundSubmissionManualReconciliationEvidencePersistenceDecision = Readonly<{
  evidencePersistenceDecision: "manual_reconciliation_evidence_persistence_pending";
  reviewDispositionTrust: "unverified";
  replayConsumptionTrust: "unverified";
  evidenceSourceTrust: "unverified";
  evidenceCompleteness: "not_established";
  refundCaseBinding: "not_verified";
  chainOfCustody: "not_established";
  retentionProof: "not_verified";
  evidenceReadAllowed: false;
  evidencePersistenceAllowed: false;
  durableEvidenceWriteAllowed: false;
  evidenceExportAllowed: false;
  evidenceDisclosureAllowed: false;
  operatorResponseAccepted: false;
  providerResponseAccepted: false;
  receiptAccepted: false;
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
  reason: "evidence_provenance_case_binding_completeness_and_durable_retention_not_verified";
}>;

/**
 * Keep the review, replay, evidence-manifest, and purported retention inputs
 * opaque. Shape, hashes, timestamps, storage keys, and caller-supplied
 * "complete/persisted" flags cannot establish provenance or chain of custody.
 * This pure offline contract performs no property access, clock read, file or
 * storage access, persistence, export, disclosure, or state mutation.
 */
export function decideRefundSubmissionManualReconciliationEvidencePersistence(
  _reviewDisposition: unknown,
  _replayConsumptionDecision: unknown,
  _evidenceManifest: unknown,
  _durableRetentionEvidence: unknown,
): RefundSubmissionManualReconciliationEvidencePersistenceDecision {
  return Object.freeze({
    evidencePersistenceDecision: "manual_reconciliation_evidence_persistence_pending",
    reviewDispositionTrust: "unverified",
    replayConsumptionTrust: "unverified",
    evidenceSourceTrust: "unverified",
    evidenceCompleteness: "not_established",
    refundCaseBinding: "not_verified",
    chainOfCustody: "not_established",
    retentionProof: "not_verified",
    evidenceReadAllowed: false,
    evidencePersistenceAllowed: false,
    durableEvidenceWriteAllowed: false,
    evidenceExportAllowed: false,
    evidenceDisclosureAllowed: false,
    operatorResponseAccepted: false,
    providerResponseAccepted: false,
    receiptAccepted: false,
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
    reason: "evidence_provenance_case_binding_completeness_and_durable_retention_not_verified",
  });
}
