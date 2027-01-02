// FIN-03 offline deny-only binding check: authority evidence identity and digest against each custody attestation.
// Caller-provided structural agreement cannot authenticate authority, custody, provenance, or evidence.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_authority_evidence_binding_mismatch" |
  "boundary_anchor_authority_evidence_binding_not_verified";
export type BoundaryAnchorAuthorityEvidenceBindingDecision = Readonly<{
  boundaryAnchorAuthorityEvidenceBindingDecision: "boundary_anchor_authority_evidence_binding_manual_deny";
  priorAuthorityReferenceContinuityDecisionChecked: boolean;
  rootAuthorityShapeChecked: boolean;
  terminalAuthorityShapeChecked: boolean;
  rootAttestationShapeChecked: boolean;
  terminalAttestationShapeChecked: boolean;
  rootEvidenceIdentityCompared: boolean;
  rootEvidenceDigestCompared: boolean;
  terminalEvidenceIdentityCompared: boolean;
  terminalEvidenceDigestCompared: boolean;
  authorityEvidenceBindingChecked: boolean;
  authorityEvidenceBinding: "unverified";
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
  "boundaryAnchorCustodyAuthorityReferenceContinuityDecision", "priorProvenanceCustodyConsistencyDecisionChecked",
  "rootAuthorityEvidenceShapeChecked", "terminalAuthorityEvidenceShapeChecked", "rootCustodyAttestationShapeChecked",
  "terminalCustodyAttestationShapeChecked", "rootAuthorityReferenceCompared", "terminalAuthorityReferenceCompared",
  "rootCustodianReferenceCompared", "terminalCustodianReferenceCompared", "authorityReferenceContinuityChecked",
  "authorityReferenceContinuity", "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed", "execution", "reason",
] as const;
const authorityKeys = ["anchorKind", "authorityEvidenceIdentity", "custodianIdentity", "signerIdentity",
  "authorityReference", "delegationScope", "evidenceDigest", "issuedAt", "validFrom", "validUntil",
  "revokedAt", "authorityState"] as const;
const attestationKeys = ["anchorKind", "attestationIdentity", "evidenceIdentity", "evidenceDigest",
  "custodyEventIdentity", "custodianIdentity", "authorityReference", "authorityAttestedAt", "attestedAt",
  "validFrom", "validUntil", "revokedAt", "attestationState"] as const;
const capabilities = ["authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed",
  "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"] as const;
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
export function decideBoundaryAnchorAuthorityEvidenceBinding(
  priorInput: unknown, rootAuthorityInput: unknown, rootAttestationInput: unknown,
  terminalAuthorityInput: unknown, terminalAttestationInput: unknown,
): BoundaryAnchorAuthorityEvidenceBindingDecision {
  type Checks = Partial<Pick<BoundaryAnchorAuthorityEvidenceBindingDecision,
    "priorAuthorityReferenceContinuityDecisionChecked" | "rootAuthorityShapeChecked" |
    "terminalAuthorityShapeChecked" | "rootAttestationShapeChecked" | "terminalAttestationShapeChecked" |
    "rootEvidenceIdentityCompared" | "rootEvidenceDigestCompared" | "terminalEvidenceIdentityCompared" |
    "terminalEvidenceDigestCompared" | "authorityEvidenceBindingChecked">>;
  const deny = (reason: Reason, c: Checks = {}): BoundaryAnchorAuthorityEvidenceBindingDecision => Object.freeze({
    boundaryAnchorAuthorityEvidenceBindingDecision: "boundary_anchor_authority_evidence_binding_manual_deny",
    priorAuthorityReferenceContinuityDecisionChecked: c.priorAuthorityReferenceContinuityDecisionChecked ?? false,
    rootAuthorityShapeChecked: c.rootAuthorityShapeChecked ?? false,
    terminalAuthorityShapeChecked: c.terminalAuthorityShapeChecked ?? false,
    rootAttestationShapeChecked: c.rootAttestationShapeChecked ?? false,
    terminalAttestationShapeChecked: c.terminalAttestationShapeChecked ?? false,
    rootEvidenceIdentityCompared: c.rootEvidenceIdentityCompared ?? false,
    rootEvidenceDigestCompared: c.rootEvidenceDigestCompared ?? false,
    terminalEvidenceIdentityCompared: c.terminalEvidenceIdentityCompared ?? false,
    terminalEvidenceDigestCompared: c.terminalEvidenceDigestCompared ?? false,
    authorityEvidenceBindingChecked: c.authorityEvidenceBindingChecked ?? false,
    authorityEvidenceBinding: "unverified",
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
    const prior = exact(priorInput, priorKeys);
    if (!prior || prior.boundaryAnchorCustodyAuthorityReferenceContinuityDecision !==
      "boundary_anchor_custody_authority_reference_continuity_manual_deny" ||
      prior.reason !== "boundary_anchor_custody_authority_reference_continuity_not_verified" ||
      prior.authorityReferenceContinuity !== "unverified" || prior.execution !== "not_attempted" ||
      prior.priorProvenanceCustodyConsistencyDecisionChecked !== true ||
      prior.rootAuthorityEvidenceShapeChecked !== true || prior.terminalAuthorityEvidenceShapeChecked !== true ||
      prior.rootCustodyAttestationShapeChecked !== true || prior.terminalCustodyAttestationShapeChecked !== true ||
      prior.rootAuthorityReferenceCompared !== true || prior.terminalAuthorityReferenceCompared !== true ||
      prior.rootCustodianReferenceCompared !== true || prior.terminalCustodianReferenceCompared !== true ||
      prior.authorityReferenceContinuityChecked !== true || capabilities.some(k => prior[k] !== false)) {
      return deny("malformed_or_hostile_input");
    }
    const p: Checks = { priorAuthorityReferenceContinuityDecisionChecked: true };
    const root = exact(rootAuthorityInput, authorityKeys);
    if (!root) return deny("malformed_or_hostile_input", p);
    const r: Checks = { ...p, rootAuthorityShapeChecked: true };
    const terminal = exact(terminalAuthorityInput, authorityKeys);
    if (!terminal) return deny("malformed_or_hostile_input", r);
    const t: Checks = { ...r, terminalAuthorityShapeChecked: true };
    const rootAtt = exact(rootAttestationInput, attestationKeys);
    if (!rootAtt) return deny("malformed_or_hostile_input", t);
    const ra: Checks = { ...t, rootAttestationShapeChecked: true };
    const terminalAtt = exact(terminalAttestationInput, attestationKeys);
    if (!terminalAtt) return deny("malformed_or_hostile_input", ra);
    const all: Checks = { ...ra, terminalAttestationShapeChecked: true };
    if (root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
      rootAtt.anchorKind !== "root" || terminalAtt.anchorKind !== "terminal" ||
      ![root.authorityEvidenceIdentity, root.evidenceDigest, terminal.authorityEvidenceIdentity,
        terminal.evidenceDigest, rootAtt.evidenceIdentity, rootAtt.evidenceDigest,
        terminalAtt.evidenceIdentity, terminalAtt.evidenceDigest].every(nonempty)) {
      return deny("malformed_or_hostile_input", all);
    }
    if (root.authorityEvidenceIdentity !== rootAtt.evidenceIdentity)
      return deny("boundary_anchor_authority_evidence_binding_mismatch", all);
    const ri: Checks = { ...all, rootEvidenceIdentityCompared: true };
    if (root.evidenceDigest !== rootAtt.evidenceDigest)
      return deny("boundary_anchor_authority_evidence_binding_mismatch", ri);
    const rd: Checks = { ...ri, rootEvidenceDigestCompared: true };
    if (terminal.authorityEvidenceIdentity !== terminalAtt.evidenceIdentity)
      return deny("boundary_anchor_authority_evidence_binding_mismatch", rd);
    const ti: Checks = { ...rd, terminalEvidenceIdentityCompared: true };
    if (terminal.evidenceDigest !== terminalAtt.evidenceDigest)
      return deny("boundary_anchor_authority_evidence_binding_mismatch", ti);
    return deny("boundary_anchor_authority_evidence_binding_not_verified", {
      ...ti, terminalEvidenceDigestCompared: true, authorityEvidenceBindingChecked: true,
    });
  } catch { return deny("malformed_or_hostile_input"); }
}
