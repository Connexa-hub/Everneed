// FIN-03 offline immutable refund-snapshot provenance and version-lineage decision.
// Inputs remain opaque: no issuer authentication, signature/digest verification,
// parent resolution, persisted-state inspection, or positive outcome is possible.
export type RefundSnapshotProvenanceVersionLineageDecision = Readonly<{
  refundSnapshotProvenanceVersionLineageDecision: "refund_snapshot_provenance_version_lineage_pending";
  priorBindingDecisionTrust: "unverified"; snapshotIssuerIdentity: "unverified";
  snapshotIssuerAuthority: "not_established"; snapshotOrigin: "unverified";
  sourceRecordIdentity: "unverified"; sourceRecordVersion: "unverified";
  snapshotIdentity: "unverified"; snapshotVersion: "unverified";
  parentSnapshotIdentity: "unverified"; parentSnapshotVersion: "unverified";
  versionPredecessor: "unverified"; versionSuccessor: "unverified";
  lineageContinuity: "unverified"; lineageCompleteness: "unverified";
  supersessionOrder: "unverified"; immutableCreationProvenance: "unverified";
  contentDigest: "unverified"; digestIntegrity: "unverified"; signatureVerification: "unverified";
  caseIdentityBinding: "unverified"; refundIdentityBinding: "unverified";
  amountCurrencyBinding: "unverified"; custodyContinuity: "unverified";
  freshness: "unverified"; revocationStatus: "unverified"; uniqueness: "unverified";
  snapshotProvenanceVerified: false; snapshotVersionLineageVerified: false; snapshotImmutable: false;
  snapshotAccepted: false; lineageAccepted: false; refundSnapshotTrusted: false;
  settlementInstructionBindingAllowed: false; settlementAuthorized: false; settlementAllowed: false;
  reconciliationClosureAllowed: false; closureAllowed: false; evidenceReadAllowed: false;
  evidenceDisclosureAllowed: false; evidencePersistenceAllowed: false; receiptIssueAllowed: false;
  receiptAcceptanceAllowed: false; replayConsumptionAllowed: false; queueingAllowed: false;
  notificationAllowed: false; dispatchAllowed: false; providerCallAllowed: false;
  settlementSubmissionAllowed: false; settlementReleaseAllowed: false; journalWriteAllowed: false;
  releaseAllowed: false; retryAllowed: false; automaticReconciliationAllowed: false;
  migrationAllowed: false; stagingWriteAllowed: false; productionWriteAllowed: false;
  execution: "not_attempted"; reason: "immutable_refund_snapshot_provenance_and_version_lineage_not_verified";
}>;
/** Opaque inputs are never read, coerced, iterated, compared, or hashed. */
export function decideRefundSnapshotProvenanceVersionLineage(
  _priorBindingDecision: unknown, _snapshotProvenanceEvidence: unknown, _versionLineageEvidence: unknown,
): RefundSnapshotProvenanceVersionLineageDecision {
  return Object.freeze({
    refundSnapshotProvenanceVersionLineageDecision: "refund_snapshot_provenance_version_lineage_pending",
    priorBindingDecisionTrust: "unverified", snapshotIssuerIdentity: "unverified",
    snapshotIssuerAuthority: "not_established", snapshotOrigin: "unverified",
    sourceRecordIdentity: "unverified", sourceRecordVersion: "unverified",
    snapshotIdentity: "unverified", snapshotVersion: "unverified",
    parentSnapshotIdentity: "unverified", parentSnapshotVersion: "unverified",
    versionPredecessor: "unverified", versionSuccessor: "unverified",
    lineageContinuity: "unverified", lineageCompleteness: "unverified",
    supersessionOrder: "unverified", immutableCreationProvenance: "unverified",
    contentDigest: "unverified", digestIntegrity: "unverified", signatureVerification: "unverified",
    caseIdentityBinding: "unverified", refundIdentityBinding: "unverified",
    amountCurrencyBinding: "unverified", custodyContinuity: "unverified",
    freshness: "unverified", revocationStatus: "unverified", uniqueness: "unverified",
    snapshotProvenanceVerified: false, snapshotVersionLineageVerified: false, snapshotImmutable: false,
    snapshotAccepted: false, lineageAccepted: false, refundSnapshotTrusted: false,
    settlementInstructionBindingAllowed: false, settlementAuthorized: false, settlementAllowed: false,
    reconciliationClosureAllowed: false, closureAllowed: false, evidenceReadAllowed: false,
    evidenceDisclosureAllowed: false, evidencePersistenceAllowed: false, receiptIssueAllowed: false,
    receiptAcceptanceAllowed: false, replayConsumptionAllowed: false, queueingAllowed: false,
    notificationAllowed: false, dispatchAllowed: false, providerCallAllowed: false,
    settlementSubmissionAllowed: false, settlementReleaseAllowed: false, journalWriteAllowed: false,
    releaseAllowed: false, retryAllowed: false, automaticReconciliationAllowed: false,
    migrationAllowed: false, stagingWriteAllowed: false, productionWriteAllowed: false,
    execution: "not_attempted", reason: "immutable_refund_snapshot_provenance_and_version_lineage_not_verified",
  });
}
