// FIN-03 offline deny-only continuation-7 evaluator.
// Structural predecessor validation only. No execution, authority, custody, or positive outcome is granted.
type Obj = Record<string, unknown>;
const priorKeys = [
  "boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityContinuation6Decision",
  "priorOutputEnvelopeContinuation6Checked", "priorOutputEnvelopeContinuation6Valid",
  "decisionOutputEnvelopeContinuation6Checked", "evidenceDigestFormat",
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed",
  "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed",
  "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
const capabilityKeys = priorKeys.filter((key) => key.endsWith("Allowed") || [
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
].includes(key));
const reasons = Object.freeze([
  "continuation_7_frozen_deny_only",
  "continuation_6_frozen_deny_only",
  "fin03_incomplete_unverified",
  "execution_no_go",
  "no_execution_authority",
] as const);
const denyFields = Object.freeze({
  evidenceDigestFormat: "unverified" as const,
  authorityVerified: false as const, delegationVerified: false as const,
  provenanceTrusted: false as const, custodyTrusted: false as const,
  custodyAttestationTrusted: false as const, evidenceAccepted: false as const,
  snapshotTrusted: false as const, settlementAuthorized: false as const,
  settlementAllowed: false as const, closureAllowed: false as const,
  evidenceReadAllowed: false as const, evidenceDisclosureAllowed: false as const,
  evidencePersistenceAllowed: false as const, receiptIssueAllowed: false as const,
  receiptAcceptanceAllowed: false as const, replayConsumptionAllowed: false as const,
  queueingAllowed: false as const, notificationAllowed: false as const,
  dispatchAllowed: false as const, providerCallAllowed: false as const,
  releaseAllowed: false as const, retryAllowed: false as const,
  migrationAllowed: false as const, stagingWriteAllowed: false as const,
  productionWriteAllowed: false as const, execution: "not_attempted" as const,
});
export type Fin03OutputEnvelopeContinuation7Decision = Readonly<{
  scope: "fin03_output_envelope_continuation_7";
  allowed: false;
  reasons: typeof reasons;
  denyFields: typeof denyFields;
  priorOutputEnvelopeContinuation6Checked: boolean;
  priorOutputEnvelopeContinuation6Valid: boolean;
  decisionOutputEnvelopeContinuation7Checked: true;
}>;
export const FIN03_OUTPUT_ENVELOPE_CONTINUATION_7 = Object.freeze({
  scope: "fin03_output_envelope_continuation_7" as const,
  allowed: false as const,
  reasons,
  denyFields,
});
function exactFrozenPrior(value: unknown): Obj | null {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype || !Object.isFrozen(value)) return null;
    const own = Reflect.ownKeys(value);
    if (own.length !== priorKeys.length ||
      own.some((key, index) => typeof key !== "string" || key !== priorKeys[index])) return null;
    const snapshot: Obj = Object.create(null);
    for (const key of priorKeys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable ||
        descriptor.writable || descriptor.configurable) return null;
      const item = descriptor.value;
      if (item !== null && !["string", "boolean", "number"].includes(typeof item)) return null;
      snapshot[key] = item;
    }
    return snapshot;
  } catch {
    return null;
  }
}
function isValidContinuation6(input: unknown): boolean {
  const prior = exactFrozenPrior(input);
  if (!prior ||
    prior.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityContinuation6Decision !==
      "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_output_envelope_integrity_continuation_6_manual_deny" ||
    prior.evidenceDigestFormat !== "unverified" || prior.execution !== "not_attempted" ||
    capabilityKeys.some((key) => prior[key] !== false) ||
    prior.reason !== "prior_output_envelope_continuation_5_integrity_not_verified" ||
    prior.priorOutputEnvelopeContinuation6Checked !== true ||
    prior.priorOutputEnvelopeContinuation6Valid !== true ||
    prior.decisionOutputEnvelopeContinuation6Checked !== true) return false;
  return true;
}
export function evaluateFin03OutputEnvelopeContinuation7(
  input: unknown,
): Fin03OutputEnvelopeContinuation7Decision {
  const valid = isValidContinuation6(input);
  return Object.freeze({
    ...FIN03_OUTPUT_ENVELOPE_CONTINUATION_7,
    priorOutputEnvelopeContinuation6Checked: valid,
    priorOutputEnvelopeContinuation6Valid: valid,
    decisionOutputEnvelopeContinuation7Checked: true as const,
  });
}
