// FIN-03 offline deny-only provenance chain-continuity decision.
// A contiguous segment is never proof of provenance authenticity or authority.
import { decideProvenanceLifecycleConsistency } from "./refund-submission-manual-reconciliation-provenance-lifecycle-consistency-decision-contract.ts";

type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "provenance_chain_discontinuous" | "provenance_chain_authority_not_verified";
export type ProvenanceChainContinuityDecision = Readonly<{
  provenanceChainContinuityDecision: "provenance_chain_continuity_manual_deny";
  chainShapeChecked: false;
  chainContinuous: false;
  predecessorSuccessorLinksVerified: false;
  sourceIdentityContinuityVerified: false;
  sourceVersionProgressionVerified: false;
  transitionChronologyVerified: false;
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
const entryKeys = ["provenance", "lifecycle"] as const;
const provenanceKeys = [
  "provenanceIdentity", "sourceIdentity", "sourceDigest", "sourceVersion", "predecessorIdentity",
  "successorIdentity", "provenanceState", "recordedAt", "transitionAt",
] as const;
const lifecycleKeys = [
  "lifecycleIdentity", "sourceIdentity", "sourceDigest", "sourceVersion", "lifecycleState",
  "effectiveAt", "expiresAt", "revokedAt",
] as const;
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
    return out;
  } catch { return null; }
}
function denseArray(value: unknown): unknown[] | null {
  try {
    if (!Array.isArray(value) || value.length < 2 || value.length > 32) return null;
    const keys = Reflect.ownKeys(value);
    if (keys.length !== value.length + 1 || keys.some(k => typeof k !== "string" ||
        (k !== "length" && !/^(0|[1-9]\d*)$/.test(k)) ||
        (k !== "length" && Number(k) >= value.length))) return null;
    const items: unknown[] = [];
    for (let i = 0; i < value.length; i++) {
      const d = Object.getOwnPropertyDescriptor(value, String(i));
      if (!d || !("value" in d) || !d.enumerable) return null;
      items.push(d.value);
    }
    return items;
  } catch { return null; }
}
const nonempty = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
// Each decimal component is capped before regex scanning, splitting, BigInt
// conversion, or successor comparison. Four components × 64 digits plus
// separators and an optional prefix gives a strict 260-character maximum.
const MAX_VERSION_COMPONENT_DIGITS = 64;
const MAX_VERSION_LENGTH = 260;
const version = (v: unknown): bigint[] | null => {
  if (typeof v !== "string" || v.length === 0 || v.length > MAX_VERSION_LENGTH) return null;
  const raw = v.startsWith("v") ? v.slice(1) : v;
  const parts = raw.split(".");
  if (parts.length < 1 || parts.length > 4 ||
      parts.some(part => part.length === 0 || part.length > MAX_VERSION_COMPONENT_DIGITS)) return null;
  if (!/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){0,3}$/.test(raw)) return null;
  try { return parts.map(part => BigInt(part)); }
  catch { return null; }
};
const advances = (before: unknown, after: unknown): boolean => {
  const a = version(before), b = version(after);
  if (!a || !b) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    if (y > x) return true;
    if (y < x) return false;
  }
  return false;
};
const time = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isSafeInteger(v) && v >= 0 ? v : null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)) return null;
  const n = Date.parse(v);
  return Number.isFinite(n) && new Date(n).toISOString() === (v.length === 20 ? v.replace("Z", ".000Z") : v) ? n : null;
};
const capabilities = [
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed",
  "reconciliationClosureAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed",
  "settlementSubmissionAllowed", "settlementReleaseAllowed", "journalWriteAllowed", "releaseAllowed",
  "retryAllowed", "automaticReconciliationAllowed", "migrationAllowed", "stagingWriteAllowed",
  "productionWriteAllowed",
] as const;
export function decideProvenanceChainContinuity(
  priorTemporalDecision: unknown, chain: unknown,
): ProvenanceChainContinuityDecision {
  const deny = (reason: Reason): ProvenanceChainContinuityDecision => Object.freeze({
    provenanceChainContinuityDecision: "provenance_chain_continuity_manual_deny",
    chainShapeChecked: false, chainContinuous: false, predecessorSuccessorLinksVerified: false,
    sourceIdentityContinuityVerified: false, sourceVersionProgressionVerified: false,
    transitionChronologyVerified: false, provenanceTrusted: false, lifecycleTrusted: false,
    evidenceAccepted: false, snapshotTrusted: false, settlementAuthorized: false, settlementAllowed: false,
    reconciliationClosureAllowed: false, closureAllowed: false, evidenceReadAllowed: false,
    evidenceDisclosureAllowed: false, evidencePersistenceAllowed: false, receiptIssueAllowed: false,
    receiptAcceptanceAllowed: false, replayConsumptionAllowed: false, queueingAllowed: false,
    notificationAllowed: false, dispatchAllowed: false, providerCallAllowed: false,
    settlementSubmissionAllowed: false, settlementReleaseAllowed: false, journalWriteAllowed: false,
    releaseAllowed: false, retryAllowed: false, automaticReconciliationAllowed: false,
    migrationAllowed: false, stagingWriteAllowed: false, productionWriteAllowed: false,
    execution: "not_attempted", reason,
  });
  const items = denseArray(chain);
  if (!items) return deny("malformed_or_hostile_input");
  const parsed: Array<{ p: Obj; l: Obj; recorded: number; transition: number; effective: number }> = [];
  for (const item of items) {
    const entry = exact(item, entryKeys);
    if (!entry) return deny("malformed_or_hostile_input");
    const p = exact(entry.provenance, provenanceKeys);
    const l = exact(entry.lifecycle, lifecycleKeys);
    if (!p || !l) return deny("malformed_or_hostile_input");
    const decision = decideProvenanceLifecycleConsistency(priorTemporalDecision, p, l);
    if (decision.reason === "malformed_or_hostile_input") return deny("malformed_or_hostile_input");
    if (decision.reason !== "provenance_or_lifecycle_authority_not_verified") {
      return deny("provenance_chain_discontinuous");
    }
    const recorded = time(p.recordedAt);
    const transition = time(p.transitionAt);
    const effective = time(l.effectiveAt);
    if (![p.provenanceIdentity, p.sourceIdentity, p.sourceDigest, p.sourceVersion,
      p.predecessorIdentity, p.successorIdentity, l.lifecycleIdentity].every(nonempty) ||
      recorded === null || transition === null || effective === null ||
      version(p.sourceVersion) === null ||
      p.provenanceState !== "superseded" || l.lifecycleState !== "superseded") {
      return deny("malformed_or_hostile_input");
    }
    parsed.push({ p, l, recorded, transition, effective });
  }
  const provenanceIds = new Set<string>();
  const lifecycleIds = new Set<string>();
  for (let i = 0; i < parsed.length; i++) {
    const current = parsed[i];
    const p = current.p;
    if (provenanceIds.has(p.provenanceIdentity as string) ||
        lifecycleIds.has(current.l.lifecycleIdentity as string)) {
      return deny("provenance_chain_discontinuous");
    }
    provenanceIds.add(p.provenanceIdentity as string);
    lifecycleIds.add(current.l.lifecycleIdentity as string);
    if (p.sourceIdentity !== current.l.sourceIdentity ||
        p.sourceDigest !== current.l.sourceDigest || p.sourceVersion !== current.l.sourceVersion) {
      return deny("provenance_chain_discontinuous");
    }
    if (i > 0) {
      const previous = parsed[i - 1];
      if (previous.p.successorIdentity !== p.provenanceIdentity ||
          p.predecessorIdentity !== previous.p.provenanceIdentity ||
          previous.p.sourceIdentity !== p.sourceIdentity ||
          !advances(previous.p.sourceVersion, p.sourceVersion) || previous.p.sourceDigest === p.sourceDigest ||
          previous.transition !== current.effective || current.recorded <= previous.recorded ||
          current.effective < previous.recorded) {
        return deny("provenance_chain_discontinuous");
      }
    }
  }
  // A segment's outer links are deliberately not resolved here. A valid-looking
  // segment still lacks independent authority and complete-chain evidence.
  return deny("provenance_chain_authority_not_verified");
}
