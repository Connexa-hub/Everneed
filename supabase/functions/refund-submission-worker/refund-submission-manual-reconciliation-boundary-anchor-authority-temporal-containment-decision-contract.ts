// FIN-03 offline deny-only check that terminal authority validity is temporally contained by root authority evidence.
// Temporal containment is structural only; it does not authenticate authority, signatures, delegation, or freshness.
type Reason = "malformed_or_hostile_input" | "authority_evidence_temporal_scope_inconsistent" |
  "authority_evidence_temporal_containment_not_verified";
type Evidence = {
  anchorKind: unknown; authorityEvidenceIdentity: unknown; custodianIdentity: unknown; signerIdentity: unknown;
  authorityReference: unknown; delegationScope: unknown; evidenceDigest: unknown; issuedAt: unknown;
  validFrom: unknown; validUntil: unknown; revokedAt: unknown; authorityState: unknown;
};
export type BoundaryAnchorAuthorityTemporalContainmentDecision = Readonly<{
  boundaryAnchorAuthorityTemporalContainmentDecision: "boundary_anchor_authority_temporal_containment_manual_deny";
  priorAuthorityEvidenceConsistencyChecked: boolean;
  rootAuthorityEvidenceShapeChecked: boolean;
  terminalAuthorityEvidenceShapeChecked: boolean;
  rootIssuancePrecedesTerminalIssuanceCompared: boolean;
  terminalValidityContainedByRootCompared: boolean;
  authorityTemporalContainment: "unverified";
  authorityVerified: false;
  delegationVerified: false;
  authorityFreshnessVerified: false;
  authorityEvidenceAccepted: false;
  provenanceTrusted: false;
  custodyTrusted: false;
  evidenceAccepted: false;
  settlementAuthorized: false;
  settlementAllowed: false;
  closureAllowed: false;
  evidencePersistenceAllowed: false;
  receiptIssueAllowed: false;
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
const keys = ["anchorKind", "authorityEvidenceIdentity", "custodianIdentity", "signerIdentity",
  "authorityReference", "delegationScope", "evidenceDigest", "issuedAt", "validFrom", "validUntil",
  "revokedAt", "authorityState"] as const;
function exactEvidence(value: unknown): Evidence | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k as typeof keys[number]))) return null;
    const out: Record<string, unknown> = Object.create(null);
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(value, key);
      if (!d || !("value" in d) || !d.enumerable) return null;
      out[key] = d.value;
    }
    structuredClone(value);
    return out as Evidence;
  } catch { return null; }
}
const priorKeys = [
  "boundaryAnchorAuthorityEvidenceConsistencyDecision", "execution", "reason",
  "authorityEvidenceIntegrity", "authorityEvidenceAccepted", "stagingWriteAllowed",
  "productionWriteAllowed",
] as const;
function exactPrior(value: unknown): boolean {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    const own = Reflect.ownKeys(value);
    if (own.length !== priorKeys.length ||
        own.some(key => typeof key !== "string" || !priorKeys.includes(key as typeof priorKeys[number]))) return false;
    const descriptors = priorKeys.map(key => Object.getOwnPropertyDescriptor(value, key));
    if (descriptors.some(d => !d || !("value" in d) || !d.enumerable)) return false;
    // structuredClone rejects Proxy instances after the exact own-key and data-descriptor checks.
    structuredClone(value);
    const [tag, execution, reason, integrity, accepted, staging, production] = descriptors;
    return tag!.value === "boundary_anchor_authority_evidence_consistency_manual_deny" &&
      execution!.value === "not_attempted" && reason!.value === "authority_evidence_consistency_not_verified" &&
      integrity!.value === "unverified" && accepted!.value === false && staging!.value === false && production!.value === false;
  } catch { return false; }
}
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
function instant(v: unknown): number | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)) return null;
  const n = Date.parse(v);
  return Number.isFinite(n) && new Date(n).toISOString() === v ? n : null;
}
export function decideBoundaryAnchorAuthorityTemporalContainment(
  priorAuthorityEvidenceConsistencyDecision: unknown,
  rootAuthorityEvidenceInput: unknown,
  terminalAuthorityEvidenceInput: unknown,
): BoundaryAnchorAuthorityTemporalContainmentDecision {
  const deny = (reason: Reason, checked = false): BoundaryAnchorAuthorityTemporalContainmentDecision =>
    Object.freeze({
      boundaryAnchorAuthorityTemporalContainmentDecision: "boundary_anchor_authority_temporal_containment_manual_deny",
      priorAuthorityEvidenceConsistencyChecked: checked, rootAuthorityEvidenceShapeChecked: checked,
      terminalAuthorityEvidenceShapeChecked: checked, rootIssuancePrecedesTerminalIssuanceCompared: checked,
      terminalValidityContainedByRootCompared: checked, authorityTemporalContainment: "unverified",
      authorityVerified: false, delegationVerified: false, authorityFreshnessVerified: false,
      authorityEvidenceAccepted: false, provenanceTrusted: false, custodyTrusted: false, evidenceAccepted: false,
      settlementAuthorized: false, settlementAllowed: false, closureAllowed: false, evidencePersistenceAllowed: false,
      receiptIssueAllowed: false, replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false,
      dispatchAllowed: false, providerCallAllowed: false, releaseAllowed: false, retryAllowed: false,
      migrationAllowed: false, stagingWriteAllowed: false, productionWriteAllowed: false,
      execution: "not_attempted", reason,
    });
  try {
    if (!exactPrior(priorAuthorityEvidenceConsistencyDecision)) return deny("malformed_or_hostile_input");
    const root = exactEvidence(rootAuthorityEvidenceInput), terminal = exactEvidence(terminalAuthorityEvidenceInput);
    if (!root || !terminal || root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
        ![root.authorityEvidenceIdentity, root.custodianIdentity, root.signerIdentity, root.authorityReference,
          root.delegationScope, root.evidenceDigest, terminal.authorityEvidenceIdentity, terminal.custodianIdentity,
          terminal.signerIdentity, terminal.authorityReference, terminal.delegationScope, terminal.evidenceDigest].every(nonempty)) {
      return deny("malformed_or_hostile_input");
    }
    const rootIssued = instant(root.issuedAt), rootFrom = instant(root.validFrom), rootUntil = instant(root.validUntil);
    const terminalIssued = instant(terminal.issuedAt), terminalFrom = instant(terminal.validFrom),
      terminalUntil = instant(terminal.validUntil);
    if ([rootIssued, rootFrom, rootUntil, terminalIssued, terminalFrom, terminalUntil].some(v => v === null) ||
        root.revokedAt !== null || terminal.revokedAt !== null ||
        root.authorityState !== "active" || terminal.authorityState !== "active") {
      return deny("malformed_or_hostile_input");
    }
    if (rootFrom! > rootIssued! || rootIssued! > rootUntil! ||
        terminalFrom! > terminalIssued! || terminalIssued! > terminalUntil!) {
      return deny("authority_evidence_temporal_scope_inconsistent", true);
    }
    if (rootIssued! > terminalIssued! || rootFrom! > terminalFrom! || terminalUntil! > rootUntil! ||
        terminalIssued! < rootFrom! || terminalIssued! > rootUntil!) {
      return deny("authority_evidence_temporal_scope_inconsistent", true);
    }
    // Containment does not prove that either record is authentic or that the root delegated authority.
    return deny("authority_evidence_temporal_containment_not_verified", true);
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
