// FIN-03 offline deny-only comparison of a caller-supplied observation instant against root/terminal authority windows.
// This is deterministic structural comparison only: it does not establish trusted time, authenticity, or current authority.
type Reason = "malformed_or_hostile_input" | "authority_observation_outside_evidence_window" |
  "authority_observation_window_not_verified";
type Evidence = Record<string, unknown>;
export type BoundaryAnchorAuthorityObservationWindowDecision = Readonly<{
  boundaryAnchorAuthorityObservationWindowDecision: "boundary_anchor_authority_observation_window_manual_deny";
  priorAuthorityTemporalContainmentDecisionChecked: boolean;
  rootAuthorityEvidenceShapeChecked: boolean;
  terminalAuthorityEvidenceShapeChecked: boolean;
  observationInstantParsed: boolean;
  observationWithinRootWindowCompared: boolean;
  observationWithinTerminalWindowCompared: boolean;
  authorityObservationWindow: "unverified";
  trustedObservationTime: false;
  authorityFreshnessVerified: false;
  authorityVerified: false;
  delegationVerified: false;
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
const evidenceKeys = ["anchorKind", "authorityEvidenceIdentity", "custodianIdentity", "signerIdentity",
  "authorityReference", "delegationScope", "evidenceDigest", "issuedAt", "validFrom", "validUntil",
  "revokedAt", "authorityState"] as const;
const priorKeys = [
  "boundaryAnchorAuthorityTemporalContainmentDecision", "priorAuthorityEvidenceConsistencyChecked",
  "rootAuthorityEvidenceShapeChecked", "terminalAuthorityEvidenceShapeChecked",
  "rootIssuancePrecedesTerminalIssuanceCompared", "terminalValidityContainedByRootCompared",
  "authorityTemporalContainment", "authorityVerified", "delegationVerified", "authorityFreshnessVerified",
  "authorityEvidenceAccepted", "provenanceTrusted", "custodyTrusted", "evidenceAccepted",
  "settlementAuthorized", "settlementAllowed", "closureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
function exactObject(value: unknown, keys: readonly string[]): Evidence | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== keys.length || own.some(k => typeof k !== "string" || !keys.includes(k))) return null;
    const out: Evidence = Object.create(null);
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(value, key);
      if (!d || !("value" in d) || !d.enumerable) return null;
      out[key] = d.value;
    }
    structuredClone(value);
    return out;
  } catch { return null; }
}
function instant(value: unknown): number | null {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$/.test(value)) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value ? parsed : null;
}
const nonempty = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.trim() === value;
export function decideBoundaryAnchorAuthorityObservationWindow(
  priorAuthorityTemporalContainmentDecision: unknown,
  rootAuthorityEvidenceInput: unknown,
  terminalAuthorityEvidenceInput: unknown,
  observationInstantInput: unknown,
): BoundaryAnchorAuthorityObservationWindowDecision {
  const deny = (reason: Reason, checked = false): BoundaryAnchorAuthorityObservationWindowDecision =>
    Object.freeze({
      boundaryAnchorAuthorityObservationWindowDecision: "boundary_anchor_authority_observation_window_manual_deny",
      priorAuthorityTemporalContainmentDecisionChecked: checked, rootAuthorityEvidenceShapeChecked: checked,
      terminalAuthorityEvidenceShapeChecked: checked, observationInstantParsed: checked,
      observationWithinRootWindowCompared: checked, observationWithinTerminalWindowCompared: checked,
      authorityObservationWindow: "unverified", trustedObservationTime: false, authorityFreshnessVerified: false,
      authorityVerified: false, delegationVerified: false, authorityEvidenceAccepted: false,
      provenanceTrusted: false, custodyTrusted: false, evidenceAccepted: false, settlementAuthorized: false,
      settlementAllowed: false, closureAllowed: false, evidencePersistenceAllowed: false, receiptIssueAllowed: false,
      replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false, dispatchAllowed: false,
      providerCallAllowed: false, releaseAllowed: false, retryAllowed: false, migrationAllowed: false,
      stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted", reason,
    });
  try {
    const prior = exactObject(priorAuthorityTemporalContainmentDecision, priorKeys);
    if (!prior || prior.boundaryAnchorAuthorityTemporalContainmentDecision !==
        "boundary_anchor_authority_temporal_containment_manual_deny" ||
        prior.reason !== "authority_evidence_temporal_containment_not_verified" ||
        prior.authorityTemporalContainment !== "unverified" || prior.execution !== "not_attempted" ||
        prior.priorAuthorityEvidenceConsistencyChecked !== true || prior.rootAuthorityEvidenceShapeChecked !== true ||
        prior.terminalAuthorityEvidenceShapeChecked !== true || prior.rootIssuancePrecedesTerminalIssuanceCompared !== true ||
        prior.terminalValidityContainedByRootCompared !== true ||
        ["authorityVerified", "delegationVerified", "authorityFreshnessVerified", "authorityEvidenceAccepted",
          "provenanceTrusted", "custodyTrusted", "evidenceAccepted", "settlementAuthorized", "settlementAllowed",
          "closureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed", "replayConsumptionAllowed",
          "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed",
          "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"]
          .some(key => prior[key] !== false)) return deny("malformed_or_hostile_input");
    const root = exactObject(rootAuthorityEvidenceInput, evidenceKeys);
    const terminal = exactObject(terminalAuthorityEvidenceInput, evidenceKeys);
    if (!root || !terminal || root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
        ![root.authorityEvidenceIdentity, root.custodianIdentity, root.signerIdentity, root.authorityReference,
          root.delegationScope, root.evidenceDigest, terminal.authorityEvidenceIdentity, terminal.custodianIdentity,
          terminal.signerIdentity, terminal.authorityReference, terminal.delegationScope, terminal.evidenceDigest]
          .every(nonempty)) return deny("malformed_or_hostile_input");
    const rootIssued = instant(root.issuedAt), rootFrom = instant(root.validFrom), rootUntil = instant(root.validUntil);
    const terminalIssued = instant(terminal.issuedAt), terminalFrom = instant(terminal.validFrom),
      terminalUntil = instant(terminal.validUntil), observed = instant(observationInstantInput);
    if ([rootIssued, rootFrom, rootUntil, terminalIssued, terminalFrom, terminalUntil, observed].some(v => v === null) ||
        root.revokedAt !== null || terminal.revokedAt !== null ||
        root.authorityState !== "active" || terminal.authorityState !== "active") {
      return deny("malformed_or_hostile_input");
    }
    if (rootFrom! > rootIssued! || rootIssued! > rootUntil! || terminalFrom! > terminalIssued! ||
        terminalIssued! > terminalUntil!) return deny("malformed_or_hostile_input");
    const withinRoot = observed! >= rootIssued! && observed! >= rootFrom! && observed! <= rootUntil!;
    const withinTerminal = observed! >= terminalIssued! && observed! >= terminalFrom! && observed! <= terminalUntil!;
    if (!withinRoot || !withinTerminal) return deny("authority_observation_outside_evidence_window", true);
    // A supplied timestamp is untrusted input. Structural inclusion cannot establish trusted time or freshness.
    return deny("authority_observation_window_not_verified", true);
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
