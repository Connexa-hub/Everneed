// FIN-03 offline deny-only check that root and terminal custody attestations do not reuse a custodian identity.
// Distinct caller-supplied identifiers are not proof of identity, authority, independence, or trusted custody.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_custody_attestation_custodian_reused" |
  "boundary_anchor_custody_attestation_custodian_distinctness_not_verified";
export type BoundaryAnchorCustodyAttestationCustodianDistinctnessDecision = Readonly<{
  boundaryAnchorCustodyAttestationCustodianDistinctnessDecision: "boundary_anchor_custody_attestation_custodian_distinctness_manual_deny";
  priorCustodyAttestationChronologyDecisionChecked: boolean;
  rootAttestationShapeChecked: boolean;
  terminalAttestationShapeChecked: boolean;
  rootCustodianIdentityChecked: boolean;
  terminalCustodianIdentityChecked: boolean;
  crossAnchorCustodianDistinctnessCompared: boolean;
  custodyAttestationCustodianDistinctness: "unverified";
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
  "boundaryAnchorCustodyAttestationChronologyDecision", "priorCustodyAttestationNonreuseDecisionChecked",
  "rootAttestationShapeChecked", "terminalAttestationShapeChecked", "rootAuthorityAttestedAtParsed",
  "terminalAuthorityAttestedAtParsed", "rootAttestedAtParsed", "terminalAttestedAtParsed",
  "rootValidFromParsed", "terminalValidFromParsed", "rootValidUntilParsed", "terminalValidUntilParsed",
  "authorityAttestationChronologyCompared", "attestationChronologyCompared", "validityStartContainmentCompared",
  "validityEndContainmentCompared", "custodyAttestationChronology", "authorityVerified", "delegationVerified",
  "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted",
  "settlementAuthorized", "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed",
  "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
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
      out[key] = d.value;
    }
    structuredClone(value);
    return out;
  } catch { return null; }
}
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
export function decideBoundaryAnchorCustodyAttestationCustodianDistinctness(
  priorInput: unknown, rootInput: unknown, terminalInput: unknown,
): BoundaryAnchorCustodyAttestationCustodianDistinctnessDecision {
  type Checks = Partial<Pick<BoundaryAnchorCustodyAttestationCustodianDistinctnessDecision,
    "priorCustodyAttestationChronologyDecisionChecked" | "rootAttestationShapeChecked" |
    "terminalAttestationShapeChecked" | "rootCustodianIdentityChecked" | "terminalCustodianIdentityChecked" |
    "crossAnchorCustodianDistinctnessCompared">>;
  const deny = (reason: Reason, c: Checks = {}): BoundaryAnchorCustodyAttestationCustodianDistinctnessDecision =>
    Object.freeze({
      boundaryAnchorCustodyAttestationCustodianDistinctnessDecision:
        "boundary_anchor_custody_attestation_custodian_distinctness_manual_deny",
      priorCustodyAttestationChronologyDecisionChecked: c.priorCustodyAttestationChronologyDecisionChecked ?? false,
      rootAttestationShapeChecked: c.rootAttestationShapeChecked ?? false,
      terminalAttestationShapeChecked: c.terminalAttestationShapeChecked ?? false,
      rootCustodianIdentityChecked: c.rootCustodianIdentityChecked ?? false,
      terminalCustodianIdentityChecked: c.terminalCustodianIdentityChecked ?? false,
      crossAnchorCustodianDistinctnessCompared: c.crossAnchorCustodianDistinctnessCompared ?? false,
      custodyAttestationCustodianDistinctness: "unverified",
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
    if (!prior || prior.boundaryAnchorCustodyAttestationChronologyDecision !==
        "boundary_anchor_custody_attestation_chronology_manual_deny" ||
        prior.reason !== "boundary_anchor_custody_attestation_chronology_not_verified" ||
        prior.custodyAttestationChronology !== "unverified" || prior.execution !== "not_attempted" ||
        prior.priorCustodyAttestationNonreuseDecisionChecked !== true ||
        prior.rootAttestationShapeChecked !== true || prior.terminalAttestationShapeChecked !== true ||
        prior.rootAuthorityAttestedAtParsed !== true || prior.terminalAuthorityAttestedAtParsed !== true ||
        prior.rootAttestedAtParsed !== true || prior.terminalAttestedAtParsed !== true ||
        prior.rootValidFromParsed !== true || prior.terminalValidFromParsed !== true ||
        prior.rootValidUntilParsed !== true || prior.terminalValidUntilParsed !== true ||
        prior.authorityAttestationChronologyCompared !== true || prior.attestationChronologyCompared !== true ||
        prior.validityStartContainmentCompared !== true || prior.validityEndContainmentCompared !== true ||
        capabilities.some(k => prior[k] !== false)) return deny("malformed_or_hostile_input");
    const p: Checks = { priorCustodyAttestationChronologyDecisionChecked: true };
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
    const rootChecked: Checks = { ...both, rootCustodianIdentityChecked: true };
    const terminalChecked: Checks = { ...rootChecked, terminalCustodianIdentityChecked: true };
    if (root.custodianIdentity === terminal.custodianIdentity) {
      return deny("boundary_anchor_custody_attestation_custodian_reused", terminalChecked);
    }
    return deny("boundary_anchor_custody_attestation_custodian_distinctness_not_verified", {
      ...terminalChecked, crossAnchorCustodianDistinctnessCompared: true,
    });
  } catch { return deny("malformed_or_hostile_input"); }
}
