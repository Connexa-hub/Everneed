// FIN-03 offline deny-only gate: require complete telemetry from the preceding custody digest-format decision.
// Completeness is structural only; it does not verify digest bytes, signatures, provenance, or custody.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_evidence_digest_format_telemetry_incomplete" |
  "custody_evidence_digest_format_completeness_not_verified";
export type BoundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision = Readonly<{
  boundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision:
    "boundary_anchor_custody_evidence_digest_format_completeness_manual_deny";
  priorEvidenceDigestFormatDecisionChecked: boolean;
  rootAttestationShapeChecked: boolean;
  terminalAttestationShapeChecked: boolean;
  rootEvidenceDigestShapeChecked: boolean;
  terminalEvidenceDigestShapeChecked: boolean;
  crossAnchorEvidenceDigestFormatChecked: boolean;
  allEvidenceDigestFormatChecksComplete: boolean;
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
const priorKeys = [
  "boundaryAnchorCustodyEvidenceDigestFormatDecision", "priorEvidenceDistinctnessCompletenessDecisionChecked",
  "rootAttestationShapeChecked", "terminalAttestationShapeChecked", "rootEvidenceDigestShapeChecked",
  "terminalEvidenceDigestShapeChecked", "crossAnchorEvidenceDigestFormatChecked", "evidenceDigestFormat",
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed",
  "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed", "execution", "reason",
] as const;
const checks = [
  "priorEvidenceDistinctnessCompletenessDecisionChecked", "rootAttestationShapeChecked",
  "terminalAttestationShapeChecked", "rootEvidenceDigestShapeChecked", "terminalEvidenceDigestShapeChecked",
  "crossAnchorEvidenceDigestFormatChecked",
] as const;
const capabilities = [
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed",
  "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed",
] as const;
function exact(value: unknown): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== priorKeys.length ||
      own.some((key) => typeof key !== "string" || !priorKeys.includes(key as typeof priorKeys[number]))) return null;
    const out: Obj = Object.create(null);
    for (const key of priorKeys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) return null;
      const kind = typeof descriptor.value;
      if (descriptor.value !== null && kind !== "string" && kind !== "boolean" && kind !== "number") return null;
      out[key] = descriptor.value;
    }
    return out;
  } catch { return null; }
}
export function decideBoundaryAnchorCustodyEvidenceDigestFormatCompleteness(
  priorInput: unknown,
): BoundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision {
  type Checks = Partial<Pick<BoundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision,
    "priorEvidenceDigestFormatDecisionChecked" | "rootAttestationShapeChecked" |
    "terminalAttestationShapeChecked" | "rootEvidenceDigestShapeChecked" |
    "terminalEvidenceDigestShapeChecked" | "crossAnchorEvidenceDigestFormatChecked" |
    "allEvidenceDigestFormatChecksComplete">>;
  const deny = (reason: Reason, c: Checks = {}): BoundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision =>
    Object.freeze({
      boundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision:
        "boundary_anchor_custody_evidence_digest_format_completeness_manual_deny",
      priorEvidenceDigestFormatDecisionChecked: c.priorEvidenceDigestFormatDecisionChecked ?? false,
      rootAttestationShapeChecked: c.rootAttestationShapeChecked ?? false,
      terminalAttestationShapeChecked: c.terminalAttestationShapeChecked ?? false,
      rootEvidenceDigestShapeChecked: c.rootEvidenceDigestShapeChecked ?? false,
      terminalEvidenceDigestShapeChecked: c.terminalEvidenceDigestShapeChecked ?? false,
      crossAnchorEvidenceDigestFormatChecked: c.crossAnchorEvidenceDigestFormatChecked ?? false,
      allEvidenceDigestFormatChecksComplete: c.allEvidenceDigestFormatChecksComplete ?? false,
      evidenceDigestFormat: "unverified",
      authorityVerified: false, delegationVerified: false, provenanceTrusted: false, custodyTrusted: false,
      custodyAttestationTrusted: false, evidenceAccepted: false, snapshotTrusted: false,
      settlementAuthorized: false, settlementAllowed: false, closureAllowed: false, evidenceReadAllowed: false,
      evidenceDisclosureAllowed: false, evidencePersistenceAllowed: false, receiptIssueAllowed: false,
      receiptAcceptanceAllowed: false, replayConsumptionAllowed: false, queueingAllowed: false,
      notificationAllowed: false, dispatchAllowed: false, providerCallAllowed: false, releaseAllowed: false,
      retryAllowed: false, migrationAllowed: false, stagingWriteAllowed: false, productionWriteAllowed: false,
      execution: "not_attempted", reason,
    });
  try {
    const prior = exact(priorInput);
    if (!prior ||
      prior.boundaryAnchorCustodyEvidenceDigestFormatDecision !==
        "boundary_anchor_custody_evidence_digest_format_manual_deny" ||
      prior.evidenceDigestFormat !== "unverified" ||
      prior.execution !== "not_attempted" ||
      prior.reason !== "boundary_anchor_custody_evidence_digest_format_not_verified" ||
      capabilities.some((key) => prior[key] !== false)) return deny("malformed_or_hostile_input");
    const checked: Checks = { priorEvidenceDigestFormatDecisionChecked: true };
    if (checks.some((key) => prior[key] !== true)) {
      return deny("custody_evidence_digest_format_telemetry_incomplete", checked);
    }
    return deny("custody_evidence_digest_format_completeness_not_verified", {
      ...checked,
      rootAttestationShapeChecked: true,
      terminalAttestationShapeChecked: true,
      rootEvidenceDigestShapeChecked: true,
      terminalEvidenceDigestShapeChecked: true,
      crossAnchorEvidenceDigestFormatChecked: true,
      allEvidenceDigestFormatChecksComplete: true,
    });
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
