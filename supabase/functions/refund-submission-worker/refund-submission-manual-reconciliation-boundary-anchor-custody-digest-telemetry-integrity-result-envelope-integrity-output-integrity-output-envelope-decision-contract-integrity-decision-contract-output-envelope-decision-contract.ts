// FIN-03 offline deny-only gate: validate the exact frozen output envelope emitted by the preceding integrity-of-integrity decision.
// Structural integrity only; evidence digest bytes, signatures, authority, custody, provenance and readiness remain unverified.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_digest_integrity_result_envelope_integrity_output_integrity_output_envelope_not_verified";
const keys = [
  "boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityDecision",
  "priorOutputEnvelopeIntegrityChecked", "priorOutputEnvelopeIntegrityValid", "decisionOutputEnvelopeIntegrityChecked",
  "evidenceDigestFormat", "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed",
  "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const capabilities = keys.filter((key) => key.endsWith("Allowed") || [
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
].includes(key));
export type BoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelopeDecision = Readonly<{
  boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityDecision:
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_output_envelope_integrity_manual_deny";
  priorOutputEnvelopeIntegrityChecked: boolean; priorOutputEnvelopeIntegrityValid: boolean;
  decisionOutputEnvelopeIntegrityChecked: boolean; evidenceDigestFormat: "unverified";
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
    if (own.length !== keys.length || own.some((key, index) => typeof key !== "string" || key !== keys[index])) return null;
    const snapshot: Obj = Object.create(null);
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable || descriptor.writable || descriptor.configurable) return null;
      const item = descriptor.value;
      if (item !== null && !["string", "boolean", "number"].includes(typeof item)) return null;
      snapshot[key] = item;
    }
    return snapshot;
  } catch { return null; }
}
export function decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelope(
  input: unknown,
): BoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelopeDecision {
  const deny = (reason: Reason, checked = false, valid = false) => Object.freeze({
    boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityDecision:
      "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_output_envelope_integrity_manual_deny" as const,
    priorOutputEnvelopeIntegrityChecked: checked, priorOutputEnvelopeIntegrityValid: valid,
    decisionOutputEnvelopeIntegrityChecked: checked && valid, evidenceDigestFormat: "unverified" as const,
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
  if (!prior || prior.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeDecision !==
      "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_output_envelope_integrity_manual_deny" ||
    prior.evidenceDigestFormat !== "unverified" || prior.execution !== "not_attempted" ||
    capabilities.some((key) => prior[key] !== false) ||
    typeof prior.priorOutputEnvelopeIntegrityChecked !== "boolean" ||
    typeof prior.priorOutputEnvelopeIntegrityValid !== "boolean" ||
    typeof prior.decisionOutputEnvelopeIntegrityChecked !== "boolean") return deny("malformed_or_hostile_input");
  const malformed = prior.reason === "malformed_or_hostile_input" && prior.priorOutputEnvelopeIntegrityChecked === false &&
    prior.priorOutputEnvelopeIntegrityValid === false && prior.decisionOutputEnvelopeIntegrityChecked === false;
  const intact = prior.reason === "custody_digest_integrity_result_envelope_integrity_output_integrity_output_envelope_not_verified" &&
    prior.priorOutputEnvelopeIntegrityChecked === true && prior.priorOutputEnvelopeIntegrityValid === true &&
    prior.decisionOutputEnvelopeIntegrityChecked === true;
  if (!malformed && !intact) return deny("malformed_or_hostile_input");
  return deny("custody_digest_integrity_result_envelope_integrity_output_integrity_output_envelope_not_verified", true, true);
}
