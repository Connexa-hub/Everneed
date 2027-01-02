// FIN-03 offline deny-only gate: validate internal consistency of the preceding digest-format completeness telemetry.
// This checks only the shape and consistency of deny telemetry; it does not verify evidence or custody.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_evidence_digest_format_telemetry_incomplete" |
  "custody_evidence_digest_format_completeness_not_verified";
export type BoundaryAnchorCustodyDigestTelemetryConsistencyDecision = Readonly<{
  boundaryAnchorCustodyDigestTelemetryConsistencyDecision: "boundary_anchor_custody_digest_telemetry_consistency_manual_deny";
  priorCompletenessDecisionChecked: boolean;
  priorTelemetryConsistent: boolean;
  completenessClaimConsistent: boolean;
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
  "boundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision", "priorEvidenceDigestFormatDecisionChecked",
  "rootAttestationShapeChecked", "terminalAttestationShapeChecked", "rootEvidenceDigestShapeChecked",
  "terminalEvidenceDigestShapeChecked", "crossAnchorEvidenceDigestFormatChecked", "allEvidenceDigestFormatChecksComplete",
  "evidenceDigestFormat", "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
  "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed",
  "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const checks = ["rootAttestationShapeChecked", "terminalAttestationShapeChecked", "rootEvidenceDigestShapeChecked",
  "terminalEvidenceDigestShapeChecked", "crossAnchorEvidenceDigestFormatChecked"] as const;
const caps = ["authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
  "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed",
  "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"] as const;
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
export function decideBoundaryAnchorCustodyDigestTelemetryConsistency(input: unknown):
  BoundaryAnchorCustodyDigestTelemetryConsistencyDecision {
  const deny = (reason: Reason, prior = false, consistent = false, complete = false) =>
    Object.freeze({
      boundaryAnchorCustodyDigestTelemetryConsistencyDecision:
        "boundary_anchor_custody_digest_telemetry_consistency_manual_deny" as const,
      priorCompletenessDecisionChecked: prior, priorTelemetryConsistent: consistent,
      completenessClaimConsistent: complete, evidenceDigestFormat: "unverified" as const,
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
    prior.boundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision !==
      "boundary_anchor_custody_evidence_digest_format_completeness_manual_deny" ||
    prior.priorEvidenceDigestFormatDecisionChecked !== true ||
    prior.evidenceDigestFormat !== "unverified" || prior.execution !== "not_attempted" ||
    caps.some(k => prior[k] !== false)) return deny("malformed_or_hostile_input");
  const flags = checks.map(k => prior[k]);
  if (flags.some(v => typeof v !== "boolean") ||
    typeof prior.allEvidenceDigestFormatChecksComplete !== "boolean") {
    return deny("malformed_or_hostile_input", true);
  }
  const all = flags.every(v => v === true);
  const none = flags.every(v => v === false);
  if (!all && !none) return deny("malformed_or_hostile_input", true);
  const claimed = prior.allEvidenceDigestFormatChecksComplete === true;
  if (all !== claimed) return deny("malformed_or_hostile_input", true);
  const expectedReason = all
    ? "custody_evidence_digest_format_completeness_not_verified"
    : "custody_evidence_digest_format_telemetry_incomplete";
  if (prior.reason !== expectedReason) return deny("malformed_or_hostile_input", true);
  return deny(expectedReason, true, true, true);
}
