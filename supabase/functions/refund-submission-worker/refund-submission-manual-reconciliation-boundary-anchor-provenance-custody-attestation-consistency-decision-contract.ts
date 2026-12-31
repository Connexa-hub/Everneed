// FIN-03 offline deny-only consistency check for boundary-anchor provenance and custody attestations.
// Structural agreement cannot authenticate provenance, custody, signer authority, or trusted observation time.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_provenance_custody_binding_inconsistent" |
  "boundary_anchor_custody_attestation_lifecycle_inconsistent" |
  "boundary_anchor_provenance_custody_consistency_not_verified";
export type BoundaryAnchorProvenanceCustodyAttestationConsistencyDecision = Readonly<{
  boundaryAnchorProvenanceCustodyAttestationConsistencyDecision:
    "boundary_anchor_provenance_custody_attestation_consistency_manual_deny";
  priorObservationWindowDecisionChecked: boolean;
  rootProvenanceShapeChecked: boolean;
  terminalProvenanceShapeChecked: boolean;
  rootCustodyAttestationShapeChecked: boolean;
  terminalCustodyAttestationShapeChecked: boolean;
  rootProvenanceCustodyBindingCompared: boolean;
  terminalProvenanceCustodyBindingCompared: boolean;
  rootCustodyAttestationLifecycleCompared: boolean;
  terminalCustodyAttestationLifecycleCompared: boolean;
  crossAnchorIdentityDistinctnessCompared: boolean;
  provenanceCustodyConsistency: "unverified";
  provenanceTrusted: false;
  custodyTrusted: false;
  custodyAttestationTrusted: false;
  observationTimeTrusted: false;
  authorityVerified: false;
  evidenceAccepted: false;
  snapshotTrusted: false;
  settlementAuthorized: false;
  settlementAllowed: false;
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
  releaseAllowed: false;
  retryAllowed: false;
  migrationAllowed: false;
  stagingWriteAllowed: false;
  productionWriteAllowed: false;
  execution: "not_attempted";
  reason: Reason;
}>;
const priorKeys = [
  "boundaryAnchorAuthorityObservationWindowDecision", "priorAuthorityTemporalContainmentDecisionChecked",
  "rootAuthorityEvidenceShapeChecked", "terminalAuthorityEvidenceShapeChecked", "observationInstantParsed",
  "observationWithinRootWindowCompared", "observationWithinTerminalWindowCompared", "authorityObservationWindow",
  "trustedObservationTime", "authorityFreshnessVerified", "authorityVerified", "delegationVerified",
  "authorityEvidenceAccepted", "provenanceTrusted", "custodyTrusted", "evidenceAccepted",
  "settlementAuthorized", "settlementAllowed", "closureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const provenanceKeys = ["anchorKind", "provenanceIdentity", "evidenceIdentity", "evidenceDigest",
  "custodianIdentity", "observedAt", "provenanceState"] as const;
const attestationKeys = ["anchorKind", "attestationIdentity", "evidenceIdentity", "evidenceDigest",
  "custodyEventIdentity", "custodianIdentity", "authorityReference", "authorityAttestedAt", "attestedAt", "validFrom",
  "validUntil", "revokedAt", "attestationState"] as const;
const priorCapabilities = ["trustedObservationTime", "authorityFreshnessVerified", "authorityVerified",
  "delegationVerified", "authorityEvidenceAccepted", "provenanceTrusted", "custodyTrusted", "evidenceAccepted",
  "settlementAuthorized", "settlementAllowed", "closureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed",
  "releaseAllowed", "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"] as const;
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
    structuredClone(value);
    return out;
  } catch { return null; }
}
function instant(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value ? parsed : null;
}
const nonempty = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.trim() === value;
export function decideBoundaryAnchorProvenanceCustodyAttestationConsistency(
  priorObservationWindowDecision: unknown,
  rootProvenanceInput: unknown,
  rootCustodyAttestationInput: unknown,
  terminalProvenanceInput: unknown,
  terminalCustodyAttestationInput: unknown,
  observationInstantInput: unknown,
): BoundaryAnchorProvenanceCustodyAttestationConsistencyDecision {
  const deny = (reason: Reason, checked = false): BoundaryAnchorProvenanceCustodyAttestationConsistencyDecision =>
    Object.freeze({
      boundaryAnchorProvenanceCustodyAttestationConsistencyDecision:
        "boundary_anchor_provenance_custody_attestation_consistency_manual_deny",
      priorObservationWindowDecisionChecked: checked,
      rootProvenanceShapeChecked: checked, terminalProvenanceShapeChecked: checked,
      rootCustodyAttestationShapeChecked: checked, terminalCustodyAttestationShapeChecked: checked,
      rootProvenanceCustodyBindingCompared: checked, terminalProvenanceCustodyBindingCompared: checked,
      rootCustodyAttestationLifecycleCompared: checked, terminalCustodyAttestationLifecycleCompared: checked,
      crossAnchorIdentityDistinctnessCompared: checked, provenanceCustodyConsistency: "unverified",
      provenanceTrusted: false, custodyTrusted: false, custodyAttestationTrusted: false, observationTimeTrusted: false,
      authorityVerified: false, evidenceAccepted: false, snapshotTrusted: false, settlementAuthorized: false,
      settlementAllowed: false, closureAllowed: false, evidenceReadAllowed: false, evidenceDisclosureAllowed: false,
      evidencePersistenceAllowed: false, receiptIssueAllowed: false, receiptAcceptanceAllowed: false,
      replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false, dispatchAllowed: false,
      providerCallAllowed: false, releaseAllowed: false, retryAllowed: false, migrationAllowed: false,
      stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted", reason,
    });
  try {
    const prior = exact(priorObservationWindowDecision, priorKeys);
    if (!prior ||
        prior.boundaryAnchorAuthorityObservationWindowDecision !==
          "boundary_anchor_authority_observation_window_manual_deny" ||
        prior.reason !== "authority_observation_window_not_verified" ||
        prior.authorityObservationWindow !== "unverified" || prior.execution !== "not_attempted" ||
        prior.priorAuthorityTemporalContainmentDecisionChecked !== true ||
        prior.rootAuthorityEvidenceShapeChecked !== true || prior.terminalAuthorityEvidenceShapeChecked !== true ||
        prior.observationInstantParsed !== true || prior.observationWithinRootWindowCompared !== true ||
        prior.observationWithinTerminalWindowCompared !== true ||
        priorCapabilities.some(key => prior[key] !== false)) return deny("malformed_or_hostile_input");
    const root = exact(rootProvenanceInput, provenanceKeys);
    const terminal = exact(terminalProvenanceInput, provenanceKeys);
    const rootAttestation = exact(rootCustodyAttestationInput, attestationKeys);
    const terminalAttestation = exact(terminalCustodyAttestationInput, attestationKeys);
    const observed = instant(observationInstantInput);
    if (!root || !terminal || !rootAttestation || !terminalAttestation || observed === null ||
        root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
        rootAttestation.anchorKind !== "root" || terminalAttestation.anchorKind !== "terminal" ||
        ![root.provenanceIdentity, root.evidenceIdentity, root.evidenceDigest, root.custodianIdentity,
          terminal.provenanceIdentity, terminal.evidenceIdentity, terminal.evidenceDigest, terminal.custodianIdentity,
          rootAttestation.attestationIdentity, rootAttestation.evidenceIdentity, rootAttestation.evidenceDigest,
          rootAttestation.custodyEventIdentity, rootAttestation.custodianIdentity, rootAttestation.authorityReference,
          terminalAttestation.attestationIdentity, terminalAttestation.evidenceIdentity, terminalAttestation.evidenceDigest,
          terminalAttestation.custodyEventIdentity, terminalAttestation.custodianIdentity,
          terminalAttestation.authorityReference].every(nonempty)) return deny("malformed_or_hostile_input");
    const rootObserved = instant(root.observedAt), terminalObserved = instant(terminal.observedAt);
    const rootAuthorityAttested = instant(rootAttestation.authorityAttestedAt),
      rootAttested = instant(rootAttestation.attestedAt), rootFrom = instant(rootAttestation.validFrom),
      rootUntil = instant(rootAttestation.validUntil);
    const terminalAuthorityAttested = instant(terminalAttestation.authorityAttestedAt),
      terminalAttested = instant(terminalAttestation.attestedAt), terminalFrom = instant(terminalAttestation.validFrom),
      terminalUntil = instant(terminalAttestation.validUntil);
    if ([rootObserved, terminalObserved, rootAuthorityAttested, rootAttested, rootFrom, rootUntil,
      terminalAuthorityAttested, terminalAttested, terminalFrom, terminalUntil].some(v => v === null) ||
      root.provenanceState !== "active" || terminal.provenanceState !== "active" ||
      rootAttestation.revokedAt !== null || terminalAttestation.revokedAt !== null ||
      rootAttestation.attestationState !== "active" || terminalAttestation.attestationState !== "active") {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", true);
    }
    // Require provenance observation -> authority attestation -> custody attestation chronology.
    // These caller-supplied instants remain untrusted; this comparison grants no authority.
    if (rootAuthorityAttested! < rootObserved! || rootAttested! < rootAuthorityAttested! ||
        terminalAuthorityAttested! < terminalObserved! || terminalAttested! < terminalAuthorityAttested! ||
        rootAttested! < rootFrom! || rootAttested! > rootUntil! ||
        terminalAttested! < terminalFrom! || terminalAttested! > terminalUntil! ||
        rootObserved! > observed || terminalObserved! > observed ||
        rootAttested! > observed || terminalAttested! > observed ||
        observed > rootUntil! || observed > terminalUntil! ||
        observed < rootFrom! || observed < terminalFrom!) {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", true);
    }
    if (root.evidenceIdentity !== rootAttestation.evidenceIdentity ||
        root.evidenceDigest !== rootAttestation.evidenceDigest ||
        root.custodianIdentity !== rootAttestation.custodianIdentity ||
        terminal.evidenceIdentity !== terminalAttestation.evidenceIdentity ||
        terminal.evidenceDigest !== terminalAttestation.evidenceDigest ||
        terminal.custodianIdentity !== terminalAttestation.custodianIdentity) {
      return deny("boundary_anchor_provenance_custody_binding_inconsistent", true);
    }
    if (new Set([root.provenanceIdentity, terminal.provenanceIdentity, root.evidenceIdentity,
      terminal.evidenceIdentity, rootAttestation.attestationIdentity, terminalAttestation.attestationIdentity,
      rootAttestation.custodyEventIdentity, terminalAttestation.custodyEventIdentity]).size !== 8) {
      return deny("boundary_anchor_provenance_custody_binding_inconsistent", true);
    }
    // Matching identities and lifecycle windows remain caller-supplied, unauthenticated evidence.
    return deny("boundary_anchor_provenance_custody_consistency_not_verified", true);
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
