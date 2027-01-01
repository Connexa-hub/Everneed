// FIN-03 offline deny-only gate: validate the result envelope emitted by the custody-digest telemetry immutable-envelope gate.
// This checks only the prior decision's frozen result shape and flag/reason consistency; it does not verify custody evidence or FIN-03 readiness.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_digest_telemetry_integrity_result_envelope_consistency_not_verified";
const keys = [
  "boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision",
  "priorEnvelopeIntegrityChecked", "priorEnvelopeIntegrityValid", "decisionEnvelopeIntegrityChecked",
  "evidenceDigestFormat", "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed",
  "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const caps = [
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed",
] as const;
export type BoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistencyDecision = Readonly<{
  boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistencyDecision:
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_consistency_manual_deny";
  priorIntegrityDecisionChecked: boolean; priorIntegrityDecisionEnvelopeValid: boolean;
  decisionEnvelopeConsistencyChecked: boolean; evidenceDigestFormat: "unverified";
  authorityVerified: false; delegationVerified: false; provenanceTrusted: false; custodyTrusted: false;
  custodyAttestationTrusted: false; evidenceAccepted: false; snapshotTrusted: false; settlementAuthorized: false;
  settlementAllowed: false; closureAllowed: false; evidenceReadAllowed: false; evidenceDisclosureAllowed: false;
  evidencePersistenceAllowed: false; receiptIssueAllowed: false; receiptAcceptanceAllowed: false;
  replayConsumptionAllowed: false; queueingAllowed: false; notificationAllowed: false; dispatchAllowed: false;
  providerCallAllowed: false; releaseAllowed: false; retryAllowed: false; migrationAllowed: false;
  stagingWriteAllowed: false; productionWriteAllowed: false; execution: "not_attempted"; reason: Reason;
}>;
function exactFrozen(value: unknown): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype || !Object.isFrozen(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k as typeof keys[number]))) return null;
    const out: Obj = Object.create(null);
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable ||
        descriptor.writable || descriptor.configurable) return null;
      const valueType = typeof descriptor.value;
      if (descriptor.value !== null && valueType !== "string" && valueType !== "boolean" && valueType !== "number") return null;
      out[key] = descriptor.value;
    }
    return out;
  } catch {
    return null;
  }
}
export function decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistency(input: unknown):
  BoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistencyDecision {
  const deny = (reason: Reason, checked = false, valid = false, consistent = false) => Object.freeze({
    boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistencyDecision:
      "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_consistency_manual_deny" as const,
    priorIntegrityDecisionChecked: checked, priorIntegrityDecisionEnvelopeValid: valid,
    decisionEnvelopeConsistencyChecked: consistent, evidenceDigestFormat: "unverified" as const,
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
  if (!prior ||
    prior.boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision !==
      "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny" ||
    prior.evidenceDigestFormat !== "unverified" || prior.execution !== "not_attempted" ||
    caps.some(key => prior[key] !== false) ||
    typeof prior.priorEnvelopeIntegrityChecked !== "boolean" ||
    typeof prior.priorEnvelopeIntegrityValid !== "boolean" ||
    typeof prior.decisionEnvelopeIntegrityChecked !== "boolean") return deny("malformed_or_hostile_input");
  const malformed = prior.reason === "malformed_or_hostile_input" &&
    ((prior.priorEnvelopeIntegrityChecked === false && prior.priorEnvelopeIntegrityValid === false &&
      prior.decisionEnvelopeIntegrityChecked === false) ||
    (prior.priorEnvelopeIntegrityChecked === true && prior.priorEnvelopeIntegrityValid === false &&
      prior.decisionEnvelopeIntegrityChecked === false));
  const consistent = prior.reason === "custody_digest_telemetry_immutable_envelope_integrity_not_verified" &&
    prior.priorEnvelopeIntegrityChecked === true && prior.priorEnvelopeIntegrityValid === true &&
    prior.decisionEnvelopeIntegrityChecked === true;
  if (!malformed && !consistent) return deny("malformed_or_hostile_input", true);
  return deny("custody_digest_telemetry_integrity_result_envelope_consistency_not_verified", true, true, true);
}
