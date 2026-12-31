// FIN-03 offline deny-only boundary-anchor evidence provenance and custody-attestation consistency.
// Structural consistency is not proof of custody, signer authority, or replay-ledger completeness.
import { decideCustodyAttestationReplayLedgerTemporalConsistency } from "./refund-submission-manual-reconciliation-custody-attestation-replay-ledger-temporal-consistency-decision-contract.ts";

type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_evidence_provenance_inconsistent" |
  "root_anchor_custody_lifecycle_inconsistent" | "terminal_anchor_custody_lifecycle_inconsistent" |
  "boundary_anchor_custody_authority_not_verified";
export type BoundaryAnchorCustodyProvenanceDecision = Readonly<{
  boundaryAnchorCustodyProvenanceDecision: "boundary_anchor_custody_provenance_manual_deny";
  boundaryDecisionShapeChecked: false;
  rootAnchorEvidenceBindingCompared: false;
  terminalAnchorEvidenceBindingCompared: false;
  rootCustodyLifecycleConsistent: false;
  terminalCustodyLifecycleConsistent: false;
  crossAnchorCustodyDistinctnessCompared: false;
  independentCustodyAuthorityVerified: false;
  provenanceTrusted: false;
  custodyTrusted: false;
  replayLedgerTrusted: false;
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
const boundaryKeys = [
  "provenanceChainBoundaryAnchorDecision", "boundaryShapeChecked", "rootAnchorComplete",
  "terminalAnchorComplete", "outerBoundaryLinksResolved", "independentAnchorEvidenceVerified",
  "provenanceTrusted", "lifecycleTrusted", "evidenceAccepted", "snapshotTrusted",
  "settlementAuthorized", "settlementAllowed", "reconciliationClosureAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
  "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
  "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "settlementSubmissionAllowed",
  "settlementReleaseAllowed", "journalWriteAllowed", "releaseAllowed", "retryAllowed",
  "automaticReconciliationAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed",
  "execution", "reason",
] as const;
const anchorKeys = ["anchorKind", "anchorIdentity", "provenanceIdentity", "sourceIdentity",
  "sourceDigest", "sourceVersion", "evidenceIdentity", "evidenceDigest", "observedAt"] as const;
const attestationKeys = ["attestationIdentity", "snapshotIdentity", "evidenceIdentity", "evidenceDigest",
  "custodyEventIdentity", "custodianIdentity", "authorityReference", "replayKey", "attestedAt",
  "validFrom", "validUntil", "revokedAt", "attestationState"] as const;
const ledgerKeys = ["ledgerIdentity", "snapshotIdentity", "evidenceIdentity", "evidenceDigest",
  "custodyEventIdentity", "replayKey", "replayClaimIdentity", "ledgerEntryIdentity", "ledgerSequence",
  "claimState", "observedAt", "consumedAt", "expiresAt", "ledgerBindingState"] as const;
const capabilities = ["evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "reconciliationClosureAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed",
  "settlementSubmissionAllowed", "settlementReleaseAllowed", "journalWriteAllowed", "releaseAllowed",
  "retryAllowed", "automaticReconciliationAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed"] as const;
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
    return out;
  } catch { return null; }
}
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
function epoch(v: unknown): number | null {
  if (typeof v === "number") return Number.isSafeInteger(v) && v >= 0 ? v : null;
  if (typeof v !== "string" || !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{3})?Z$/.test(v)) return null;
  const n = Date.parse(v);
  return Number.isFinite(n) && new Date(n).toISOString() === (v.length === 20 ? v.replace("Z", ".000Z") : v) ? n : null;
}
export function decideBoundaryAnchorCustodyProvenance(
  priorBoundaryDecision: unknown,
  rootAnchorInput: unknown,
  rootPriorCustodyDecision: unknown,
  rootAttestationInput: unknown,
  rootLedgerInput: unknown,
  terminalAnchorInput: unknown,
  terminalPriorCustodyDecision: unknown,
  terminalAttestationInput: unknown,
  terminalLedgerInput: unknown,
  boundaryEvidenceBindingInput: unknown,
): BoundaryAnchorCustodyProvenanceDecision {
  const deny = (reason: Reason): BoundaryAnchorCustodyProvenanceDecision => Object.freeze({
    boundaryAnchorCustodyProvenanceDecision: "boundary_anchor_custody_provenance_manual_deny",
    boundaryDecisionShapeChecked: false, rootAnchorEvidenceBindingCompared: false,
    terminalAnchorEvidenceBindingCompared: false, rootCustodyLifecycleConsistent: false,
    terminalCustodyLifecycleConsistent: false, crossAnchorCustodyDistinctnessCompared: false,
    independentCustodyAuthorityVerified: false, provenanceTrusted: false, custodyTrusted: false,
    replayLedgerTrusted: false, evidenceAccepted: false, snapshotTrusted: false,
    settlementAuthorized: false, settlementAllowed: false, reconciliationClosureAllowed: false,
    closureAllowed: false, evidenceReadAllowed: false, evidenceDisclosureAllowed: false,
    evidencePersistenceAllowed: false, receiptIssueAllowed: false, receiptAcceptanceAllowed: false,
    replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false,
    dispatchAllowed: false, providerCallAllowed: false, settlementSubmissionAllowed: false,
    settlementReleaseAllowed: false, journalWriteAllowed: false, releaseAllowed: false,
    retryAllowed: false, automaticReconciliationAllowed: false, migrationAllowed: false,
    stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted", reason,
  });
  const boundary = exact(priorBoundaryDecision, boundaryKeys);
  const root = exact(rootAnchorInput, anchorKeys);
  const terminal = exact(terminalAnchorInput, anchorKeys);
  const rootAttestation = exact(rootAttestationInput, attestationKeys);
  const terminalAttestation = exact(terminalAttestationInput, attestationKeys);
  const rootLedger = exact(rootLedgerInput, ledgerKeys);
  const terminalLedger = exact(terminalLedgerInput, ledgerKeys);
  const binding = exact(boundaryEvidenceBindingInput, ["boundaryDecision", "rootAnchor", "terminalAnchor"]);
  const boundRoot = binding ? exact(binding.rootAnchor, anchorKeys) : null;
  const boundTerminal = binding ? exact(binding.terminalAnchor, anchorKeys) : null;
  if (!boundary || !root || !terminal || !rootAttestation || !terminalAttestation || !rootLedger || !terminalLedger ||
      !binding || binding.boundaryDecision !== priorBoundaryDecision || !boundRoot || !boundTerminal || !Object.isFrozen(boundaryEvidenceBindingInput) ||
      !Object.isFrozen(binding.rootAnchor) || !Object.isFrozen(binding.terminalAnchor)) {
    return deny("malformed_or_hostile_input");
  }
  if (boundary.provenanceChainBoundaryAnchorDecision !== "provenance_chain_boundary_anchor_manual_deny" ||
      boundary.reason !== "provenance_chain_authority_not_verified" || boundary.execution !== "not_attempted" ||
      boundaryKeys.filter(k => !["provenanceChainBoundaryAnchorDecision", "execution", "reason"].includes(k)).some(k => boundary[k] !== false)) {
    return deny("malformed_or_hostile_input");
  }
  if (root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
      ![root.anchorIdentity, root.provenanceIdentity, root.sourceIdentity, root.sourceDigest,
        root.sourceVersion, root.evidenceIdentity, root.evidenceDigest,
        terminal.anchorIdentity, terminal.provenanceIdentity, terminal.sourceIdentity, terminal.sourceDigest,
        terminal.sourceVersion, terminal.evidenceIdentity, terminal.evidenceDigest].every(nonempty) ||
      epoch(root.observedAt) === null || epoch(terminal.observedAt) === null) {
    return deny("malformed_or_hostile_input");
  }
  const bindingFields = ["anchorKind", "anchorIdentity", "provenanceIdentity", "sourceIdentity",
    "sourceDigest", "sourceVersion", "observedAt", "evidenceIdentity", "evidenceDigest"] as const;
  for (const [anchor, bound] of [[root, boundRoot], [terminal, boundTerminal]] as const) {
    if (bindingFields.some(key => anchor[key] !== bound[key])) {
      return deny("boundary_anchor_evidence_provenance_inconsistent");
    }
  }
  const anchorPairs = [[root, rootAttestation, rootLedger], [terminal, terminalAttestation, terminalLedger]] as const;
  for (const [anchor, att, ledger] of anchorPairs) {
    if (![att.attestationIdentity, att.snapshotIdentity, att.evidenceIdentity, att.evidenceDigest,
      att.custodyEventIdentity, att.custodianIdentity, att.authorityReference, att.replayKey,
      ledger.ledgerIdentity, ledger.snapshotIdentity, ledger.evidenceIdentity, ledger.evidenceDigest,
      ledger.custodyEventIdentity, ledger.replayKey, ledger.replayClaimIdentity, ledger.ledgerEntryIdentity].every(nonempty)) {
      return deny("malformed_or_hostile_input");
    }
    if (anchor.evidenceIdentity !== att.evidenceIdentity || anchor.evidenceDigest !== att.evidenceDigest ||
        anchor.evidenceIdentity !== ledger.evidenceIdentity || anchor.evidenceDigest !== ledger.evidenceDigest ||
        att.snapshotIdentity !== ledger.snapshotIdentity || att.custodyEventIdentity !== ledger.custodyEventIdentity ||
        att.replayKey !== ledger.replayKey) {
      return deny("boundary_anchor_evidence_provenance_inconsistent");
    }
  }
  const rootTemporal = decideCustodyAttestationReplayLedgerTemporalConsistency(
    rootPriorCustodyDecision, rootAttestationInput, rootLedgerInput);
  const terminalTemporal = decideCustodyAttestationReplayLedgerTemporalConsistency(
    terminalPriorCustodyDecision, terminalAttestationInput, terminalLedgerInput);
  for (const temporal of [rootTemporal, terminalTemporal]) {
    if (temporal.reason === "malformed_or_hostile_input") return deny("malformed_or_hostile_input");
  }
  if (rootTemporal.reason === "attestation_lifecycle_inconsistent") {
    return deny("root_anchor_custody_lifecycle_inconsistent");
  }
  if (rootTemporal.reason === "replay_claim_lifecycle_inconsistent") {
    return deny("root_anchor_custody_lifecycle_inconsistent");
  }
  if (terminalTemporal.reason === "attestation_lifecycle_inconsistent" ||
      terminalTemporal.reason === "replay_claim_lifecycle_inconsistent") {
    return deny("terminal_anchor_custody_lifecycle_inconsistent");
  }
  if (rootTemporal.reason !== "custody_attestation_or_replay_ledger_authority_not_verified" ||
      terminalTemporal.reason !== "custody_attestation_or_replay_ledger_authority_not_verified") {
    return deny("malformed_or_hostile_input");
  }
  const unique = [
    root.anchorIdentity, terminal.anchorIdentity, root.evidenceIdentity, terminal.evidenceIdentity,
    root.evidenceDigest, terminal.evidenceDigest, rootAttestation.attestationIdentity,
    terminalAttestation.attestationIdentity, rootAttestation.custodyEventIdentity,
    terminalAttestation.custodyEventIdentity, rootAttestation.replayKey, terminalAttestation.replayKey,
    rootLedger.ledgerIdentity, terminalLedger.ledgerIdentity, rootLedger.replayClaimIdentity,
    terminalLedger.replayClaimIdentity, rootLedger.ledgerEntryIdentity, terminalLedger.ledgerEntryIdentity,
  ];
  if (new Set(unique).size !== unique.length ||
      rootAttestation.snapshotIdentity !== terminalAttestation.snapshotIdentity ||
      rootLedger.snapshotIdentity !== terminalLedger.snapshotIdentity) {
    return deny("boundary_anchor_evidence_provenance_inconsistent");
  }
  // Both anchors are structurally bound, but this contract cannot establish
  // independent signer/custodian authority or complete, non-replayed custody.
  return deny("boundary_anchor_custody_authority_not_verified");
}
