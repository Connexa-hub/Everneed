// FIN-03 offline deny-only custody-attestation and replay-ledger binding decision.
// No signature verification, authoritative ledger read, provider call, or execution is performed.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_attestation_binding_mismatch" | "replay_ledger_binding_mismatch" | "custody_attestation_or_replay_ledger_authority_not_verified";
export type RefundSnapshotCustodyAttestationReplayLedgerDecision = Readonly<{
  refundSnapshotCustodyAttestationReplayLedgerDecision: "refund_snapshot_custody_attestation_replay_ledger_manual_deny";
  priorCustodyReplayDecisionTrust: "unverified";
  custodyAttestationAuthenticity: "unverified";
  custodyAttestationAuthority: "unverified";
  custodyAttestationFreshness: "unverified";
  custodyAttestationRevocation: "unverified";
  replayLedgerAuthority: "unverified";
  replayLedgerFreshness: "unverified";
  replayLedgerUniqueness: "unverified";
  custodyAttestationFieldsCompared: false;
  replayLedgerFieldsCompared: false;
  custodyAttestationVerified: false;
  replayLedgerBindingVerified: false;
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
const priorKeys = [
  "refundSnapshotEvidenceCustodyReplayDecision", "priorEvidenceBindingDecisionTrust",
  "evidenceCustodyContinuity", "evidenceCustodianAuthority", "custodySequenceIntegrity",
  "custodyEventUniqueness", "custodyFreshness", "custodyRevocationStatus", "replayKeyNonreuse",
  "replayClaimUniqueness", "replayConsumptionState", "replayLedgerAuthority",
  "custodyFieldsCompared", "replayFieldsCompared", "custodyContinuityVerified",
  "replayNonreuseVerified", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "reconciliationClosureAllowed", "closureAllowed", "evidenceReadAllowed",
  "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "settlementSubmissionAllowed", "settlementReleaseAllowed",
  "journalWriteAllowed", "releaseAllowed", "retryAllowed", "automaticReconciliationAllowed",
  "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const attestationKeys = [
  "attestationIdentity", "snapshotIdentity", "evidenceIdentity", "evidenceDigest",
  "custodyEventIdentity", "custodianIdentity", "authorityReference", "replayKey", "attestedAt",
  "validFrom", "validUntil", "revokedAt", "attestationState",
] as const;
const ledgerKeys = [
  "ledgerIdentity", "snapshotIdentity", "evidenceIdentity", "evidenceDigest", "custodyEventIdentity", "replayKey",
  "replayClaimIdentity", "ledgerEntryIdentity", "ledgerSequence", "claimState",
  "observedAt", "consumedAt", "expiresAt", "ledgerBindingState",
] as const;
function exact(value: unknown, keys: readonly string[]): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k))) return null;
    const out: Obj = Object.create(null);
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(value, key);
      if (!d || !("value" in d) || !d.enumerable) return null;
      out[key] = d.value;
    }
    return out;
  } catch { return null; }
}
const str = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
const time = (v: unknown): v is number | string => {
  if (typeof v === "number") return Number.isSafeInteger(v) && v >= 0;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)) return false;
  const parsed = Date.parse(v);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === (v.length === 20 ? v.replace("Z", ".000Z") : v);
};
const oneOf = (v: unknown, allowed: readonly string[]): v is string => typeof v === "string" && allowed.includes(v);
const allFalse = (o: Obj, keys: readonly string[]) => keys.every(k => o[k] === false);
const capabilityKeys = [
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "reconciliationClosureAllowed", "closureAllowed", "evidenceReadAllowed",
  "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "settlementSubmissionAllowed", "settlementReleaseAllowed",
  "journalWriteAllowed", "releaseAllowed", "retryAllowed", "automaticReconciliationAllowed",
  "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed",
] as const;
export function decideRefundSnapshotCustodyAttestationReplayLedgerBinding(
  priorDecision: unknown, custodyAttestation: unknown, replayLedgerBinding: unknown,
): RefundSnapshotCustodyAttestationReplayLedgerDecision {
  const deny = (reason: Reason): RefundSnapshotCustodyAttestationReplayLedgerDecision => Object.freeze({
    refundSnapshotCustodyAttestationReplayLedgerDecision: "refund_snapshot_custody_attestation_replay_ledger_manual_deny",
    priorCustodyReplayDecisionTrust: "unverified", custodyAttestationAuthenticity: "unverified",
    custodyAttestationAuthority: "unverified", custodyAttestationFreshness: "unverified",
    custodyAttestationRevocation: "unverified", replayLedgerAuthority: "unverified",
    replayLedgerFreshness: "unverified", replayLedgerUniqueness: "unverified",
    custodyAttestationFieldsCompared: false, replayLedgerFieldsCompared: false,
    custodyAttestationVerified: false, replayLedgerBindingVerified: false,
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
  const prior = exact(priorDecision, priorKeys);
  const att = exact(custodyAttestation, attestationKeys);
  const ledger = exact(replayLedgerBinding, ledgerKeys);
  if (!prior || !att || !ledger) return deny("malformed_or_hostile_input");
  if (prior.refundSnapshotEvidenceCustodyReplayDecision !== "refund_snapshot_evidence_custody_replay_manual_deny" ||
      prior.priorEvidenceBindingDecisionTrust !== "unverified" ||
      prior.evidenceCustodyContinuity !== "unverified" || prior.evidenceCustodianAuthority !== "unverified" ||
      prior.custodySequenceIntegrity !== "unverified" || prior.custodyEventUniqueness !== "unverified" ||
      prior.custodyFreshness !== "unverified" || prior.custodyRevocationStatus !== "unverified" ||
      prior.replayKeyNonreuse !== "unverified" || prior.replayClaimUniqueness !== "unverified" ||
      prior.replayConsumptionState !== "unverified" || prior.replayLedgerAuthority !== "unverified" ||
      !allFalse(prior, capabilityKeys) || prior.custodyFieldsCompared !== false ||
      prior.replayFieldsCompared !== false || prior.custodyContinuityVerified !== false ||
      prior.replayNonreuseVerified !== false || prior.execution !== "not_attempted" ||
      prior.reason !== "custody_continuity_or_replay_nonreuse_not_verified") {
    return deny("malformed_or_hostile_input");
  }
  if (![att.attestationIdentity, att.snapshotIdentity, att.evidenceIdentity, att.evidenceDigest,
       att.custodyEventIdentity, att.custodianIdentity, att.authorityReference, att.replayKey, att.attestationState].every(str) ||
      ![att.attestedAt, att.validFrom].every(time) ||
      !(att.validUntil === null || time(att.validUntil)) ||
      !(att.revokedAt === null || time(att.revokedAt)) ||
      !oneOf(att.attestationState, ["active", "revoked", "expired", "superseded"]) ||
      ![ledger.ledgerIdentity, ledger.snapshotIdentity, ledger.evidenceIdentity, ledger.evidenceDigest, ledger.custodyEventIdentity, ledger.replayKey,
       ledger.replayClaimIdentity, ledger.ledgerEntryIdentity, ledger.claimState, ledger.ledgerBindingState].every(str) ||
      !time(ledger.observedAt) ||
      !oneOf(ledger.claimState, ["pending", "consumed", "rejected", "expired"]) ||
      !oneOf(ledger.ledgerBindingState, ["present", "incomplete", "conflicted", "revoked"]) ||
      !(ledger.ledgerSequence !== null && typeof ledger.ledgerSequence === "number" &&
        Number.isSafeInteger(ledger.ledgerSequence) && ledger.ledgerSequence >= 0) ||
      !(ledger.consumedAt === null || time(ledger.consumedAt)) ||
      !(ledger.expiresAt === null || time(ledger.expiresAt))) {
    return deny("malformed_or_hostile_input");
  }
  if (att.snapshotIdentity !== ledger.snapshotIdentity || att.evidenceIdentity !== ledger.evidenceIdentity ||
      att.evidenceDigest !== ledger.evidenceDigest || att.custodyEventIdentity !== ledger.custodyEventIdentity) {
    return deny("custody_attestation_binding_mismatch");
  }
  // Keep explicit runtime guards here: the structural string predicate above is
  // intentionally opaque to TypeScript control-flow analysis.
  if (typeof ledger.replayKey !== "string" || typeof ledger.replayClaimIdentity !== "string" ||
      typeof ledger.ledgerEntryIdentity !== "string") {
    return deny("malformed_or_hostile_input");
  }
  if (att.replayKey !== ledger.replayKey || ledger.replayKey.length === 0 ||
      ledger.replayClaimIdentity.length === 0 || ledger.ledgerEntryIdentity.length === 0) {
    return deny("replay_ledger_binding_mismatch");
  }
  // Input shape and cross-binding are not proof of signer authenticity, authority,
  // freshness/revocation, ledger completeness, or global replay-key uniqueness.
  return deny("custody_attestation_or_replay_ledger_authority_not_verified");
}
