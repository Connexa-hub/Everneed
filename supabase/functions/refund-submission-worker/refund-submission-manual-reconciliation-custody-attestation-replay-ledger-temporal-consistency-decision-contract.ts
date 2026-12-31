// FIN-03 offline deny-only custody-attestation and replay-ledger temporal-consistency decision.
// Shape and chronology checks are not proof of signer authenticity, authority, freshness, or ledger completeness.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "attestation_lifecycle_inconsistent" | "replay_claim_lifecycle_inconsistent" | "custody_attestation_or_replay_ledger_authority_not_verified";
export type CustodyAttestationReplayLedgerTemporalDecision = Readonly<{
  custodyAttestationReplayLedgerTemporalDecision: "custody_attestation_replay_ledger_temporal_manual_deny";
  priorCustodyAttestationReplayLedgerTrust: "unverified";
  attestationChronology: "unverified";
  revocationChronology: "unverified";
  replayClaimChronology: "unverified";
  lifecycleFieldsCompared: false;
  lifecycleConsistent: false;
  attestationTrusted: false;
  replayLedgerTrusted: false;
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
  "refundSnapshotCustodyAttestationReplayLedgerDecision", "priorCustodyReplayDecisionTrust",
  "custodyAttestationAuthenticity", "custodyAttestationAuthority", "custodyAttestationFreshness",
  "custodyAttestationRevocation", "replayLedgerAuthority", "replayLedgerFreshness", "replayLedgerUniqueness",
  "custodyAttestationFieldsCompared", "replayLedgerFieldsCompared", "custodyAttestationVerified",
  "replayLedgerBindingVerified", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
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
  "ledgerIdentity", "snapshotIdentity", "evidenceIdentity", "evidenceDigest", "custodyEventIdentity",
  "replayKey", "replayClaimIdentity", "ledgerEntryIdentity", "ledgerSequence", "claimState",
  "observedAt", "consumedAt", "expiresAt", "ledgerBindingState",
] as const;
const capabilities = [
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "reconciliationClosureAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed",
  "settlementSubmissionAllowed", "settlementReleaseAllowed", "journalWriteAllowed", "releaseAllowed",
  "retryAllowed", "automaticReconciliationAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed",
] as const;
function exact(value: unknown, keys: readonly string[]): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k))) return null;
    const out: Obj = Object.create(null);
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) return null;
      out[key] = descriptor.value;
    }
    return out;
  } catch { return null; }
}
const validTime = (value: unknown): value is number | string => {
  if (typeof value === "number") return Number.isSafeInteger(value) && value >= 0;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === (value.length === 20 ? value.replace("Z", ".000Z") : value);
};
const epoch = (value: number | string): number => typeof value === "number" ? value : Date.parse(value);
const nonempty = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.trim() === value;
const oneOf = (value: unknown, values: readonly string[]): value is string => typeof value === "string" && values.includes(value);
export function decideCustodyAttestationReplayLedgerTemporalConsistency(
  priorDecision: unknown, custodyAttestation: unknown, replayLedgerBinding: unknown,
): CustodyAttestationReplayLedgerTemporalDecision {
  const deny = (reason: Reason): CustodyAttestationReplayLedgerTemporalDecision => Object.freeze({
    custodyAttestationReplayLedgerTemporalDecision: "custody_attestation_replay_ledger_temporal_manual_deny",
    priorCustodyAttestationReplayLedgerTrust: "unverified", attestationChronology: "unverified",
    revocationChronology: "unverified", replayClaimChronology: "unverified",
    lifecycleFieldsCompared: false, lifecycleConsistent: false, attestationTrusted: false,
    replayLedgerTrusted: false, evidenceAccepted: false, snapshotTrusted: false,
    settlementAuthorized: false, settlementAllowed: false, reconciliationClosureAllowed: false,
    closureAllowed: false, evidenceReadAllowed: false, evidenceDisclosureAllowed: false,
    evidencePersistenceAllowed: false, receiptIssueAllowed: false, receiptAcceptanceAllowed: false,
    replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false,
    dispatchAllowed: false, providerCallAllowed: false, settlementSubmissionAllowed: false,
    settlementReleaseAllowed: false, journalWriteAllowed: false, releaseAllowed: false,
    retryAllowed: false, automaticReconciliationAllowed: false, migrationAllowed: false,
    stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted", reason,
  });
  const prior = exact(priorDecision, priorKeys);
  const att = exact(custodyAttestation, attestationKeys);
  const ledger = exact(replayLedgerBinding, ledgerKeys);
  if (!prior || !att || !ledger) return deny("malformed_or_hostile_input");
  if (prior.refundSnapshotCustodyAttestationReplayLedgerDecision !== "refund_snapshot_custody_attestation_replay_ledger_manual_deny" ||
      prior.priorCustodyReplayDecisionTrust !== "unverified" ||
      prior.custodyAttestationAuthenticity !== "unverified" || prior.custodyAttestationAuthority !== "unverified" ||
      prior.custodyAttestationFreshness !== "unverified" || prior.custodyAttestationRevocation !== "unverified" ||
      prior.replayLedgerAuthority !== "unverified" || prior.replayLedgerFreshness !== "unverified" ||
      prior.replayLedgerUniqueness !== "unverified" || prior.custodyAttestationFieldsCompared !== false ||
      prior.replayLedgerFieldsCompared !== false || prior.custodyAttestationVerified !== false ||
      prior.replayLedgerBindingVerified !== false || capabilities.some(key => prior[key] !== false) ||
      prior.execution !== "not_attempted" || prior.reason !== "custody_attestation_or_replay_ledger_authority_not_verified") {
    return deny("malformed_or_hostile_input");
  }
  if (![att.attestationIdentity, att.snapshotIdentity, att.evidenceIdentity, att.evidenceDigest,
       att.custodyEventIdentity, att.custodianIdentity, att.authorityReference, att.replayKey].every(nonempty) ||
      ![att.attestedAt, att.validFrom].every(validTime) ||
      !(att.validUntil === null || validTime(att.validUntil)) ||
      !(att.revokedAt === null || validTime(att.revokedAt)) ||
      !oneOf(att.attestationState, ["active", "revoked", "expired", "superseded"]) ||
      ![ledger.ledgerIdentity, ledger.snapshotIdentity, ledger.evidenceIdentity, ledger.evidenceDigest,
       ledger.custodyEventIdentity, ledger.replayKey, ledger.replayClaimIdentity, ledger.ledgerEntryIdentity].every(nonempty) ||
      !validTime(ledger.observedAt) || !(ledger.consumedAt === null || validTime(ledger.consumedAt)) ||
      !(ledger.expiresAt === null || validTime(ledger.expiresAt)) ||
      !oneOf(ledger.claimState, ["pending", "consumed", "rejected", "expired"]) ||
      !oneOf(ledger.ledgerBindingState, ["present", "incomplete", "conflicted", "revoked"]) ||
      typeof ledger.ledgerSequence !== "number" || !Number.isSafeInteger(ledger.ledgerSequence) || ledger.ledgerSequence < 0) {
    return deny("malformed_or_hostile_input");
  }
  const validFrom = epoch(att.validFrom as number | string);
  const attestedAt = epoch(att.attestedAt as number | string);
  const validUntil = att.validUntil === null ? null : epoch(att.validUntil as number | string);
  const revokedAt = att.revokedAt === null ? null : epoch(att.revokedAt as number | string);
  if ((validUntil !== null && validUntil < validFrom) || attestedAt < validFrom ||
      (validUntil !== null && attestedAt > validUntil)) {
    return deny("attestation_lifecycle_inconsistent");
  }
  if ((att.attestationState === "revoked") !== (revokedAt !== null) ||
      (revokedAt !== null && (revokedAt < attestedAt || revokedAt < validFrom ||
        (validUntil !== null && revokedAt > validUntil))) ||
      (att.attestationState === "expired" && validUntil === null)) {
    return deny("attestation_lifecycle_inconsistent");
  }
  const observedAt = epoch(ledger.observedAt as number | string);
  const consumedAt = ledger.consumedAt === null ? null : epoch(ledger.consumedAt as number | string);
  const expiresAt = ledger.expiresAt === null ? null : epoch(ledger.expiresAt as number | string);
  // Equality policy: replay observation must be strictly before attestation
  // validUntil and revokedAt. Equality at either boundary is denied; null means
  // that particular upper bound is absent (not inferred).
  if (observedAt < attestedAt ||
      (validUntil !== null && observedAt >= validUntil) ||
      (revokedAt !== null && observedAt >= revokedAt) ||
      (expiresAt !== null && expiresAt < observedAt) ||
      (ledger.claimState === "consumed") !== (consumedAt !== null) ||
      (consumedAt !== null && (consumedAt < observedAt || (expiresAt !== null && consumedAt > expiresAt))) ||
      (ledger.claimState === "expired" && expiresAt === null)) {
    return deny("replay_claim_lifecycle_inconsistent");
  }
  if (att.snapshotIdentity !== ledger.snapshotIdentity || att.evidenceIdentity !== ledger.evidenceIdentity ||
      att.evidenceDigest !== ledger.evidenceDigest || att.custodyEventIdentity !== ledger.custodyEventIdentity ||
      att.replayKey !== ledger.replayKey) {
    return deny("malformed_or_hostile_input");
  }
  return deny("custody_attestation_or_replay_ledger_authority_not_verified");
}
