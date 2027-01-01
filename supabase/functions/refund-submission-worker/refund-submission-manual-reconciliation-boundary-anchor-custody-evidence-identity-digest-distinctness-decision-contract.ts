// FIN-03 offline deny-only check that root and terminal custody attestations do not reuse evidence identity or digest.
// Distinct caller-supplied evidence identifiers are structural data, not proof of evidence authenticity or custody.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_custody_evidence_identity_reused" |
  "boundary_anchor_custody_evidence_digest_reused" | "boundary_anchor_custody_evidence_distinctness_not_verified";
export type BoundaryAnchorCustodyEvidenceDistinctnessDecision = Readonly<{
  boundaryAnchorCustodyEvidenceDistinctnessDecision: "boundary_anchor_custody_evidence_distinctness_manual_deny";
  priorCustodianDistinctnessDecisionChecked: boolean;
  rootAttestationShapeChecked: boolean;
  terminalAttestationShapeChecked: boolean;
  rootEvidenceIdentityChecked: boolean;
  terminalEvidenceIdentityChecked: boolean;
  crossAnchorEvidenceIdentityCompared: boolean;
  rootEvidenceDigestChecked: boolean;
  terminalEvidenceDigestChecked: boolean;
  crossAnchorEvidenceDigestCompared: boolean;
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
  "boundaryAnchorCustodyAttestationCustodianDistinctnessDecision", "priorCustodyAttestationChronologyDecisionChecked",
  "rootAttestationShapeChecked", "terminalAttestationShapeChecked", "rootCustodianIdentityChecked",
  "terminalCustodianIdentityChecked", "crossAnchorCustodianDistinctnessCompared", "custodyAttestationCustodianDistinctness",
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed",
  "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed", "execution", "reason",
] as const;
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
      const valueType = typeof d.value;
      if (d.value !== null && valueType !== "string" && valueType !== "boolean" && valueType !== "number") return null;
      out[key] = d.value;
    }
    return out;
  } catch { return null; }
}
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
export function decideBoundaryAnchorCustodyEvidenceDistinctness(
  priorInput: unknown, rootInput: unknown, terminalInput: unknown,
): BoundaryAnchorCustodyEvidenceDistinctnessDecision {
  type Checks = Partial<Pick<BoundaryAnchorCustodyEvidenceDistinctnessDecision,
    "priorCustodianDistinctnessDecisionChecked" | "rootAttestationShapeChecked" |
    "terminalAttestationShapeChecked" | "rootEvidenceIdentityChecked" | "terminalEvidenceIdentityChecked" |
    "crossAnchorEvidenceIdentityCompared" | "rootEvidenceDigestChecked" | "terminalEvidenceDigestChecked" |
    "crossAnchorEvidenceDigestCompared">>;
  const deny = (reason: Reason, c: Checks = {}): BoundaryAnchorCustodyEvidenceDistinctnessDecision =>
    Object.freeze({
      boundaryAnchorCustodyEvidenceDistinctnessDecision: "boundary_anchor_custody_evidence_distinctness_manual_deny",
      priorCustodianDistinctnessDecisionChecked: c.priorCustodianDistinctnessDecisionChecked ?? false,
      rootAttestationShapeChecked: c.rootAttestationShapeChecked ?? false,
      terminalAttestationShapeChecked: c.terminalAttestationShapeChecked ?? false,
      rootEvidenceIdentityChecked: c.rootEvidenceIdentityChecked ?? false,
      terminalEvidenceIdentityChecked: c.terminalEvidenceIdentityChecked ?? false,
      crossAnchorEvidenceIdentityCompared: c.crossAnchorEvidenceIdentityCompared ?? false,
      rootEvidenceDigestChecked: c.rootEvidenceDigestChecked ?? false,
      terminalEvidenceDigestChecked: c.terminalEvidenceDigestChecked ?? false,
      crossAnchorEvidenceDigestCompared: c.crossAnchorEvidenceDigestCompared ?? false,
      custodyEvidenceDistinctness: "unverified",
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
    if (!prior || prior.boundaryAnchorCustodyAttestationCustodianDistinctnessDecision !==
        "boundary_anchor_custody_attestation_custodian_distinctness_manual_deny" ||
        prior.reason !== "boundary_anchor_custody_attestation_custodian_distinctness_not_verified" ||
        prior.custodyAttestationCustodianDistinctness !== "unverified" || prior.execution !== "not_attempted" ||
        prior.priorCustodyAttestationChronologyDecisionChecked !== true ||
        prior.rootAttestationShapeChecked !== true || prior.terminalAttestationShapeChecked !== true ||
        prior.rootCustodianIdentityChecked !== true || prior.terminalCustodianIdentityChecked !== true ||
        prior.crossAnchorCustodianDistinctnessCompared !== true ||
        capabilities.some(k => prior[k] !== false)) return deny("malformed_or_hostile_input");
    const p: Checks = { priorCustodianDistinctnessDecisionChecked: true };
    const root = exact(rootInput, attestationKeys);
    if (!root) return deny("malformed_or_hostile_input", p);
    const r: Checks = { ...p, rootAttestationShapeChecked: true };
    const terminal = exact(terminalInput, attestationKeys);
    if (!terminal) return deny("malformed_or_hostile_input", r);
    const both: Checks = { ...r, terminalAttestationShapeChecked: true };
    if (root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
        ![root.attestationIdentity, root.evidenceIdentity, root.evidenceDigest, root.custodyEventIdentity,
          root.custodianIdentity, root.authorityReference, terminal.attestationIdentity, terminal.evidenceIdentity,
          terminal.evidenceDigest, terminal.custodyEventIdentity, terminal.custodianIdentity,
          terminal.authorityReference].every(nonempty) ||
        root.revokedAt !== null || terminal.revokedAt !== null ||
        root.attestationState !== "active" || terminal.attestationState !== "active") {
      return deny("malformed_or_hostile_input", both);
    }
    const rootIdentity: Checks = { ...both, rootEvidenceIdentityChecked: true };
    const terminalIdentity: Checks = { ...rootIdentity, terminalEvidenceIdentityChecked: true };
    if (root.evidenceIdentity === terminal.evidenceIdentity) {
      return deny("boundary_anchor_custody_evidence_identity_reused", terminalIdentity);
    }
    const identityCompared: Checks = { ...terminalIdentity, crossAnchorEvidenceIdentityCompared: true };
    const rootDigest: Checks = { ...identityCompared, rootEvidenceDigestChecked: true };
    const terminalDigest: Checks = { ...rootDigest, terminalEvidenceDigestChecked: true };
    if (root.evidenceDigest === terminal.evidenceDigest) {
      return deny("boundary_anchor_custody_evidence_digest_reused", terminalDigest);
    }
    return deny("boundary_anchor_custody_evidence_distinctness_not_verified", {
      ...terminalDigest, crossAnchorEvidenceDigestCompared: true,
    });
  } catch { return deny("malformed_or_hostile_input"); }
}
