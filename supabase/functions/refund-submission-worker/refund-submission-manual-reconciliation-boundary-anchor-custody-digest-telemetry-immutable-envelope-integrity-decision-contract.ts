// FIN-03 offline deny-only gate: validate runtime immutability of the prior custody-digest telemetry envelope.
// This proves only that the prior decision object is frozen with exact data descriptors; it does not verify evidence or custody.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_digest_telemetry_immutable_envelope_integrity_not_verified";
const keys = [
  "boundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision",
  "priorConsistencyDecisionChecked", "priorTelemetryEnvelopeConsistent", "decisionEnvelopeCompletenessChecked",
  "evidenceDigestFormat", "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed",
  "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const caps = keys.filter(k => k.endsWith("Allowed") || ["authorityVerified", "delegationVerified", "provenanceTrusted",
  "custodyTrusted", "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "snapshotTrusted"].includes(k));
export type BoundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision = Readonly<{
  boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision:
    "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny";
  priorEnvelopeIntegrityChecked: boolean; priorEnvelopeIntegrityValid: boolean;
  decisionEnvelopeIntegrityChecked: boolean; evidenceDigestFormat: "unverified";
  authorityVerified: false; delegationVerified: false; provenanceTrusted: false; custodyTrusted: false;
  custodyAttestationTrusted: false; evidenceAccepted: false; snapshotTrusted: false;
  settlementAuthorized: false; settlementAllowed: false; closureAllowed: false; evidenceReadAllowed: false;
  evidenceDisclosureAllowed: false; evidencePersistenceAllowed: false; receiptIssueAllowed: false;
  receiptAcceptanceAllowed: false; replayConsumptionAllowed: false; queueingAllowed: false;
  notificationAllowed: false; dispatchAllowed: false; providerCallAllowed: false; releaseAllowed: false;
  retryAllowed: false; migrationAllowed: false; stagingWriteAllowed: false; productionWriteAllowed: false;
  execution: "not_attempted"; reason: Reason;
}>;
function exactFrozen(value: unknown): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype || !Object.isFrozen(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k as typeof keys[number]))) return null;
    const out: Obj = Object.create(null);
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(value, key);
      if (!d || !("value" in d) || !d.enumerable || d.writable || d.configurable) return null;
      const t = typeof d.value;
      if (d.value !== null && t !== "string" && t !== "boolean" && t !== "number") return null;
      out[key] = d.value;
    }
    return out;
  } catch { return null; }
}
export function decideBoundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrity(input: unknown):
  BoundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision {
  const deny = (reason: Reason, checked = false, valid = false, complete = false) => Object.freeze({
    boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision:
      "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny" as const,
    priorEnvelopeIntegrityChecked: checked, priorEnvelopeIntegrityValid: valid,
    decisionEnvelopeIntegrityChecked: complete, evidenceDigestFormat: "unverified" as const,
    authorityVerified: false as const, delegationVerified: false as const, provenanceTrusted: false as const,
    custodyTrusted: false as const, custodyAttestationTrusted: false as const, evidenceAccepted: false as const,
    snapshotTrusted: false as const, settlementAuthorized: false as const, settlementAllowed: false as const,
    closureAllowed: false as const, evidenceReadAllowed: false as const, evidenceDisclosureAllowed: false as const,
    evidencePersistenceAllowed: false as const, receiptIssueAllowed: false as const, receiptAcceptanceAllowed: false as const,
    replayConsumptionAllowed: false as const, queueingAllowed: false as const, notificationAllowed: false as const,
    dispatchAllowed: false as const, providerCallAllowed: false as const, releaseAllowed: false as const,
    retryAllowed: false as const, migrationAllowed: false as const, stagingWriteAllowed: false as const,
    productionWriteAllowed: false as const, execution: "not_attempted" as const, reason,
  });
  const prior = exactFrozen(input);
  if (!prior || prior.boundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision !==
      "boundary_anchor_custody_digest_telemetry_consistency_envelope_completeness_manual_deny" ||
    prior.evidenceDigestFormat !== "unverified" || prior.execution !== "not_attempted" ||
    caps.some(k => prior[k] !== false) ||
    typeof prior.priorConsistencyDecisionChecked !== "boolean" ||
    typeof prior.priorTelemetryEnvelopeConsistent !== "boolean" ||
    typeof prior.decisionEnvelopeCompletenessChecked !== "boolean") return deny("malformed_or_hostile_input");
  const malformed = prior.priorConsistencyDecisionChecked === false &&
    prior.priorTelemetryEnvelopeConsistent === false && prior.decisionEnvelopeCompletenessChecked === false &&
    prior.reason === "malformed_or_hostile_input";
  const complete = prior.priorConsistencyDecisionChecked === true &&
    prior.priorTelemetryEnvelopeConsistent === true && prior.decisionEnvelopeCompletenessChecked === true &&
    prior.reason === "custody_digest_telemetry_consistency_envelope_completeness_not_verified";
  if (!malformed && !complete) return deny("malformed_or_hostile_input", true);
  return deny("custody_digest_telemetry_immutable_envelope_integrity_not_verified", true, true, true);
}
