// FIN-03 offline deny-only gate for independent root/terminal custody authority.
// Matching provenance and custody records do not establish signer identity, delegated authority,
// independence, revocation status, or trustworthy authority evidence. This contract never does.
export type BoundaryAnchorIndependentAuthorityDecision = Readonly<{
  boundaryAnchorIndependentAuthorityDecision: "boundary_anchor_independent_authority_manual_deny";
  priorCustodyProvenanceDecisionTrust: "unverified";
  rootCustodianIdentity: "unverified";
  terminalCustodianIdentity: "unverified";
  rootSignerIdentity: "unverified";
  terminalSignerIdentity: "unverified";
  rootAuthorityReference: "unverified";
  terminalAuthorityReference: "unverified";
  independentCustodianAuthority: "unverified";
  independentSignerAuthority: "unverified";
  delegationScope: "unverified";
  authorityFreshness: "unverified";
  authorityRevocationStatus: "unverified";
  authorityEvidenceIntegrity: "unverified";
  authorityEvidenceAccepted: false;
  independentCustodyAuthorityVerified: false;
  independentSignerAuthorityVerified: false;
  provenanceTrusted: false;
  custodyTrusted: false;
  evidenceAccepted: false;
  snapshotTrusted: false;
  settlementAuthorized: false;
  settlementAllowed: false;
  reconciliationClosureAllowed: false;
  closureAllowed: false;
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
  settlementSubmissionAllowed: false;
  settlementReleaseAllowed: false;
  journalWriteAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  migrationAllowed: false;
  stagingWriteAllowed: false;
  productionWriteAllowed: false;
  execution: "not_attempted";
  reason: "independent_boundary_anchor_custody_authority_not_verified";
}>;

/**
 * Both inputs are deliberately opaque. No caller-controlled property access,
 * coercion, iteration, reflection, signature verification, clock, storage, I/O,
 * mutation, provider call, queue, dispatch, migration, or execution occurs.
 * Malformed, hostile, absent, and success-looking claims all remain manual-deny.
 */
export function decideBoundaryAnchorIndependentAuthority(
  _priorCustodyProvenanceDecision: unknown,
  _independentAuthorityEvidence: unknown,
): BoundaryAnchorIndependentAuthorityDecision {
  return Object.freeze({
    boundaryAnchorIndependentAuthorityDecision: "boundary_anchor_independent_authority_manual_deny",
    priorCustodyProvenanceDecisionTrust: "unverified",
    rootCustodianIdentity: "unverified",
    terminalCustodianIdentity: "unverified",
    rootSignerIdentity: "unverified",
    terminalSignerIdentity: "unverified",
    rootAuthorityReference: "unverified",
    terminalAuthorityReference: "unverified",
    independentCustodianAuthority: "unverified",
    independentSignerAuthority: "unverified",
    delegationScope: "unverified",
    authorityFreshness: "unverified",
    authorityRevocationStatus: "unverified",
    authorityEvidenceIntegrity: "unverified",
    authorityEvidenceAccepted: false,
    independentCustodyAuthorityVerified: false,
    independentSignerAuthorityVerified: false,
    provenanceTrusted: false,
    custodyTrusted: false,
    evidenceAccepted: false,
    snapshotTrusted: false,
    settlementAuthorized: false,
    settlementAllowed: false,
    reconciliationClosureAllowed: false,
    closureAllowed: false,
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
    settlementSubmissionAllowed: false,
    settlementReleaseAllowed: false,
    journalWriteAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    migrationAllowed: false,
    stagingWriteAllowed: false,
    productionWriteAllowed: false,
    execution: "not_attempted",
    reason: "independent_boundary_anchor_custody_authority_not_verified",
  });
}
