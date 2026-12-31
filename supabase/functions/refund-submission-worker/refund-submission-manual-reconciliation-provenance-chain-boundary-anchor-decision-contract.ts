// FIN-03 offline deny-only provenance chain boundary and terminal-anchor decision.
// Even a bounded segment with matching outer anchors is not independently authenticated.
import { decideProvenanceChainContinuity } from "./refund-submission-manual-reconciliation-provenance-chain-continuity-decision-contract.ts";

type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "provenance_chain_boundary_incomplete" | "provenance_chain_authority_not_verified";
export type ProvenanceChainBoundaryAnchorDecision = Readonly<{
  provenanceChainBoundaryAnchorDecision: "provenance_chain_boundary_anchor_manual_deny";
  boundaryShapeChecked: false;
  rootAnchorComplete: false;
  terminalAnchorComplete: false;
  outerBoundaryLinksResolved: false;
  independentAnchorEvidenceVerified: false;
  provenanceTrusted: false;
  lifecycleTrusted: false;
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
const anchorKeys = ["anchorKind", "anchorIdentity", "provenanceIdentity", "sourceIdentity",
  "sourceDigest", "sourceVersion", "evidenceIdentity", "evidenceDigest", "observedAt"] as const;
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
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
function epoch(v: unknown): number | null {
  if (typeof v === "number") return Number.isSafeInteger(v) && v >= 0 ? v : null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)) return null;
  const n = Date.parse(v);
  return Number.isFinite(n) && new Date(n).toISOString() === (v.length === 20 ? v.replace("Z", ".000Z") : v) ? n : null;
}
function version(v: unknown): bigint[] | null {
  if (typeof v !== "string" || v.length === 0 || v.length > 260) return null;
  const raw = v.startsWith("v") ? v.slice(1) : v;
  const parts = raw.split(".");
  if (parts.length < 1 || parts.length > 4 || parts.some(p => p.length === 0 || p.length > 64)) return null;
  if (!/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){0,3}$/.test(raw)) return null;
  try { return parts.map(p => BigInt(p)); } catch { return null; }
}
function compare(a: bigint[], b: bigint[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0n, y = b[i] ?? 0n;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}
export function decideProvenanceChainBoundaryAnchors(
  priorTemporalDecision: unknown,
  chain: unknown,
  rootAnchorInput: unknown,
  terminalAnchorInput: unknown,
): ProvenanceChainBoundaryAnchorDecision {
  const deny = (reason: Reason): ProvenanceChainBoundaryAnchorDecision => Object.freeze({
    provenanceChainBoundaryAnchorDecision: "provenance_chain_boundary_anchor_manual_deny",
    boundaryShapeChecked: false, rootAnchorComplete: false, terminalAnchorComplete: false,
    outerBoundaryLinksResolved: false, independentAnchorEvidenceVerified: false,
    provenanceTrusted: false, lifecycleTrusted: false, evidenceAccepted: false, snapshotTrusted: false,
    settlementAuthorized: false, settlementAllowed: false, reconciliationClosureAllowed: false,
    closureAllowed: false, evidenceReadAllowed: false, evidenceDisclosureAllowed: false,
    evidencePersistenceAllowed: false, receiptIssueAllowed: false, receiptAcceptanceAllowed: false,
    replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false,
    dispatchAllowed: false, providerCallAllowed: false, settlementSubmissionAllowed: false,
    settlementReleaseAllowed: false, journalWriteAllowed: false, releaseAllowed: false,
    retryAllowed: false, automaticReconciliationAllowed: false, migrationAllowed: false,
    stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted", reason,
  });
  const continuity = decideProvenanceChainContinuity(priorTemporalDecision, chain);
  if (continuity.reason === "malformed_or_hostile_input") return deny("malformed_or_hostile_input");
  if (continuity.reason !== "provenance_chain_authority_not_verified") {
    return deny("provenance_chain_boundary_incomplete");
  }
  let first: Obj | null = null, last: Obj | null = null;
  try {
    if (!Array.isArray(chain) || chain.length < 2 || chain.length > 32) return deny("malformed_or_hostile_input");
    const firstEntry = exact(chain[0], ["provenance", "lifecycle"]);
    const lastEntry = exact(chain[chain.length - 1], ["provenance", "lifecycle"]);
    if (!firstEntry || !lastEntry) return deny("malformed_or_hostile_input");
    first = exact(firstEntry.provenance, ["provenanceIdentity", "sourceIdentity", "sourceDigest", "sourceVersion",
      "predecessorIdentity", "successorIdentity", "provenanceState", "recordedAt", "transitionAt"]);
    last = exact(lastEntry.provenance, ["provenanceIdentity", "sourceIdentity", "sourceDigest", "sourceVersion",
      "predecessorIdentity", "successorIdentity", "provenanceState", "recordedAt", "transitionAt"]);
  } catch { return deny("malformed_or_hostile_input"); }
  if (!first || !last) return deny("malformed_or_hostile_input");
  const root = exact(rootAnchorInput, anchorKeys);
  const terminal = exact(terminalAnchorInput, anchorKeys);
  if (!root || !terminal) return deny("malformed_or_hostile_input");
  const anchors = [root, terminal];
  for (const a of anchors) {
    if (!["root", "terminal"].includes(a.anchorKind as string) ||
        ![a.anchorIdentity, a.provenanceIdentity, a.sourceIdentity, a.sourceDigest,
          a.sourceVersion, a.evidenceIdentity, a.evidenceDigest].every(nonempty) ||
        epoch(a.observedAt) === null || version(a.sourceVersion) === null) {
      return deny("malformed_or_hostile_input");
    }
  }
  const rootVersion = version(root.sourceVersion), firstVersion = version(first.sourceVersion);
  const lastVersion = version(last.sourceVersion), terminalVersion = version(terminal.sourceVersion);
  const rootObserved = epoch(root.observedAt), terminalObserved = epoch(terminal.observedAt);
  const firstRecorded = epoch(first.recordedAt), lastTransition = epoch(last.transitionAt);
  if (!rootVersion || !firstVersion || !lastVersion || !terminalVersion ||
      root.anchorKind !== "root" || terminal.anchorKind !== "terminal" ||
      root.provenanceIdentity !== first.predecessorIdentity ||
      terminal.provenanceIdentity !== last.successorIdentity ||
      root.sourceIdentity !== first.sourceIdentity || terminal.sourceIdentity !== last.sourceIdentity ||
      root.sourceDigest === first.sourceDigest || terminal.sourceDigest === last.sourceDigest ||
      compare(rootVersion, firstVersion) >= 0 || compare(lastVersion, terminalVersion) >= 0 ||
      root.anchorIdentity === terminal.anchorIdentity ||
      root.evidenceIdentity === terminal.evidenceIdentity || root.evidenceDigest === terminal.evidenceDigest ||
      rootObserved === null || terminalObserved === null || firstRecorded === null || lastTransition === null ||
      rootObserved > firstRecorded || terminalObserved < lastTransition) {
    return deny("provenance_chain_boundary_incomplete");
  }
  // Structural linkage is only a completeness signal. Anchor evidence authenticity,
  // custody, and source authority remain unverified, so the result stays deny-only.
  return deny("provenance_chain_authority_not_verified");
}
