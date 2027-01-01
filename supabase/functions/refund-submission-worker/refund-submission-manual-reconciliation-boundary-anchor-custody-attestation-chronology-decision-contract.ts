// FIN-03 offline deny-only cross-anchor chronology and validity containment check.
// Ordered caller-supplied records remain untrusted; this contract grants no capability.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_custody_attestation_chronology_mismatch" |
  "boundary_anchor_custody_attestation_chronology_not_verified";
export type BoundaryAnchorCustodyAttestationChronologyDecision = Readonly<{
  boundaryAnchorCustodyAttestationChronologyDecision: "boundary_anchor_custody_attestation_chronology_manual_deny";
  priorCustodyAttestationNonreuseDecisionChecked: boolean;
  rootAttestationShapeChecked: boolean;
  terminalAttestationShapeChecked: boolean;
  rootAuthorityAttestedAtParsed: boolean;
  terminalAuthorityAttestedAtParsed: boolean;
  rootAttestedAtParsed: boolean;
  terminalAttestedAtParsed: boolean;
  rootValidFromParsed: boolean;
  terminalValidFromParsed: boolean;
  rootValidUntilParsed: boolean;
  terminalValidUntilParsed: boolean;
  authorityAttestationChronologyCompared: boolean;
  attestationChronologyCompared: boolean;
  validityStartContainmentCompared: boolean;
  validityEndContainmentCompared: boolean;
  custodyAttestationChronology: "unverified";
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
  "boundaryAnchorCustodyAttestationNonreuseDecision", "priorAuthorityLifecycleBindingDecisionChecked",
  "rootAttestationShapeChecked", "terminalAttestationShapeChecked", "attestationIdentityCompared",
  "custodyEventIdentityCompared", "custodyAttestationNonreuseChecked", "custodyAttestationNonreuse",
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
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
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) return null;
      out[key] = descriptor.value;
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
export function decideBoundaryAnchorCustodyAttestationChronology(
  priorInput: unknown, rootInput: unknown, terminalInput: unknown,
): BoundaryAnchorCustodyAttestationChronologyDecision {
  type Checks = Partial<Pick<BoundaryAnchorCustodyAttestationChronologyDecision,
    "priorCustodyAttestationNonreuseDecisionChecked" | "rootAttestationShapeChecked" |
    "terminalAttestationShapeChecked" | "rootAuthorityAttestedAtParsed" | "terminalAuthorityAttestedAtParsed" |
    "rootAttestedAtParsed" | "terminalAttestedAtParsed" | "rootValidFromParsed" | "terminalValidFromParsed" |
    "rootValidUntilParsed" | "terminalValidUntilParsed" | "authorityAttestationChronologyCompared" |
    "attestationChronologyCompared" | "validityStartContainmentCompared" | "validityEndContainmentCompared">>;
  const deny = (reason: Reason, c: Checks = {}): BoundaryAnchorCustodyAttestationChronologyDecision =>
    Object.freeze({
      boundaryAnchorCustodyAttestationChronologyDecision: "boundary_anchor_custody_attestation_chronology_manual_deny",
      priorCustodyAttestationNonreuseDecisionChecked: c.priorCustodyAttestationNonreuseDecisionChecked ?? false,
      rootAttestationShapeChecked: c.rootAttestationShapeChecked ?? false,
      terminalAttestationShapeChecked: c.terminalAttestationShapeChecked ?? false,
      rootAuthorityAttestedAtParsed: c.rootAuthorityAttestedAtParsed ?? false,
      terminalAuthorityAttestedAtParsed: c.terminalAuthorityAttestedAtParsed ?? false,
      rootAttestedAtParsed: c.rootAttestedAtParsed ?? false,
      terminalAttestedAtParsed: c.terminalAttestedAtParsed ?? false,
      rootValidFromParsed: c.rootValidFromParsed ?? false,
      terminalValidFromParsed: c.terminalValidFromParsed ?? false,
      rootValidUntilParsed: c.rootValidUntilParsed ?? false,
      terminalValidUntilParsed: c.terminalValidUntilParsed ?? false,
      authorityAttestationChronologyCompared: c.authorityAttestationChronologyCompared ?? false,
      attestationChronologyCompared: c.attestationChronologyCompared ?? false,
      validityStartContainmentCompared: c.validityStartContainmentCompared ?? false,
      validityEndContainmentCompared: c.validityEndContainmentCompared ?? false,
      custodyAttestationChronology: "unverified",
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
    if (!prior || prior.boundaryAnchorCustodyAttestationNonreuseDecision !==
        "boundary_anchor_custody_attestation_nonreuse_manual_deny" ||
        prior.reason !== "boundary_anchor_custody_attestation_nonreuse_not_verified" ||
        prior.custodyAttestationNonreuse !== "unverified" || prior.execution !== "not_attempted" ||
        prior.priorAuthorityLifecycleBindingDecisionChecked !== true ||
        prior.rootAttestationShapeChecked !== true || prior.terminalAttestationShapeChecked !== true ||
        prior.attestationIdentityCompared !== true || prior.custodyEventIdentityCompared !== true ||
        prior.custodyAttestationNonreuseChecked !== true || capabilities.some(k => prior[k] !== false)) {
      return deny("malformed_or_hostile_input");
    }
    const p: Checks = { priorCustodyAttestationNonreuseDecisionChecked: true };
    const root = exact(rootInput, attestationKeys);
    if (!root) return deny("malformed_or_hostile_input", p);
    const r: Checks = { ...p, rootAttestationShapeChecked: true };
    const terminal = exact(terminalInput, attestationKeys);
    if (!terminal) return deny("malformed_or_hostile_input", r);
    const both: Checks = { ...r, terminalAttestationShapeChecked: true };
    if (root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
        [root.attestationIdentity, root.custodyEventIdentity, terminal.attestationIdentity,
          terminal.custodyEventIdentity].some(v => typeof v !== "string" || v.length === 0) ||
        root.revokedAt !== null || terminal.revokedAt !== null ||
        root.attestationState !== "active" || terminal.attestationState !== "active") {
      return deny("malformed_or_hostile_input", both);
    }
    const rootAuthority = instant(root.authorityAttestedAt);
    if (rootAuthority === null) return deny("malformed_or_hostile_input", both);
    const rootAuthorityChecks: Checks = { ...both, rootAuthorityAttestedAtParsed: true };
    const terminalAuthority = instant(terminal.authorityAttestedAt);
    if (terminalAuthority === null) return deny("malformed_or_hostile_input", rootAuthorityChecks);
    const authorityParsed: Checks = { ...rootAuthorityChecks, terminalAuthorityAttestedAtParsed: true };
    const rootAttested = instant(root.attestedAt);
    if (rootAttested === null) return deny("malformed_or_hostile_input", authorityParsed);
    const rootAttestedChecks: Checks = { ...authorityParsed, rootAttestedAtParsed: true };
    const terminalAttested = instant(terminal.attestedAt);
    if (terminalAttested === null) return deny("malformed_or_hostile_input", rootAttestedChecks);
    const attestedParsed: Checks = { ...rootAttestedChecks, terminalAttestedAtParsed: true };
    const rootFrom = instant(root.validFrom);
    if (rootFrom === null) return deny("malformed_or_hostile_input", attestedParsed);
    const rootFromChecks: Checks = { ...attestedParsed, rootValidFromParsed: true };
    const terminalFrom = instant(terminal.validFrom);
    if (terminalFrom === null) return deny("malformed_or_hostile_input", rootFromChecks);
    const startsParsed: Checks = { ...rootFromChecks, terminalValidFromParsed: true };
    const rootUntil = instant(root.validUntil);
    if (rootUntil === null) return deny("malformed_or_hostile_input", startsParsed);
    const rootUntilChecks: Checks = { ...startsParsed, rootValidUntilParsed: true };
    const terminalUntil = instant(terminal.validUntil);
    if (terminalUntil === null || rootFrom > rootUntil || terminalFrom > terminalUntil) {
      return deny("malformed_or_hostile_input", rootUntilChecks);
    }
    const allParsed: Checks = { ...rootUntilChecks, terminalValidUntilParsed: true };
    if (rootAuthority > terminalAuthority) {
      return deny("boundary_anchor_custody_attestation_chronology_mismatch", allParsed);
    }
    const authorityCompared: Checks = { ...allParsed, authorityAttestationChronologyCompared: true };
    if (rootAttested > terminalAttested) {
      return deny("boundary_anchor_custody_attestation_chronology_mismatch", authorityCompared);
    }
    const chronologyCompared: Checks = { ...authorityCompared, attestationChronologyCompared: true };
    if (rootFrom > terminalFrom) {
      return deny("boundary_anchor_custody_attestation_chronology_mismatch", chronologyCompared);
    }
    const startCompared: Checks = { ...chronologyCompared, validityStartContainmentCompared: true };
    if (terminalUntil > rootUntil) {
      return deny("boundary_anchor_custody_attestation_chronology_mismatch", startCompared);
    }
    return deny("boundary_anchor_custody_attestation_chronology_not_verified", {
      ...startCompared, validityEndContainmentCompared: true,
    });
  } catch {
    return deny("malformed_or_hostile_input");
  }
}
