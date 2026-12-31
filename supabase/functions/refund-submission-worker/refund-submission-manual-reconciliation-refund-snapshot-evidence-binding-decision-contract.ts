// FIN-03 offline immutable refund-snapshot evidence-binding decision.
// This is diagnostic and deny-only: even matching fields cannot upgrade the
// upstream #252 provenance/lineage decision, which remains unverified/pending.
type EvidenceRecord = Record<string, unknown>;
type BindingReason = "malformed_or_hostile_input" | "evidence_binding_mismatch" | "provenance_or_lineage_not_verified";
export type RefundSnapshotEvidenceBindingDecision = Readonly<{
  refundSnapshotEvidenceBindingDecision: "refund_snapshot_evidence_binding_manual_deny";
  upstreamProvenanceDecisionTrust: "unverified";
  snapshotEvidenceIdentityBinding: "unverified";
  snapshotEvidenceVersionBinding: "unverified";
  snapshotEvidenceLineageBinding: "unverified";
  snapshotEvidenceAmountCurrencyBinding: "unverified";
  snapshotEvidenceReplayStatus: "unverified";
  identityFieldsCompared: false;
  versionFieldsCompared: false;
  lineageFieldsCompared: false;
  amountCurrencyFieldsCompared: false;
  replayChecked: false;
  evidenceBindingMatched: false;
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
  reason: BindingReason | "immutable_refund_snapshot_evidence_binding_not_verified";
}>;

const requiredFields = [
  "snapshotIdentity", "snapshotVersion", "sourceRecordIdentity", "sourceRecordVersion",
  "parentSnapshotIdentity", "parentSnapshotVersion", "versionPredecessor", "versionSuccessor",
  "amountMinor", "currency", "replayKey",
] as const;

function isRecord(value: unknown): value is EvidenceRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Read only own data properties. Accessors, proxies, missing fields and hostile
// traps are caught and become a manual-deny result; getters are never invoked.
function readDataFields(value: unknown): Record<string, unknown> | null {
  try {
    if (!isRecord(value)) return null;
    const result: Record<string, unknown> = Object.create(null);
    for (const key of requiredFields) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor)) return null;
      result[key] = descriptor.value;
    }
    return result;
  } catch {
    return null;
  }
}

function sameScalar(a: unknown, b: unknown): boolean {
  return (typeof a === "string" && typeof b === "string" && a.length > 0 && a === b) ||
    (typeof a === "number" && Number.isSafeInteger(a) && a >= 0 && a === b);
}

/**
 * The #252 decision is deliberately required to remain pending/unverified.
 * This contract can detect malformed or mismatched bindings but can never
 * produce an accepted binding or positive operational capability.
 */
export function decideRefundSnapshotEvidenceBinding(
  provenanceLineageDecision: unknown,
  immutableSnapshot: unknown,
  snapshotEvidence: unknown,
): RefundSnapshotEvidenceBindingDecision {
  const deny = (reason: BindingReason | "immutable_refund_snapshot_evidence_binding_not_verified") => Object.freeze({
    refundSnapshotEvidenceBindingDecision: "refund_snapshot_evidence_binding_manual_deny" as const,
    upstreamProvenanceDecisionTrust: "unverified" as const,
    snapshotEvidenceIdentityBinding: "unverified" as const,
    snapshotEvidenceVersionBinding: "unverified" as const,
    snapshotEvidenceLineageBinding: "unverified" as const,
    snapshotEvidenceAmountCurrencyBinding: "unverified" as const,
    snapshotEvidenceReplayStatus: "unverified" as const,
    identityFieldsCompared: false as const, versionFieldsCompared: false as const,
    lineageFieldsCompared: false as const, amountCurrencyFieldsCompared: false as const,
    replayChecked: false as const, evidenceBindingMatched: false as const,
    evidenceAccepted: false as const, snapshotTrusted: false as const,
    settlementAuthorized: false as const, settlementAllowed: false as const,
    reconciliationClosureAllowed: false as const, closureAllowed: false as const,
    evidenceReadAllowed: false as const, evidenceDisclosureAllowed: false as const,
    evidencePersistenceAllowed: false as const, receiptIssueAllowed: false as const,
    receiptAcceptanceAllowed: false as const, replayConsumptionAllowed: false as const,
    queueingAllowed: false as const, notificationAllowed: false as const,
    dispatchAllowed: false as const, providerCallAllowed: false as const,
    settlementSubmissionAllowed: false as const, settlementReleaseAllowed: false as const,
    journalWriteAllowed: false as const, releaseAllowed: false as const, retryAllowed: false as const,
    automaticReconciliationAllowed: false as const, migrationAllowed: false as const,
    stagingWriteAllowed: false as const, productionWriteAllowed: false as const,
    execution: "not_attempted" as const, reason,
  });

  const snapshot = readDataFields(immutableSnapshot);
  const evidence = readDataFields(snapshotEvidence);
  if (!snapshot || !evidence) return deny("malformed_or_hostile_input");

  // Require the exact #252 pending contract marker and explicitly unverified
  // provenance/lineage status. No caller-supplied approval marker is trusted.
  try {
    if (!isRecord(provenanceLineageDecision)) return deny("malformed_or_hostile_input");
    const marker = Object.getOwnPropertyDescriptor(provenanceLineageDecision, "refundSnapshotProvenanceVersionLineageDecision");
    const provenance = Object.getOwnPropertyDescriptor(provenanceLineageDecision, "snapshotProvenanceVerified");
    const lineage = Object.getOwnPropertyDescriptor(provenanceLineageDecision, "snapshotVersionLineageVerified");
    const snapshotAccepted = Object.getOwnPropertyDescriptor(provenanceLineageDecision, "snapshotAccepted");
    const lineageAccepted = Object.getOwnPropertyDescriptor(provenanceLineageDecision, "lineageAccepted");
    const trusted = Object.getOwnPropertyDescriptor(provenanceLineageDecision, "refundSnapshotTrusted");
    if (!marker || !("value" in marker) || marker.value !== "refund_snapshot_provenance_version_lineage_pending" ||
        !provenance || !("value" in provenance) || provenance.value !== false ||
        !lineage || !("value" in lineage) || lineage.value !== false ||
        !snapshotAccepted || !("value" in snapshotAccepted) || snapshotAccepted.value !== false ||
        !lineageAccepted || !("value" in lineageAccepted) || lineageAccepted.value !== false ||
        !trusted || !("value" in trusted) || trusted.value !== false) return deny("malformed_or_hostile_input");
  } catch { return deny("malformed_or_hostile_input"); }

  const identity = ["snapshotIdentity", "sourceRecordIdentity"] as const;
  const versions = ["snapshotVersion", "sourceRecordVersion"] as const;
  const lineage = ["parentSnapshotIdentity", "parentSnapshotVersion", "versionPredecessor", "versionSuccessor"] as const;
  const amounts = ["amountMinor", "currency"] as const;
  const equal = (keys: readonly string[]) => keys.every((key) => sameScalar(snapshot[key], evidence[key]));
  const snapshotEvidencePair = [snapshot, evidence];
  if (snapshotEvidencePair.some((record) => !sameScalar(record.snapshotIdentity, record.snapshotIdentity) ||
      !sameScalar(record.sourceRecordIdentity, record.sourceRecordIdentity) ||
      !sameScalar(record.snapshotVersion, record.snapshotVersion) ||
      !sameScalar(record.sourceRecordVersion, record.sourceRecordVersion) ||
      !sameScalar(record.amountMinor, record.amountMinor) ||
      !sameScalar(record.currency, record.currency) ||
      !sameScalar(record.replayKey, record.replayKey))) return deny("malformed_or_hostile_input");
  if (!equal(identity) || !equal(versions) || !equal(lineage) || !equal(amounts) || snapshot.replayKey !== evidence.replayKey) {
    return deny("evidence_binding_mismatch");
  }
  // A match is not acceptance: #252 has not verified provenance/lineage, and
  // this slice has no replay ledger or persisted evidence authority.
  return deny("provenance_or_lineage_not_verified");
}
