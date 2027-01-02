// FIN-03 offline deny-only gate: require complete, non-forgeable-shape telemetry from the preceding custody evidence distinctness check.
// A complete structural decision remains unverified and grants no authority or execution capability.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "custody_evidence_distinctness_telemetry_incomplete" |
  "custody_evidence_distinctness_completeness_not_verified";
export type BoundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision = Readonly<{
  boundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision: "boundary_anchor_custody_evidence_distinctness_completeness_manual_deny";
  priorEvidenceDistinctnessDecisionChecked: boolean;
  priorCustodianDistinctnessDecisionChecked: boolean;
  rootAttestationShapeChecked: boolean;
  terminalAttestationShapeChecked: boolean;
  rootEvidenceIdentityChecked: boolean;
  terminalEvidenceIdentityChecked: boolean;
  crossAnchorEvidenceIdentityCompared: boolean;
  rootEvidenceDigestChecked: boolean;
  terminalEvidenceDigestChecked: boolean;
  crossAnchorEvidenceDigestCompared: boolean;
  allEvidenceDistinctnessChecksComplete: boolean;
  custodyEvidenceDistinctness: "unverified";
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
  "boundaryAnchorCustodyEvidenceDistinctnessDecision", "priorCustodianDistinctnessDecisionChecked",
  "rootAttestationShapeChecked", "terminalAttestationShapeChecked", "rootEvidenceIdentityChecked",
  "terminalEvidenceIdentityChecked", "crossAnchorEvidenceIdentityCompared", "rootEvidenceDigestChecked",
  "terminalEvidenceDigestChecked", "crossAnchorEvidenceDigestCompared", "custodyEvidenceDistinctness",
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const checks = [
  "priorCustodianDistinctnessDecisionChecked", "rootAttestationShapeChecked", "terminalAttestationShapeChecked",
  "rootEvidenceIdentityChecked", "terminalEvidenceIdentityChecked", "crossAnchorEvidenceIdentityCompared",
  "rootEvidenceDigestChecked", "terminalEvidenceDigestChecked", "crossAnchorEvidenceDigestCompared",
] as const;
const capabilities = [
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed",
] as const;
function exact(value: unknown): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== priorKeys.length || own.some(k => typeof k !== "string" || !priorKeys.includes(k as typeof priorKeys[number]))) return null;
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
export function decideBoundaryAnchorCustodyEvidenceDistinctnessCompleteness(
  priorInput: unknown,
): BoundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision {
  const deny = (reason: Reason, priorChecked = false, complete = false) =>
    Object.freeze({
      boundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision:
        "boundary_anchor_custody_evidence_distinctness_completeness_manual_deny" as const,
      priorEvidenceDistinctnessDecisionChecked: priorChecked,
      priorCustodianDistinctnessDecisionChecked: priorChecked && complete,
      rootAttestationShapeChecked: priorChecked && complete,
      terminalAttestationShapeChecked: priorChecked && complete,
      rootEvidenceIdentityChecked: priorChecked && complete,
      terminalEvidenceIdentityChecked: priorChecked && complete,
      crossAnchorEvidenceIdentityCompared: priorChecked && complete,
      rootEvidenceDigestChecked: priorChecked && complete,
      terminalEvidenceDigestChecked: priorChecked && complete,
      crossAnchorEvidenceDigestCompared: priorChecked && complete,
      allEvidenceDistinctnessChecksComplete: complete,
      custodyEvidenceDistinctness: "unverified" as const,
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
  try {
    const prior = exact(priorInput);
    if (!prior || prior.boundaryAnchorCustodyEvidenceDistinctnessDecision !==
        "boundary_anchor_custody_evidence_distinctness_manual_deny" ||
        prior.reason !== "boundary_anchor_custody_evidence_distinctness_not_verified" ||
        prior.custodyEvidenceDistinctness !== "unverified" || prior.execution !== "not_attempted" ||
        capabilities.some(key => prior[key] !== false)) return deny("malformed_or_hostile_input");
    const missing = checks.some(key => prior[key] !== true) ||
      prior.crossAnchorEvidenceDigestCompared !== true;
    if (missing) return deny("custody_evidence_distinctness_telemetry_incomplete", true);
    return deny("custody_evidence_distinctness_completeness_not_verified", true, true);
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
