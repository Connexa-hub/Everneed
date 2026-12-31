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
  rootCustodyAttestationChronologyCompared: boolean;
  terminalCustodyAttestationChronologyCompared: boolean;
  crossAnchorIdentityDistinctnessCompared: boolean;
  custodyAttestationConsistencyChecked: boolean;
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
  type Checks = Partial<Pick<BoundaryAnchorProvenanceCustodyAttestationConsistencyDecision,
    "priorObservationWindowDecisionChecked" | "rootProvenanceShapeChecked" | "terminalProvenanceShapeChecked" |
    "rootCustodyAttestationShapeChecked" | "terminalCustodyAttestationShapeChecked" |
    "rootProvenanceCustodyBindingCompared" | "terminalProvenanceCustodyBindingCompared" |
    "rootCustodyAttestationLifecycleCompared" | "terminalCustodyAttestationLifecycleCompared" |
    "rootCustodyAttestationChronologyCompared" | "terminalCustodyAttestationChronologyCompared" |
    "crossAnchorIdentityDistinctnessCompared" | "custodyAttestationConsistencyChecked">>;
  const deny = (reason: Reason, checks: Checks = {}): BoundaryAnchorProvenanceCustodyAttestationConsistencyDecision =>
    Object.freeze({
      boundaryAnchorProvenanceCustodyAttestationConsistencyDecision:
        "boundary_anchor_provenance_custody_attestation_consistency_manual_deny",
      priorObservationWindowDecisionChecked: checks.priorObservationWindowDecisionChecked ?? false,
      rootProvenanceShapeChecked: checks.rootProvenanceShapeChecked ?? false,
      terminalProvenanceShapeChecked: checks.terminalProvenanceShapeChecked ?? false,
      rootCustodyAttestationShapeChecked: checks.rootCustodyAttestationShapeChecked ?? false,
      terminalCustodyAttestationShapeChecked: checks.terminalCustodyAttestationShapeChecked ?? false,
      rootProvenanceCustodyBindingCompared: checks.rootProvenanceCustodyBindingCompared ?? false,
      terminalProvenanceCustodyBindingCompared: checks.terminalProvenanceCustodyBindingCompared ?? false,
      rootCustodyAttestationLifecycleCompared: checks.rootCustodyAttestationLifecycleCompared ?? false,
      terminalCustodyAttestationLifecycleCompared: checks.terminalCustodyAttestationLifecycleCompared ?? false,
      rootCustodyAttestationChronologyCompared: checks.rootCustodyAttestationChronologyCompared ?? false,
      terminalCustodyAttestationChronologyCompared: checks.terminalCustodyAttestationChronologyCompared ?? false,
      crossAnchorIdentityDistinctnessCompared: checks.crossAnchorIdentityDistinctnessCompared ?? false,
      custodyAttestationConsistencyChecked: checks.custodyAttestationConsistencyChecked ?? false,
      provenanceCustodyConsistency: "unverified",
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
    if (!prior || prior.boundaryAnchorAuthorityObservationWindowDecision !==
        "boundary_anchor_authority_observation_window_manual_deny" ||
        prior.reason !== "authority_observation_window_not_verified" ||
        prior.authorityObservationWindow !== "unverified" || prior.execution !== "not_attempted" ||
        prior.priorAuthorityTemporalContainmentDecisionChecked !== true ||
        prior.rootAuthorityEvidenceShapeChecked !== true || prior.terminalAuthorityEvidenceShapeChecked !== true ||
        prior.observationInstantParsed !== true || prior.observationWithinRootWindowCompared !== true ||
        prior.observationWithinTerminalWindowCompared !== true ||
        priorCapabilities.some(key => prior[key] !== false)) return deny("malformed_or_hostile_input");
    const priorChecks: Checks = { priorObservationWindowDecisionChecked: true };

    const root = exact(rootProvenanceInput, provenanceKeys);
    if (!root) return deny("malformed_or_hostile_input", priorChecks);
    const rootChecks: Checks = { ...priorChecks, rootProvenanceShapeChecked: true };
    const terminal = exact(terminalProvenanceInput, provenanceKeys);
    if (!terminal) return deny("malformed_or_hostile_input", rootChecks);
    const terminalChecks: Checks = { ...rootChecks, terminalProvenanceShapeChecked: true };
    const rootAttestation = exact(rootCustodyAttestationInput, attestationKeys);
    if (!rootAttestation) return deny("malformed_or_hostile_input", terminalChecks);
    const rootAttestationChecks: Checks = { ...terminalChecks, rootCustodyAttestationShapeChecked: true };
    const terminalAttestation = exact(terminalCustodyAttestationInput, attestationKeys);
    if (!terminalAttestation) return deny("malformed_or_hostile_input", rootAttestationChecks);
    const shapes: Checks = { ...rootAttestationChecks, terminalCustodyAttestationShapeChecked: true };
    const observed = instant(observationInstantInput);
    if (observed === null || root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
        rootAttestation.anchorKind !== "root" || terminalAttestation.anchorKind !== "terminal" ||
        ![root.provenanceIdentity, root.evidenceIdentity, root.evidenceDigest, root.custodianIdentity,
          terminal.provenanceIdentity, terminal.evidenceIdentity, terminal.evidenceDigest, terminal.custodianIdentity,
          rootAttestation.attestationIdentity, rootAttestation.evidenceIdentity, rootAttestation.evidenceDigest,
          rootAttestation.custodyEventIdentity, rootAttestation.custodianIdentity, rootAttestation.authorityReference,
          terminalAttestation.attestationIdentity, terminalAttestation.evidenceIdentity, terminalAttestation.evidenceDigest,
          terminalAttestation.custodyEventIdentity, terminalAttestation.custodianIdentity,
          terminalAttestation.authorityReference].every(nonempty)) return deny("malformed_or_hostile_input", shapes);

    const rootObserved = instant(root.observedAt), terminalObserved = instant(terminal.observedAt);
    const rootAuthorityAttested = instant(rootAttestation.authorityAttestedAt);
    const rootAttested = instant(rootAttestation.attestedAt), rootFrom = instant(rootAttestation.validFrom),
      rootUntil = instant(rootAttestation.validUntil);
    const terminalAuthorityAttested = instant(terminalAttestation.authorityAttestedAt);
    const terminalAttested = instant(terminalAttestation.attestedAt), terminalFrom = instant(terminalAttestation.validFrom),
      terminalUntil = instant(terminalAttestation.validUntil);
    if (root.provenanceState !== "active" || rootAttestation.revokedAt !== null ||
        rootAttestation.attestationState !== "active") {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", {
        ...shapes, rootCustodyAttestationLifecycleCompared: true,
      });
    }
    const rootLifecycleChecks: Checks = { ...shapes, rootCustodyAttestationLifecycleCompared: true };
    if (terminal.provenanceState !== "active" || terminalAttestation.revokedAt !== null ||
        terminalAttestation.attestationState !== "active") {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", {
        ...rootLifecycleChecks, terminalCustodyAttestationLifecycleCompared: true,
      });
    }
    const lifecycleChecks: Checks = { ...rootLifecycleChecks, terminalCustodyAttestationLifecycleCompared: true };
    if ([rootObserved, rootAuthorityAttested, rootAttested, rootFrom, rootUntil].some(v => v === null)) {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", lifecycleChecks);
    }
    const rootChronologyChecks: Checks = { ...lifecycleChecks, rootCustodyAttestationChronologyCompared: true };
    if (rootAuthorityAttested! < rootObserved! || rootAttested! < rootAuthorityAttested! ||
        rootAttested! < rootFrom! || rootAttested! > rootUntil! || rootObserved! > observed ||
        rootAttested! > observed || observed > rootUntil! || observed < rootFrom!) {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", rootChronologyChecks);
    }
    if ([terminalObserved, terminalAuthorityAttested, terminalAttested, terminalFrom, terminalUntil].some(v => v === null)) {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", rootChronologyChecks);
    }
    const chronologyChecks: Checks = { ...rootChronologyChecks, terminalCustodyAttestationChronologyCompared: true };
    if (terminalAuthorityAttested! < terminalObserved! || terminalAttested! < terminalAuthorityAttested! ||
        terminalAttested! < terminalFrom! || terminalAttested! > terminalUntil! || terminalObserved! > observed ||
        terminalAttested! > observed || observed > terminalUntil! || observed < terminalFrom!) {
      return deny("boundary_anchor_custody_attestation_lifecycle_inconsistent", chronologyChecks);
    }
    if (root.evidenceIdentity !== rootAttestation.evidenceIdentity ||
        root.evidenceDigest !== rootAttestation.evidenceDigest ||
        root.custodianIdentity !== rootAttestation.custodianIdentity) {
      return deny("boundary_anchor_provenance_custody_binding_inconsistent", {
        ...chronologyChecks, rootProvenanceCustodyBindingCompared: true,
      });
    }
    const rootBindingChecks: Checks = { ...chronologyChecks, rootProvenanceCustodyBindingCompared: true };
    if (terminal.evidenceIdentity !== terminalAttestation.evidenceIdentity ||
        terminal.evidenceDigest !== terminalAttestation.evidenceDigest ||
        terminal.custodianIdentity !== terminalAttestation.custodianIdentity) {
      return deny("boundary_anchor_provenance_custody_binding_inconsistent", {
        ...rootBindingChecks, terminalProvenanceCustodyBindingCompared: true,
      });
    }
    const bindingChecks: Checks = { ...rootBindingChecks, terminalProvenanceCustodyBindingCompared: true };
    if (new Set([root.provenanceIdentity, terminal.provenanceIdentity, root.evidenceIdentity,
      terminal.evidenceIdentity, rootAttestation.attestationIdentity, terminalAttestation.attestationIdentity,
      rootAttestation.custodyEventIdentity, terminalAttestation.custodyEventIdentity]).size !== 8) {
      return deny("boundary_anchor_provenance_custody_binding_inconsistent", {
        ...bindingChecks, crossAnchorIdentityDistinctnessCompared: true,
      });
    }
    return deny("boundary_anchor_provenance_custody_consistency_not_verified", {
      ...bindingChecks, crossAnchorIdentityDistinctnessCompared: true, custodyAttestationConsistencyChecked: true,
    });
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
