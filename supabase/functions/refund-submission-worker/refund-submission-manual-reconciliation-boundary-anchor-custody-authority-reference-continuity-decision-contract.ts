// FIN-03 offline deny-only check that each boundary-anchor custody attestation references its matching authority record.
// Caller-supplied references are structural data only; agreement cannot authenticate authority or custody.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_custody_authority_reference_mismatch" |
  "boundary_anchor_custody_authority_reference_continuity_not_verified";
export type BoundaryAnchorCustodyAuthorityReferenceContinuityDecision = Readonly<{
  boundaryAnchorCustodyAuthorityReferenceContinuityDecision: "boundary_anchor_custody_authority_reference_continuity_manual_deny";
  priorProvenanceCustodyConsistencyDecisionChecked: boolean;
  rootAuthorityEvidenceShapeChecked: boolean;
  terminalAuthorityEvidenceShapeChecked: boolean;
  rootCustodyAttestationShapeChecked: boolean;
  terminalCustodyAttestationShapeChecked: boolean;
  rootAuthorityReferenceCompared: boolean;
  terminalAuthorityReferenceCompared: boolean;
  rootCustodianReferenceCompared: boolean;
  terminalCustodianReferenceCompared: boolean;
  authorityReferenceContinuityChecked: boolean;
  authorityReferenceContinuity: "unverified";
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
  "boundaryAnchorProvenanceCustodyAttestationConsistencyDecision", "priorObservationWindowDecisionChecked",
  "rootProvenanceShapeChecked", "terminalProvenanceShapeChecked", "rootCustodyAttestationShapeChecked",
  "terminalCustodyAttestationShapeChecked", "rootProvenanceCustodyBindingCompared",
  "terminalProvenanceCustodyBindingCompared", "rootCustodyAttestationLifecycleCompared",
  "terminalCustodyAttestationLifecycleCompared", "rootCustodyAttestationChronologyCompared",
  "terminalCustodyAttestationChronologyCompared", "crossAnchorIdentityDistinctnessCompared",
  "custodyAttestationConsistencyChecked", "provenanceCustodyConsistency", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "observationTimeTrusted", "authorityVerified", "evidenceAccepted", "snapshotTrusted",
  "settlementAuthorized", "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed",
  "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const authorityKeys = ["anchorKind", "authorityEvidenceIdentity", "custodianIdentity", "signerIdentity",
  "authorityReference", "delegationScope", "evidenceDigest", "issuedAt", "validFrom", "validUntil",
  "revokedAt", "authorityState"] as const;
const attestationKeys = ["anchorKind", "attestationIdentity", "evidenceIdentity", "evidenceDigest",
  "custodyEventIdentity", "custodianIdentity", "authorityReference", "authorityAttestedAt", "attestedAt",
  "validFrom", "validUntil", "revokedAt", "attestationState"] as const;
const capabilities = ["authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
  "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed",
  "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"] as const;
function exact(value: unknown, keys: readonly string[]): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k))) return null;
    const out: Obj = Object.create(null);
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(value, key);
      if (!d || !("value" in d) || !d.enumerable) return null;
      out[key] = d.value;
    }
    structuredClone(value);
    return out;
  } catch { return null; }
}
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
function instant(v: unknown): number | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)) return null;
  const parsed = Date.parse(v);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === v ? parsed : null;
}
export function decideBoundaryAnchorCustodyAuthorityReferenceContinuity(
  priorConsistencyDecision: unknown, rootAuthorityInput: unknown, rootAttestationInput: unknown,
  terminalAuthorityInput: unknown, terminalAttestationInput: unknown,
): BoundaryAnchorCustodyAuthorityReferenceContinuityDecision {
  type Checks = Partial<Pick<BoundaryAnchorCustodyAuthorityReferenceContinuityDecision,
    "priorProvenanceCustodyConsistencyDecisionChecked" | "rootAuthorityEvidenceShapeChecked" |
    "terminalAuthorityEvidenceShapeChecked" | "rootCustodyAttestationShapeChecked" |
    "terminalCustodyAttestationShapeChecked" | "rootAuthorityReferenceCompared" |
    "terminalAuthorityReferenceCompared" | "rootCustodianReferenceCompared" | "terminalCustodianReferenceCompared" |
    "authorityReferenceContinuityChecked">>;
  const deny = (reason: Reason, c: Checks = {}): BoundaryAnchorCustodyAuthorityReferenceContinuityDecision =>
    Object.freeze({
      boundaryAnchorCustodyAuthorityReferenceContinuityDecision:
        "boundary_anchor_custody_authority_reference_continuity_manual_deny",
      priorProvenanceCustodyConsistencyDecisionChecked: c.priorProvenanceCustodyConsistencyDecisionChecked ?? false,
      rootAuthorityEvidenceShapeChecked: c.rootAuthorityEvidenceShapeChecked ?? false,
      terminalAuthorityEvidenceShapeChecked: c.terminalAuthorityEvidenceShapeChecked ?? false,
      rootCustodyAttestationShapeChecked: c.rootCustodyAttestationShapeChecked ?? false,
      terminalCustodyAttestationShapeChecked: c.terminalCustodyAttestationShapeChecked ?? false,
      rootAuthorityReferenceCompared: c.rootAuthorityReferenceCompared ?? false,
      terminalAuthorityReferenceCompared: c.terminalAuthorityReferenceCompared ?? false,
      rootCustodianReferenceCompared: c.rootCustodianReferenceCompared ?? false,
      terminalCustodianReferenceCompared: c.terminalCustodianReferenceCompared ?? false,
      authorityReferenceContinuityChecked: c.authorityReferenceContinuityChecked ?? false,
      authorityReferenceContinuity: "unverified",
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
    const prior = exact(priorConsistencyDecision, priorKeys);
    if (!prior || prior.boundaryAnchorProvenanceCustodyAttestationConsistencyDecision !==
        "boundary_anchor_provenance_custody_attestation_consistency_manual_deny" ||
        prior.reason !== "boundary_anchor_provenance_custody_consistency_not_verified" ||
        prior.provenanceCustodyConsistency !== "unverified" || prior.observationTimeTrusted !== false ||
        prior.execution !== "not_attempted" ||
        prior.priorObservationWindowDecisionChecked !== true || prior.rootProvenanceShapeChecked !== true ||
        prior.terminalProvenanceShapeChecked !== true || prior.rootCustodyAttestationShapeChecked !== true ||
        prior.terminalCustodyAttestationShapeChecked !== true || prior.rootProvenanceCustodyBindingCompared !== true ||
        prior.terminalProvenanceCustodyBindingCompared !== true || prior.rootCustodyAttestationLifecycleCompared !== true ||
        prior.terminalCustodyAttestationLifecycleCompared !== true || prior.rootCustodyAttestationChronologyCompared !== true ||
        prior.terminalCustodyAttestationChronologyCompared !== true || prior.crossAnchorIdentityDistinctnessCompared !== true ||
        prior.custodyAttestationConsistencyChecked !== true || capabilities.some(k => prior[k] !== false)) {
      return deny("malformed_or_hostile_input");
    }
    const p: Checks = { priorProvenanceCustodyConsistencyDecisionChecked: true };
    const root = exact(rootAuthorityInput, authorityKeys);
    if (!root) return deny("malformed_or_hostile_input", p);
    const r: Checks = { ...p, rootAuthorityEvidenceShapeChecked: true };
    const terminal = exact(terminalAuthorityInput, authorityKeys);
    if (!terminal) return deny("malformed_or_hostile_input", r);
    const t: Checks = { ...r, terminalAuthorityEvidenceShapeChecked: true };
    const rootAtt = exact(rootAttestationInput, attestationKeys);
    if (!rootAtt) return deny("malformed_or_hostile_input", t);
    const ra: Checks = { ...t, rootCustodyAttestationShapeChecked: true };
    const terminalAtt = exact(terminalAttestationInput, attestationKeys);
    if (!terminalAtt) return deny("malformed_or_hostile_input", ra);
    const shapes: Checks = { ...ra, terminalCustodyAttestationShapeChecked: true };
    const rootIssued = instant(root.issuedAt), rootFrom = instant(root.validFrom), rootUntil = instant(root.validUntil);
    const terminalIssued = instant(terminal.issuedAt), terminalFrom = instant(terminal.validFrom),
      terminalUntil = instant(terminal.validUntil);
    const rootAuthorityAt = instant(rootAtt.authorityAttestedAt), rootAttestedAt = instant(rootAtt.attestedAt),
      rootAttFrom = instant(rootAtt.validFrom), rootAttUntil = instant(rootAtt.validUntil);
    const terminalAuthorityAt = instant(terminalAtt.authorityAttestedAt), terminalAttestedAt = instant(terminalAtt.attestedAt),
      terminalAttFrom = instant(terminalAtt.validFrom), terminalAttUntil = instant(terminalAtt.validUntil);
    if (root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
        rootAtt.anchorKind !== "root" || terminalAtt.anchorKind !== "terminal" ||
        ![root.authorityEvidenceIdentity, root.custodianIdentity, root.signerIdentity, root.authorityReference,
          root.delegationScope, root.evidenceDigest, terminal.authorityEvidenceIdentity, terminal.custodianIdentity,
          terminal.signerIdentity, terminal.authorityReference, terminal.delegationScope, terminal.evidenceDigest,
          rootAtt.attestationIdentity, rootAtt.evidenceIdentity, rootAtt.evidenceDigest, rootAtt.custodyEventIdentity,
          rootAtt.custodianIdentity, rootAtt.authorityReference, terminalAtt.attestationIdentity,
          terminalAtt.evidenceIdentity, terminalAtt.evidenceDigest, terminalAtt.custodyEventIdentity,
          terminalAtt.custodianIdentity, terminalAtt.authorityReference].every(nonempty) ||
        [rootIssued, rootFrom, rootUntil, terminalIssued, terminalFrom, terminalUntil, rootAuthorityAt,
          rootAttestedAt, rootAttFrom, rootAttUntil, terminalAuthorityAt, terminalAttestedAt,
          terminalAttFrom, terminalAttUntil].some(v => v === null) ||
        rootIssued! < rootFrom! || rootIssued! > rootUntil! || terminalIssued! < terminalFrom! ||
        terminalIssued! > terminalUntil! || rootAuthorityAt! > rootAttestedAt! ||
        rootAttestedAt! < rootAttFrom! || rootAttestedAt! > rootAttUntil! ||
        terminalAuthorityAt! > terminalAttestedAt! || terminalAttestedAt! < terminalAttFrom! ||
        terminalAttestedAt! > terminalAttUntil! ||
        root.revokedAt !== null || terminal.revokedAt !== null || root.authorityState !== "active" ||
        terminal.authorityState !== "active" || rootAtt.revokedAt !== null || terminalAtt.revokedAt !== null ||
        rootAtt.attestationState !== "active" || terminalAtt.attestationState !== "active") {
      return deny("malformed_or_hostile_input", shapes);
    }
    if (root.authorityReference !== rootAtt.authorityReference) {
      return deny("boundary_anchor_custody_authority_reference_mismatch", shapes);
    }
    const rootRef: Checks = { ...shapes, rootAuthorityReferenceCompared: true };
    if (root.custodianIdentity !== rootAtt.custodianIdentity) {
      return deny("boundary_anchor_custody_authority_reference_mismatch", rootRef);
    }
    const rootCustodian: Checks = { ...rootRef, rootCustodianReferenceCompared: true };
    if (terminal.authorityReference !== terminalAtt.authorityReference) {
      return deny("boundary_anchor_custody_authority_reference_mismatch", rootCustodian);
    }
    const terminalRef: Checks = { ...rootCustodian, terminalAuthorityReferenceCompared: true };
    if (terminal.custodianIdentity !== terminalAtt.custodianIdentity) {
      return deny("boundary_anchor_custody_authority_reference_mismatch", terminalRef);
    }
    const compared: Checks = { ...terminalRef, terminalCustodianReferenceCompared: true,
      authorityReferenceContinuityChecked: true };
    return deny("boundary_anchor_custody_authority_reference_continuity_not_verified", compared);
  } catch { return deny("malformed_or_hostile_input"); }
}
