// FIN-03 offline evidence-custody decision boundary.
//
// Evidence persistence is not proof of authentic source provenance, correct
// refund binding, ordered custody, an intact hash chain, or durable retention.
// This contract intentionally has no positive branch and never inspects inputs.
export type RefundSubmissionManualReconciliationEvidenceCustodyDecision = Readonly<{
  evidenceCustodyDecision: "manual_reconciliation_evidence_custody_pending";
  evidencePersistenceTrust: "unverified";
  sourceAuthenticity: "unverified";
  refundCaseBinding: "not_verified";
  manifestCompleteness: "not_established";
  custodyContinuity: "not_established";
  hashChainIntegrity: "not_verified";
  retentionProof: "not_verified";
  evidenceReadAllowed: false;
  evidencePersistenceAllowed: false;
  durableEvidenceWriteAllowed: false;
  evidenceExportAllowed: false;
  evidenceDisclosureAllowed: false;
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
  reason: "authoritative_evidence_provenance_case_binding_custody_integrity_and_retention_not_verified";
}>;

/**
 * Treat the prior #241 persistence decision, manifest, provenance/case-binding
 * claims, ordered custody events, and retention proof as opaque. Caller claims
 * about signatures, hashes, predecessors, ordering, matching refund fields,
 * durable storage, or retention cannot establish custody. This pure decision
 * performs no property access/coercion, hashing, clock read, storage/file/network
 * access, mutation, provider call, or other I/O. There is no positive path.
 */
export function decideRefundSubmissionManualReconciliationEvidenceCustody(
  _evidencePersistenceDecision: unknown,
  _evidenceManifest: unknown,
  _sourceProvenanceAndCaseBindingClaims: unknown,
  _orderedCustodyEventClaims: unknown,
  _retentionProof: unknown,
): RefundSubmissionManualReconciliationEvidenceCustodyDecision {
  return Object.freeze({
    evidenceCustodyDecision: "manual_reconciliation_evidence_custody_pending",
    evidencePersistenceTrust: "unverified",
    sourceAuthenticity: "unverified",
    refundCaseBinding: "not_verified",
    manifestCompleteness: "not_established",
    custodyContinuity: "not_established",
    hashChainIntegrity: "not_verified",
    retentionProof: "not_verified",
    evidenceReadAllowed: false,
    evidencePersistenceAllowed: false,
    durableEvidenceWriteAllowed: false,
    evidenceExportAllowed: false,
    evidenceDisclosureAllowed: false,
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
    reason: "authoritative_evidence_provenance_case_binding_custody_integrity_and_retention_not_verified",
  });
}
