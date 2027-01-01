// FIN-03 offline deny-only gate: validate the exact output envelope of the preceding custody digest telemetry consistency decision.
// This is structural envelope validation only; it does not verify evidence, digest bytes, signatures, provenance, authority, or custody.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_digest_telemetry_consistency_envelope_completeness_not_verified";
export type BoundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision = Readonly<{
  boundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision:
    "boundary_anchor_custody_digest_telemetry_consistency_envelope_completeness_manual_deny";
  priorConsistencyDecisionChecked: boolean;
  priorTelemetryEnvelopeConsistent: boolean;
  decisionEnvelopeCompletenessChecked: boolean;
  evidenceDigestFormat: "unverified";
  authorityVerified: false; delegationVerified: false; provenanceTrusted: false; custodyTrusted: false;
  custodyAttestationTrusted: false; evidenceAccepted: false; snapshotTrusted: false;
  settlementAuthorized: false; settlementAllowed: false; closureAllowed: false; evidenceReadAllowed: false;
  evidenceDisclosureAllowed: false; evidencePersistenceAllowed: false; receiptIssueAllowed: false;
  receiptAcceptanceAllowed: false; replayConsumptionAllowed: false; queueingAllowed: false;
  notificationAllowed: false; dispatchAllowed: false; providerCallAllowed: false; releaseAllowed: false;
  retryAllowed: false; migrationAllowed: false; stagingWriteAllowed: false; productionWriteAllowed: false;
  execution: "not_attempted"; reason: Reason;
}>;
const keys = [
  "boundaryAnchorCustodyDigestTelemetryConsistencyDecision", "priorCompletenessDecisionChecked",
  "priorTelemetryConsistent", "completenessClaimConsistent", "evidenceDigestFormat",
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed",
  "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed",
  "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const caps = [
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed",
  "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed",
  "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed",
] as const;
function exact(value: unknown): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k as typeof keys[number]))) return null;
    const out: Obj = Object.create(null);
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(value, key);
      if (!d || !("value" in d) || !d.enumerable) return null;
      const t = typeof d.value;
      if (d.value !== null && t !== "string" && t !== "boolean" && t !== "number") return null;
      out[key] = d.value;
    }
    return out;
  } catch { return null; }
}
export function decideBoundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompleteness(
  input: unknown,
): BoundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision {
  const deny = (reason: Reason, checked = false, consistent = false, complete = false) => Object.freeze({
    boundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision:
      "boundary_anchor_custody_digest_telemetry_consistency_envelope_completeness_manual_deny" as const,
    priorConsistencyDecisionChecked: checked,
    priorTelemetryEnvelopeConsistent: consistent,
    decisionEnvelopeCompletenessChecked: complete,
    evidenceDigestFormat: "unverified" as const,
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
  const prior = exact(input);
  if (!prior ||
    prior.boundaryAnchorCustodyDigestTelemetryConsistencyDecision !==
      "boundary_anchor_custody_digest_telemetry_consistency_manual_deny" ||
    prior.evidenceDigestFormat !== "unverified" || prior.execution !== "not_attempted" ||
    caps.some(k => prior[k] !== false) ||
    typeof prior.priorCompletenessDecisionChecked !== "boolean" ||
    typeof prior.priorTelemetryConsistent !== "boolean" ||
    typeof prior.completenessClaimConsistent !== "boolean") return deny("malformed_or_hostile_input");
  const malformed = prior.reason === "malformed_or_hostile_input" &&
    prior.priorCompletenessDecisionChecked === false &&
    prior.priorTelemetryConsistent === false && prior.completenessClaimConsistent === false;
  const consistent = prior.priorCompletenessDecisionChecked === true &&
    prior.priorTelemetryConsistent === true && prior.completenessClaimConsistent === true &&
    (prior.reason === "custody_evidence_digest_format_telemetry_incomplete" ||
      prior.reason === "custody_evidence_digest_format_completeness_not_verified");
  if (!malformed && !consistent) return deny("malformed_or_hostile_input", true);
  return deny("custody_digest_telemetry_consistency_envelope_completeness_not_verified", true, true, true);
}
