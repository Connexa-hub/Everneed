// FIN-03 offline deny-only structural consistency for root/terminal authority evidence.
// Structural agreement is not proof of signer identity, delegation, authenticity, or current authority.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "authority_evidence_binding_inconsistent" |
  "authority_evidence_lifecycle_inconsistent" | "authority_evidence_consistency_not_verified";
export type BoundaryAnchorAuthorityEvidenceConsistencyDecision = Readonly<{
  boundaryAnchorAuthorityEvidenceConsistencyDecision: "boundary_anchor_authority_evidence_consistency_manual_deny";
  priorIndependentAuthorityDecisionChecked: boolean;
  rootAuthorityEvidenceShapeChecked: boolean;
  terminalAuthorityEvidenceShapeChecked: boolean;
  authorityEvidenceBindingCompared: boolean;
  authorityLifecycleChronologyCompared: boolean;
  crossAnchorCustodianDistinctnessCompared: boolean;
  crossAnchorSignerDistinctnessCompared: boolean;
  authorityEvidenceIntegrity: "unverified";
  independentCustodyAuthorityVerified: false;
  independentSignerAuthorityVerified: false;
  delegationAuthorityVerified: false;
  authorityFreshnessVerified: false;
  authorityRevocationStatusVerified: false;
  authorityEvidenceAccepted: false;
  provenanceTrusted: false;
  custodyTrusted: false;
  evidenceAccepted: false;
  snapshotTrusted: false;
  settlementAuthorized: false;
  settlementAllowed: false;
  reconciliationClosureAllowed: false;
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
  settlementSubmissionAllowed: false;
  settlementReleaseAllowed: false;
  journalWriteAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  migrationAllowed: false;
  stagingWriteAllowed: false;
  productionWriteAllowed: false;
  execution: "not_attempted";
  reason: Reason;
}>;
const keys = ["anchorKind", "authorityEvidenceIdentity", "custodianIdentity", "signerIdentity",
  "authorityReference", "delegationScope", "evidenceDigest", "issuedAt", "validFrom",
  "validUntil", "revokedAt", "authorityState"] as const;
const caps = ["independentCustodyAuthorityVerified", "independentSignerAuthorityVerified",
  "delegationAuthorityVerified", "authorityFreshnessVerified", "authorityRevocationStatusVerified",
  "authorityEvidenceAccepted", "provenanceTrusted", "custodyTrusted", "evidenceAccepted",
  "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "reconciliationClosureAllowed",
  "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
  "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "settlementSubmissionAllowed",
  "settlementReleaseAllowed", "journalWriteAllowed", "releaseAllowed", "retryAllowed",
  "automaticReconciliationAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"] as const;
function exact(value: unknown): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k as typeof keys[number]))) return null;
    const out: Obj = Object.create(null);
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(value, key);
      if (!d || !("value" in d) || !d.enumerable) return null;
      out[key] = d.value;
    }
    return out;
  } catch { return null; }
}
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
function instant(v: unknown): number | null {
  if (typeof v !== "string" ||
      !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$/.test(v)) return null;
  const n = Date.parse(v);
  return Number.isFinite(n) && new Date(n).toISOString() === v ? n : null;
}
export function decideBoundaryAnchorAuthorityEvidenceConsistency(
  priorIndependentAuthorityDecision: unknown,
  rootAuthorityEvidenceInput: unknown,
  terminalAuthorityEvidenceInput: unknown,
): BoundaryAnchorAuthorityEvidenceConsistencyDecision {
  const deny = (reason: Reason, checked = false): BoundaryAnchorAuthorityEvidenceConsistencyDecision => {
    const result = {
      boundaryAnchorAuthorityEvidenceConsistencyDecision: "boundary_anchor_authority_evidence_consistency_manual_deny" as const,
      priorIndependentAuthorityDecisionChecked: checked,
      rootAuthorityEvidenceShapeChecked: checked,
      terminalAuthorityEvidenceShapeChecked: checked,
      authorityEvidenceBindingCompared: checked,
      authorityLifecycleChronologyCompared: checked,
      crossAnchorCustodianDistinctnessCompared: checked,
      crossAnchorSignerDistinctnessCompared: checked,
      authorityEvidenceIntegrity: "unverified" as const,
      independentCustodyAuthorityVerified: false as const, independentSignerAuthorityVerified: false as const,
      delegationAuthorityVerified: false as const, authorityFreshnessVerified: false as const,
      authorityRevocationStatusVerified: false as const, authorityEvidenceAccepted: false as const,
      provenanceTrusted: false as const, custodyTrusted: false as const, evidenceAccepted: false as const,
      snapshotTrusted: false as const, settlementAuthorized: false as const, settlementAllowed: false as const,
      reconciliationClosureAllowed: false as const, closureAllowed: false as const, evidenceReadAllowed: false as const,
      evidenceDisclosureAllowed: false as const, evidencePersistenceAllowed: false as const,
      receiptIssueAllowed: false as const, receiptAcceptanceAllowed: false as const, replayConsumptionAllowed: false as const,
      queueingAllowed: false as const, notificationAllowed: false as const, dispatchAllowed: false as const,
      providerCallAllowed: false as const, settlementSubmissionAllowed: false as const,
      settlementReleaseAllowed: false as const, journalWriteAllowed: false as const, releaseAllowed: false as const,
      retryAllowed: false as const, automaticReconciliationAllowed: false as const, migrationAllowed: false as const,
      stagingWriteAllowed: false as const, productionWriteAllowed: false as const,
      execution: "not_attempted" as const, reason,
    };
    return Object.freeze(result);
  };
  try {
    if (typeof priorIndependentAuthorityDecision !== "object" || priorIndependentAuthorityDecision === null) {
      return deny("malformed_or_hostile_input");
    }
    const priorTag = Object.getOwnPropertyDescriptor(priorIndependentAuthorityDecision, "boundaryAnchorIndependentAuthorityDecision");
    const priorExecution = Object.getOwnPropertyDescriptor(priorIndependentAuthorityDecision, "execution");
    const priorReason = Object.getOwnPropertyDescriptor(priorIndependentAuthorityDecision, "reason");
    if (!priorTag || !("value" in priorTag) || priorTag.value !== "boundary_anchor_independent_authority_manual_deny" ||
        !priorExecution || !("value" in priorExecution) || priorExecution.value !== "not_attempted" ||
        !priorReason || !("value" in priorReason) || priorReason.value !== "independent_boundary_anchor_custody_authority_not_verified") {
      return deny("malformed_or_hostile_input");
    }
    const root = exact(rootAuthorityEvidenceInput);
    const terminal = exact(terminalAuthorityEvidenceInput);
    if (!root || !terminal) return deny("malformed_or_hostile_input");
    if (root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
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
      return deny("authority_evidence_lifecycle_inconsistent");
    }
    if (rootFrom! > rootIssued! || rootIssued! > rootUntil! ||
        terminalFrom! > terminalIssued! || terminalIssued! > terminalUntil!) {
      return deny("authority_evidence_lifecycle_inconsistent");
    }
    if (root.authorityEvidenceIdentity === terminal.authorityEvidenceIdentity ||
        root.evidenceDigest === terminal.evidenceDigest ||
        root.custodianIdentity === terminal.custodianIdentity ||
        root.signerIdentity === terminal.signerIdentity ||
        root.authorityReference !== terminal.authorityReference ||
        root.delegationScope !== terminal.delegationScope) {
      return deny("authority_evidence_binding_inconsistent", true);
    }
    // Matching structural fields do not authenticate signatures, prove delegation, or establish current validity.
    return deny("authority_evidence_consistency_not_verified", true);
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
