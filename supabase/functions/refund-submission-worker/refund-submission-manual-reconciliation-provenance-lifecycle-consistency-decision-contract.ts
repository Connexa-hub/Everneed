// FIN-03 offline deny-only provenance/lifecycle consistency decision.
// Cross-record consistency is not proof of source authenticity, authority, or completeness.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "provenance_lifecycle_inconsistent" | "provenance_or_lifecycle_authority_not_verified";
export type ProvenanceLifecycleConsistencyDecision = Readonly<{
  provenanceLifecycleConsistencyDecision: "provenance_lifecycle_consistency_manual_deny";
  priorTemporalDecisionTrust: "unverified";
  provenanceFieldsCompared: false;
  lifecycleFieldsCompared: false;
  provenanceLifecycleConsistent: false;
  provenanceTrusted: false;
  lifecycleTrusted: false;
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
  "custodyAttestationReplayLedgerTemporalDecision", "priorCustodyAttestationReplayLedgerTrust",
  "attestationChronology", "revocationChronology", "replayClaimChronology", "lifecycleFieldsCompared",
  "lifecycleConsistent", "attestationTrusted", "replayLedgerTrusted", "evidenceAccepted", "snapshotTrusted",
  "settlementAuthorized", "settlementAllowed", "reconciliationClosureAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "settlementSubmissionAllowed", "settlementReleaseAllowed",
  "journalWriteAllowed", "releaseAllowed", "retryAllowed", "automaticReconciliationAllowed",
  "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const provenanceKeys = [
  "provenanceIdentity", "sourceIdentity", "sourceDigest", "sourceVersion", "predecessorIdentity",
  "successorIdentity", "provenanceState", "recordedAt", "transitionAt",
] as const;
const lifecycleKeys = [
  "lifecycleIdentity", "sourceIdentity", "sourceDigest", "sourceVersion", "lifecycleState",
  "effectiveAt", "expiresAt", "revokedAt",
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
export function decideProvenanceLifecycleConsistency(
  priorDecision: unknown, provenance: unknown, lifecycle: unknown,
): ProvenanceLifecycleConsistencyDecision {
  const deny = (reason: Reason): ProvenanceLifecycleConsistencyDecision => Object.freeze({
    provenanceLifecycleConsistencyDecision: "provenance_lifecycle_consistency_manual_deny",
    priorTemporalDecisionTrust: "unverified", provenanceFieldsCompared: false,
    lifecycleFieldsCompared: false, provenanceLifecycleConsistent: false,
    provenanceTrusted: false, lifecycleTrusted: false, evidenceAccepted: false, snapshotTrusted: false,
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
  const prov = exact(provenance, provenanceKeys);
  const life = exact(lifecycle, lifecycleKeys);
  if (!prior || !prov || !life) return deny("malformed_or_hostile_input");
  if (prior.custodyAttestationReplayLedgerTemporalDecision !== "custody_attestation_replay_ledger_temporal_manual_deny" ||
      prior.priorCustodyAttestationReplayLedgerTrust !== "unverified" ||
      prior.attestationChronology !== "unverified" || prior.revocationChronology !== "unverified" ||
      prior.replayClaimChronology !== "unverified" || prior.lifecycleFieldsCompared !== false ||
      prior.lifecycleConsistent !== false || prior.attestationTrusted !== false ||
      prior.replayLedgerTrusted !== false || capabilities.some(key => prior[key] !== false) ||
      prior.execution !== "not_attempted" ||
      prior.reason !== "custody_attestation_or_replay_ledger_authority_not_verified") {
    return deny("malformed_or_hostile_input");
  }
  if (![prov.provenanceIdentity, prov.sourceIdentity, prov.sourceDigest, prov.sourceVersion].every(nonempty) ||
      !(prov.predecessorIdentity === null || nonempty(prov.predecessorIdentity)) ||
      !(prov.successorIdentity === null || nonempty(prov.successorIdentity)) ||
      !oneOf(prov.provenanceState, ["current", "superseded", "revoked", "expired"]) ||
      !validTime(prov.recordedAt) || !(prov.transitionAt === null || validTime(prov.transitionAt)) ||
      ![life.lifecycleIdentity, life.sourceIdentity, life.sourceDigest, life.sourceVersion].every(nonempty) ||
      !oneOf(life.lifecycleState, ["active", "superseded", "revoked", "expired"]) ||
      !validTime(life.effectiveAt) || !(life.expiresAt === null || validTime(life.expiresAt)) ||
      !(life.revokedAt === null || validTime(life.revokedAt))) {
    return deny("malformed_or_hostile_input");
  }
  const recordedAt = epoch(prov.recordedAt as number | string);
  const effectiveAt = epoch(life.effectiveAt as number | string);
  const transitionAt = prov.transitionAt === null ? null : epoch(prov.transitionAt as number | string);
  const expiresAt = life.expiresAt === null ? null : epoch(life.expiresAt as number | string);
  const revokedAt = life.revokedAt === null ? null : epoch(life.revokedAt as number | string);
  if (prov.sourceIdentity !== life.sourceIdentity || prov.sourceDigest !== life.sourceDigest ||
      prov.sourceVersion !== life.sourceVersion ||
      (prov.provenanceState === "current") !== (life.lifecycleState === "active") ||
      (prov.provenanceState === "superseded") !== (life.lifecycleState === "superseded") ||
      (prov.provenanceState === "revoked") !== (life.lifecycleState === "revoked") ||
      (prov.provenanceState === "expired") !== (life.lifecycleState === "expired") ||
      effectiveAt > recordedAt) {
    return deny("provenance_lifecycle_inconsistent");
  }
  // Equality policy: effectiveAt == recordedAt is allowed. Terminal transition
  // must be strictly later than recordedAt; equality is denied. Active records
  // require recordedAt < expiresAt; expired records require recordedAt >= expiresAt.
  if (prov.provenanceState === "current" &&
      (prov.predecessorIdentity !== null || prov.successorIdentity !== null ||
       transitionAt !== null || revokedAt !== null ||
       (expiresAt !== null && recordedAt >= expiresAt))) {
    return deny("provenance_lifecycle_inconsistent");
  }
  if (prov.provenanceState === "superseded" &&
      (prov.predecessorIdentity === null || prov.successorIdentity === null ||
       transitionAt === null || transitionAt <= recordedAt || revokedAt !== null ||
       (expiresAt !== null && transitionAt >= expiresAt))) {
    return deny("provenance_lifecycle_inconsistent");
  }
  if (prov.provenanceState === "revoked" &&
      (prov.successorIdentity !== null || prov.predecessorIdentity === null ||
       transitionAt === null || revokedAt === null || transitionAt <= recordedAt ||
       revokedAt !== transitionAt || (expiresAt !== null && revokedAt > expiresAt))) {
    return deny("provenance_lifecycle_inconsistent");
  }
  if (prov.provenanceState === "expired" &&
      (prov.successorIdentity !== null || prov.predecessorIdentity === null ||
       transitionAt === null || expiresAt === null || revokedAt !== null ||
       recordedAt < expiresAt || transitionAt !== expiresAt)) {
    return deny("provenance_lifecycle_inconsistent");
  }
  return deny("provenance_or_lifecycle_authority_not_verified");
}
