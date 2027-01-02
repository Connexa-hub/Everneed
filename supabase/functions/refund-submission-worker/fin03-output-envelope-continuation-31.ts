// FIN-03 offline deny-only continuation-31 evaluator.
// Accepts only the exact frozen continuation-30 deny envelope; grants no authority or execution.
import { FIN03_OUTPUT_ENVELOPE_CONTINUATION_29 as PRIOR_FIN03_OUTPUT_ENVELOPE_CONTINUATION_29 } from "./fin03-output-envelope-continuation-30.ts";

type Obj = Record<string, unknown>;
const priorKeys = [
  "scope", "allowed", "reasons", "denyFields",
  "priorOutputEnvelopeContinuation28Checked",
  "priorOutputEnvelopeContinuation28Valid",
  "decisionOutputEnvelopeContinuation30Checked",
] as const;

const reasons = Object.freeze([
  "continuation_31_frozen_deny_only",
  "continuation_30_frozen_deny_only",
  "fin03_incomplete_unverified",
  "execution_no_go",
  "no_execution_authority",
] as const);

const denyFields = Object.freeze({
  evidenceDigestFormat: "unverified" as const,
  authorityVerified: false as const,
  delegationVerified: false as const,
  provenanceTrusted: false as const,
  custodyTrusted: false as const,
  custodyAttestationTrusted: false as const,
  evidenceAccepted: false as const,
  snapshotTrusted: false as const,
  settlementAuthorized: false as const,
  settlementAllowed: false as const,
  closureAllowed: false as const,
  evidenceReadAllowed: false as const,
  evidenceDisclosureAllowed: false as const,
  evidencePersistenceAllowed: false as const,
  receiptIssueAllowed: false as const,
  receiptAcceptanceAllowed: false as const,
  replayConsumptionAllowed: false as const,
  queueingAllowed: false as const,
  notificationAllowed: false as const,
  dispatchAllowed: false as const,
  providerCallAllowed: false as const,
  releaseAllowed: false as const,
  retryAllowed: false as const,
  migrationAllowed: false as const,
  stagingWriteAllowed: false as const,
  productionWriteAllowed: false as const,
  execution: "not_attempted" as const,
});

export type Fin03OutputEnvelopeContinuation31Decision = Readonly<{
  scope: "fin03_output_envelope_continuation_31";
  allowed: false;
  reasons: typeof reasons;
  denyFields: typeof denyFields;
  priorOutputEnvelopeContinuation30Checked: boolean;
  priorOutputEnvelopeContinuation30Valid: boolean;
  decisionOutputEnvelopeContinuation31Checked: true;
}>;

export const FIN03_OUTPUT_ENVELOPE_CONTINUATION_30_REASONS = reasons;

export const FIN03_OUTPUT_ENVELOPE_CONTINUATION_30 = Object.freeze({
  scope: "fin03_output_envelope_continuation_31" as const,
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
      if (!descriptor || !( "value" in descriptor) || !descriptor.enumerable ||
        descriptor.writable || descriptor.configurable) return null;
      snapshot[key] = descriptor.value;
    }
    return snapshot;
  } catch {
    return null;
  }
}

function isValidContinuation30(input: unknown): boolean {
  const prior = exactFrozenPrior(input);
  return !!prior && prior.scope === "fin03_output_envelope_continuation_30" &&
    prior.allowed === false &&
    prior.reasons === PRIOR_FIN03_OUTPUT_ENVELOPE_CONTINUATION_29.reasons &&
    prior.denyFields === PRIOR_FIN03_OUTPUT_ENVELOPE_CONTINUATION_29.denyFields &&
    prior.priorOutputEnvelopeContinuation28Checked === true &&
    prior.priorOutputEnvelopeContinuation28Valid === true &&
    prior.decisionOutputEnvelopeContinuation30Checked === true;
}

export function evaluateFin03OutputEnvelopeContinuation31(
  input: unknown,
): Fin03OutputEnvelopeContinuation31Decision {
  const valid = isValidContinuation30(input);
  return Object.freeze({
    ...FIN03_OUTPUT_ENVELOPE_CONTINUATION_30,
    priorOutputEnvelopeContinuation30Checked: valid,
    priorOutputEnvelopeContinuation30Valid: valid,
    decisionOutputEnvelopeContinuation31Checked: true as const,
  });
}
