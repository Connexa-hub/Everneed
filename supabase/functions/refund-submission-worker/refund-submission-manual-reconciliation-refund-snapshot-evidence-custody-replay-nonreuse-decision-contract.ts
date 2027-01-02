// FIN-03 offline deny-only refund-snapshot evidence custody and replay nonreuse decision.
// Exact input shapes are structural checks only; no authoritative custody store or replay ledger is consulted.
type RecordValue = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_or_replay_binding_mismatch" | "custody_continuity_or_replay_nonreuse_not_verified";
export type RefundSnapshotEvidenceCustodyReplayDecision = Readonly<{
  refundSnapshotEvidenceCustodyReplayDecision: "refund_snapshot_evidence_custody_replay_manual_deny";
  priorEvidenceBindingDecisionTrust: "unverified";
  evidenceCustodyContinuity: "unverified";
  evidenceCustodianAuthority: "unverified";
  custodySequenceIntegrity: "unverified";
  custodyEventUniqueness: "unverified";
  custodyFreshness: "unverified";
  custodyRevocationStatus: "unverified";
  replayKeyNonreuse: "unverified";
  replayClaimUniqueness: "unverified";
  replayConsumptionState: "unverified";
  replayLedgerAuthority: "unverified";
  custodyFieldsCompared: false;
  replayFieldsCompared: false;
  custodyContinuityVerified: false;
  replayNonreuseVerified: false;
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
  reason: Reason;
}>;

const bindingFields = [
  "refundSnapshotEvidenceBindingDecision", "upstreamProvenanceDecisionTrust",
  "snapshotEvidenceIdentityBinding", "snapshotEvidenceVersionBinding",
  "snapshotEvidenceLineageBinding", "snapshotEvidenceAmountCurrencyBinding",
  "snapshotEvidenceReplayStatus", "identityFieldsCompared", "versionFieldsCompared",
  "lineageFieldsCompared", "amountCurrencyFieldsCompared", "replayChecked",
  "evidenceBindingMatched", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "reconciliationClosureAllowed", "closureAllowed", "evidenceReadAllowed",
  "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
  "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "settlementSubmissionAllowed",
  "settlementReleaseAllowed", "journalWriteAllowed", "releaseAllowed", "retryAllowed",
  "automaticReconciliationAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed", "execution", "reason",
] as const;
const custodyFields = [
  "snapshotIdentity", "evidenceIdentity", "evidenceDigest", "custodyEventIdentity",
  "custodianIdentity", "custodianAuthorityReference", "replayKey", "priorCustodyEventIdentity",
  "nextCustodyEventIdentity", "custodySequence", "observedAt", "recordedAt",
  "revokedAt",
] as const;
const replayFields = [
  "snapshotIdentity", "evidenceIdentity", "replayKey", "replayClaimIdentity",
  "priorClaimIdentity", "successorClaimIdentity", "claimState", "observedAt",
  "consumedAt", "expiresAt",
] as const;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readExact(value: unknown, allowed: readonly string[]): RecordValue | null {
  try {
    if (!isRecord(value)) return null;
    const keys = Reflect.ownKeys(value);
    if (keys.length !== allowed.length ||
        keys.some((key) => typeof key !== "string" || !allowed.includes(key))) return null;
    const result: RecordValue = Object.create(null);
    for (const key of allowed) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) return null;
      result[key] = descriptor.value;
    }
    return result;
  } catch {
    return null;
  }
}
function nonemptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}
function safeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function scalar(value: unknown): boolean {
  return nonemptyString(value) || safeInteger(value);
}

export function decideRefundSnapshotEvidenceCustodyReplayNonreuse(
  evidenceBindingDecision: unknown,
  custodyEvidence: unknown,
  replayEvidence: unknown,
): RefundSnapshotEvidenceCustodyReplayDecision {
  const deny = (reason: Reason): RefundSnapshotEvidenceCustodyReplayDecision => Object.freeze({
    refundSnapshotEvidenceCustodyReplayDecision: "refund_snapshot_evidence_custody_replay_manual_deny",
    priorEvidenceBindingDecisionTrust: "unverified",
    evidenceCustodyContinuity: "unverified", evidenceCustodianAuthority: "unverified",
    custodySequenceIntegrity: "unverified", custodyEventUniqueness: "unverified",
    custodyFreshness: "unverified", custodyRevocationStatus: "unverified",
    replayKeyNonreuse: "unverified", replayClaimUniqueness: "unverified",
    replayConsumptionState: "unverified", replayLedgerAuthority: "unverified",
    custodyFieldsCompared: false, replayFieldsCompared: false,
    custodyContinuityVerified: false, replayNonreuseVerified: false,
    evidenceAccepted: false, snapshotTrusted: false, settlementAuthorized: false,
    settlementAllowed: false, reconciliationClosureAllowed: false, closureAllowed: false,
    evidenceReadAllowed: false, evidenceDisclosureAllowed: false, evidencePersistenceAllowed: false,
    receiptIssueAllowed: false, receiptAcceptanceAllowed: false, replayConsumptionAllowed: false,
    queueingAllowed: false, notificationAllowed: false, dispatchAllowed: false,
    providerCallAllowed: false, settlementSubmissionAllowed: false, settlementReleaseAllowed: false,
    journalWriteAllowed: false, releaseAllowed: false, retryAllowed: false,
    automaticReconciliationAllowed: false, migrationAllowed: false, stagingWriteAllowed: false,
    productionWriteAllowed: false, execution: "not_attempted", reason,
  });
  const binding = readExact(evidenceBindingDecision, bindingFields);
  const custody = readExact(custodyEvidence, custodyFields);
  const replay = readExact(replayEvidence, replayFields);
  if (!binding || !custody || !replay) return deny("malformed_or_hostile_input");

  const bindingFalseFlags = [
    "identityFieldsCompared", "versionFieldsCompared", "lineageFieldsCompared",
    "amountCurrencyFieldsCompared", "replayChecked", "evidenceBindingMatched",
    "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
    "reconciliationClosureAllowed", "closureAllowed", "evidenceReadAllowed",
    "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
    "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
    "notificationAllowed", "dispatchAllowed", "providerCallAllowed",
    "settlementSubmissionAllowed", "settlementReleaseAllowed", "journalWriteAllowed",
    "releaseAllowed", "retryAllowed", "automaticReconciliationAllowed",
    "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed",
  ] as const;
  if (binding.refundSnapshotEvidenceBindingDecision !== "refund_snapshot_evidence_binding_manual_deny" ||
      binding.upstreamProvenanceDecisionTrust !== "unverified" ||
      binding.snapshotEvidenceIdentityBinding !== "unverified" ||
      binding.snapshotEvidenceVersionBinding !== "unverified" ||
      binding.snapshotEvidenceLineageBinding !== "unverified" ||
      binding.snapshotEvidenceAmountCurrencyBinding !== "unverified" ||
      binding.snapshotEvidenceReplayStatus !== "unverified" ||
      !bindingFalseFlags.every((key) => binding[key] === false) ||
      binding.execution !== "not_attempted" ||
      binding.reason !== "provenance_or_lineage_not_verified") {
    return deny("malformed_or_hostile_input");
  }

  const custodyStrings = [
    custody.snapshotIdentity, custody.evidenceIdentity, custody.evidenceDigest,
    custody.custodyEventIdentity, custody.custodianIdentity,
    custody.custodianAuthorityReference, custody.priorCustodyEventIdentity,
    custody.nextCustodyEventIdentity,
  ];
  const replayStrings = [
    replay.snapshotIdentity, replay.evidenceIdentity, replay.replayKey,
    replay.replayClaimIdentity, replay.priorClaimIdentity, replay.successorClaimIdentity,
    replay.claimState,
  ];
  if (!custodyStrings.every(nonemptyString) || !safeInteger(custody.custodySequence) ||
      !scalar(custody.observedAt) || !scalar(custody.recordedAt) ||
      !(custody.revokedAt === null || scalar(custody.revokedAt)) ||
      !replayStrings.every(nonemptyString) || !scalar(replay.observedAt) ||
      !(replay.consumedAt === null || scalar(replay.consumedAt)) ||
      !(replay.expiresAt === null || scalar(replay.expiresAt))) {
    return deny("malformed_or_hostile_input");
  }

  if (custody.snapshotIdentity !== replay.snapshotIdentity ||
      custody.evidenceIdentity !== replay.evidenceIdentity ||
      custody.replayKey !== replay.replayKey ||
      custody.custodyEventIdentity === custody.priorCustodyEventIdentity ||
      custody.custodyEventIdentity === custody.nextCustodyEventIdentity ||
      replay.replayClaimIdentity === replay.priorClaimIdentity ||
      replay.replayClaimIdentity === replay.successorClaimIdentity) {
    return deny("custody_or_replay_binding_mismatch");
  }
  // A structurally consistent record cannot prove custody authority, continuity,
  // revocation freshness, or global replay nonreuse without trusted persisted state.
  return deny("custody_continuity_or_replay_nonreuse_not_verified");
}
