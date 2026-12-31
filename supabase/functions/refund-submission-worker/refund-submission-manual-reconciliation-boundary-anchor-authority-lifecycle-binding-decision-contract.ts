// FIN-03 offline deny-only lifecycle binding between each boundary authority record and custody attestation.
// Structural lifecycle agreement is not proof of authority, custody, or operational permission.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_authority_lifecycle_binding_mismatch" |
  "boundary_anchor_authority_lifecycle_binding_not_verified";
export type BoundaryAnchorAuthorityLifecycleBindingDecision = Readonly<{
  boundaryAnchorAuthorityLifecycleBindingDecision: "boundary_anchor_authority_lifecycle_binding_manual_deny";
  priorAuthorityEvidenceBindingDecisionChecked: boolean;
  rootAuthorityShapeChecked: boolean; terminalAuthorityShapeChecked: boolean;
  rootAttestationShapeChecked: boolean; terminalAttestationShapeChecked: boolean;
  rootValidityStartCompared: boolean; rootValidityEndCompared: boolean;
  rootRevocationCompared: boolean; rootStateCompared: boolean;
  terminalValidityStartCompared: boolean; terminalValidityEndCompared: boolean;
  terminalRevocationCompared: boolean; terminalStateCompared: boolean;
  authorityLifecycleBindingChecked: boolean; authorityLifecycleBinding: "unverified";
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
  "boundaryAnchorAuthorityEvidenceBindingDecision", "priorAuthorityReferenceContinuityDecisionChecked",
  "rootAuthorityShapeChecked", "terminalAuthorityShapeChecked", "rootAttestationShapeChecked",
  "terminalAttestationShapeChecked", "rootEvidenceIdentityCompared", "rootEvidenceDigestCompared",
  "terminalEvidenceIdentityCompared", "terminalEvidenceDigestCompared", "authorityEvidenceBindingChecked",
  "authorityEvidenceBinding", "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
  "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed",
  "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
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
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed"] as const;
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
export function decideBoundaryAnchorAuthorityLifecycleBinding(
  priorInput: unknown, rootAuthorityInput: unknown, rootAttestationInput: unknown,
  terminalAuthorityInput: unknown, terminalAttestationInput: unknown,
): BoundaryAnchorAuthorityLifecycleBindingDecision {
  type Checks = Partial<Pick<BoundaryAnchorAuthorityLifecycleBindingDecision,
    "priorAuthorityEvidenceBindingDecisionChecked" | "rootAuthorityShapeChecked" | "terminalAuthorityShapeChecked" |
    "rootAttestationShapeChecked" | "terminalAttestationShapeChecked" | "rootValidityStartCompared" |
    "rootValidityEndCompared" | "rootRevocationCompared" | "rootStateCompared" |
    "terminalValidityStartCompared" | "terminalValidityEndCompared" | "terminalRevocationCompared" |
    "terminalStateCompared" | "authorityLifecycleBindingChecked">>;
  const deny = (reason: Reason, c: Checks = {}): BoundaryAnchorAuthorityLifecycleBindingDecision => Object.freeze({
    boundaryAnchorAuthorityLifecycleBindingDecision: "boundary_anchor_authority_lifecycle_binding_manual_deny",
    priorAuthorityEvidenceBindingDecisionChecked: c.priorAuthorityEvidenceBindingDecisionChecked ?? false,
    rootAuthorityShapeChecked: c.rootAuthorityShapeChecked ?? false,
    terminalAuthorityShapeChecked: c.terminalAuthorityShapeChecked ?? false,
    rootAttestationShapeChecked: c.rootAttestationShapeChecked ?? false,
    terminalAttestationShapeChecked: c.terminalAttestationShapeChecked ?? false,
    rootValidityStartCompared: c.rootValidityStartCompared ?? false,
    rootValidityEndCompared: c.rootValidityEndCompared ?? false,
    rootRevocationCompared: c.rootRevocationCompared ?? false,
    rootStateCompared: c.rootStateCompared ?? false,
    terminalValidityStartCompared: c.terminalValidityStartCompared ?? false,
    terminalValidityEndCompared: c.terminalValidityEndCompared ?? false,
    terminalRevocationCompared: c.terminalRevocationCompared ?? false,
    terminalStateCompared: c.terminalStateCompared ?? false,
    authorityLifecycleBindingChecked: c.authorityLifecycleBindingChecked ?? false,
    authorityLifecycleBinding: "unverified",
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
    if (!prior || prior.boundaryAnchorAuthorityEvidenceBindingDecision !==
      "boundary_anchor_authority_evidence_binding_manual_deny" ||
      prior.reason !== "boundary_anchor_authority_evidence_binding_not_verified" ||
      prior.authorityEvidenceBinding !== "unverified" || prior.execution !== "not_attempted" ||
      prior.priorAuthorityReferenceContinuityDecisionChecked !== true ||
      prior.rootAuthorityShapeChecked !== true || prior.terminalAuthorityShapeChecked !== true ||
      prior.rootAttestationShapeChecked !== true || prior.terminalAttestationShapeChecked !== true ||
      prior.rootEvidenceIdentityCompared !== true || prior.rootEvidenceDigestCompared !== true ||
      prior.terminalEvidenceIdentityCompared !== true || prior.terminalEvidenceDigestCompared !== true ||
      prior.authorityEvidenceBindingChecked !== true || capabilities.some(k => prior[k] !== false)) {
      return deny("malformed_or_hostile_input");
    }
    const p: Checks = { priorAuthorityEvidenceBindingDecisionChecked: true };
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
      !["active", "revoked"].includes(String(root.authorityState)) ||
      !["active", "revoked"].includes(String(terminal.authorityState)) ||
      !["active", "revoked"].includes(String(rootAtt.attestationState)) ||
      !["active", "revoked"].includes(String(terminalAtt.attestationState)) ||
      ![root.validFrom, root.validUntil, terminal.validFrom, terminal.validUntil,
        rootAtt.validFrom, rootAtt.validUntil, terminalAtt.validFrom, terminalAtt.validUntil]
        .every(v => typeof v === "string" && v.length > 0) ||
      ![root.revokedAt, terminal.revokedAt, rootAtt.revokedAt, terminalAtt.revokedAt]
        .every(v => v === null || (typeof v === "string" && v.length > 0))) {
      return deny("malformed_or_hostile_input", all);
    }
    if (root.validFrom !== rootAtt.validFrom) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", all);
    const r1: Checks = { ...all, rootValidityStartCompared: true };
    if (root.validUntil !== rootAtt.validUntil) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", r1);
    const r2: Checks = { ...r1, rootValidityEndCompared: true };
    if (root.revokedAt !== rootAtt.revokedAt) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", r2);
    const r3: Checks = { ...r2, rootRevocationCompared: true };
    if (root.authorityState !== rootAtt.attestationState) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", r3);
    const r4: Checks = { ...r3, rootStateCompared: true };
    if (terminal.validFrom !== terminalAtt.validFrom) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", r4);
    const t1: Checks = { ...r4, terminalValidityStartCompared: true };
    if (terminal.validUntil !== terminalAtt.validUntil) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", t1);
    const t2: Checks = { ...t1, terminalValidityEndCompared: true };
    if (terminal.revokedAt !== terminalAtt.revokedAt) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", t2);
    const t3: Checks = { ...t2, terminalRevocationCompared: true };
    if (terminal.authorityState !== terminalAtt.attestationState) return deny("boundary_anchor_authority_lifecycle_binding_mismatch", t3);
    return deny("boundary_anchor_authority_lifecycle_binding_not_verified", {
      ...t3, terminalStateCompared: true, authorityLifecycleBindingChecked: true,
    });
  } catch { return deny("malformed_or_hostile_input"); }
}
