// FIN-03 offline allocation-eligibility decision contract.
//
// This module is pure policy evaluation. It consumes only the runtime-authenticated
// claim emitted by #213 plus an explicit replay-claim outcome. It does not perform
// allocation, confirm/mark a refund processed, persist state, or call external systems.
import {
  isTrustedAuthenticatedRefundClaim,
  type ExpectedRefundCorrelation,
  type TrustedAuthenticatedRefundClaim,
} from "./trusted-evidence-replay-contract.ts";

export type ExpectedRefundAllocation = ExpectedRefundCorrelation & Readonly<{
  event_id: string;
  event_type: string;
}>;

export type AllocationCorrelationResult =
  | { matched: true }
  | {
      matched: false;
      reason:
        | "invalid_expected_correlation"
        | "invalid_candidate"
        | "provider_mismatch"
        | "provider_reference_mismatch"
        | "amount_minor_mismatch"
        | "currency_mismatch"
        | "currency_exponent_mismatch"
        | "status_not_succeeded";
    };

function validExpected(value: ExpectedRefundAllocation): boolean {
  return value !== null && typeof value === "object" &&
    value.provider_id === "paystack" &&
    typeof value.event_id === "string" && value.event_id.length > 0 && value.event_id.length <= 200 &&
    value.event_id.trim() === value.event_id &&
    typeof value.event_type === "string" && value.event_type.length > 0 && value.event_type.length <= 100 &&
    value.event_type.trim() === value.event_type &&
    typeof value.provider_reference === "string" &&
    value.provider_reference.length > 0 && value.provider_reference.length <= 200 &&
    value.provider_reference.trim() === value.provider_reference &&
    Number.isSafeInteger(value.amount_minor) && value.amount_minor > 0 &&
    typeof value.currency === "string" && /^[A-Z]{3}$/.test(value.currency) &&
    Number.isSafeInteger(value.currency_exponent) &&
    value.currency_exponent >= 0 && value.currency_exponent <= 6 &&
    value.status === "succeeded";
}

/** Pure exact-tuple comparison; this alone is NOT an authorization decision. */
export function compareRefundAllocationCorrelation(
  expected: ExpectedRefundAllocation,
  candidate: unknown,
): AllocationCorrelationResult {
  try {
    if (!validExpected(expected)) return { matched: false, reason: "invalid_expected_correlation" };
    if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) {
      return { matched: false, reason: "invalid_candidate" };
    }
    const value = candidate as Record<string, unknown>;
    if (value.provider_id !== expected.provider_id) return { matched: false, reason: "provider_mismatch" };
    if (value.event_id !== expected.event_id || value.event_type !== expected.event_type) {
      return { matched: false, reason: "provider_reference_mismatch" };
    }
    if (value.provider_reference !== expected.provider_reference) return { matched: false, reason: "provider_reference_mismatch" };
    if (value.amount_minor !== expected.amount_minor || !Number.isSafeInteger(value.amount_minor)) {
      return { matched: false, reason: "amount_minor_mismatch" };
    }
    if (value.currency !== expected.currency) return { matched: false, reason: "currency_mismatch" };
    if (value.currency_exponent !== expected.currency_exponent) {
      return { matched: false, reason: "currency_exponent_mismatch" };
    }
    if (value.provider_reported_status !== "succeeded") return { matched: false, reason: "status_not_succeeded" };
    return { matched: true };
  } catch {
    return { matched: false, reason: "invalid_candidate" };
  }
}

export type RefundAllocationDecision =
  | {
      eligible: true;
      limitation: "eligibility_only_not_allocation_or_confirmation";
      correlation: Readonly<{
        provider_id: "paystack";
        event_id: string;
        event_type: string;
        provider_reference: string;
        amount_minor: number;
        currency: string;
        currency_exponent: number;
      }>;
    }
  | {
      eligible: false;
      reason:
        | "invalid_input"
        | "replay_claim_missing"
        | "replay_claim_duplicate"
        | "replay_claim_ambiguous"
        | "replay_claim_not_granted"
        | "untrusted_or_missing_evidence"
        | "invalid_expected_correlation"
        | "invalid_candidate"
        | "provider_mismatch"
        | "provider_reference_mismatch"
        | "amount_minor_mismatch"
        | "currency_mismatch"
        | "currency_exponent_mismatch"
        | "status_not_succeeded";
    };

// Positive decisions are runtime capabilities, not caller-forgeable structural data.
const trustedRefundAllocationDecisions = new WeakSet<object>();

export function isTrustedRefundAllocationDecision(
  value: unknown,
): value is Extract<RefundAllocationDecision, { eligible: true }> {
  return value !== null && typeof value === "object" &&
    trustedRefundAllocationDecisions.has(value as object);
}

type RefundAllocationEligibilityInput = {
  trustedEvidence: unknown;
  expected: ExpectedRefundAllocation;
  replayClaimOutcome: unknown;
};

/**
 * Decide eligibility only. A successful result means the #213 runtime-issued
 * claim carries a granted one-use replay reservation and exactly matches the
 * expected minor-unit refund tuple. It is not refund confirmation or processing.
 */
export function decideRefundAllocationEligibility(
  input: RefundAllocationEligibilityInput | null | undefined | unknown,
): RefundAllocationDecision {
  try {
    if (input === null || typeof input !== "object" || Array.isArray(input)) {
      return { eligible: false, reason: "invalid_input" };
    }
    const decisionInput = input as RefundAllocationEligibilityInput;
    const replayClaimOutcome = decisionInput.replayClaimOutcome;
    if (replayClaimOutcome === undefined || replayClaimOutcome === null) {
      return { eligible: false, reason: "replay_claim_missing" };
    }
    if (replayClaimOutcome === "already_claimed" || replayClaimOutcome === "duplicate") {
      return { eligible: false, reason: "replay_claim_duplicate" };
    }
    if (replayClaimOutcome !== "claimed") {
      return { eligible: false, reason: "replay_claim_ambiguous" };
    }
    const trustedEvidence = decisionInput.trustedEvidence;
    if (!isTrustedAuthenticatedRefundClaim(trustedEvidence)) {
      return { eligible: false, reason: "untrusted_or_missing_evidence" };
    }
    const evidence = trustedEvidence as TrustedAuthenticatedRefundClaim;
    if (evidence.replay_reservation !== "durable_atomic_one_use_claimed") {
      return { eligible: false, reason: "replay_claim_not_granted" };
    }
    const correlation = compareRefundAllocationCorrelation(decisionInput.expected, evidence);
    if (!correlation.matched) {
      return { eligible: false, reason: correlation.reason };
    }
    const decision = Object.freeze({
      eligible: true as const,
      limitation: "eligibility_only_not_allocation_or_confirmation" as const,
      correlation: Object.freeze({
        provider_id: evidence.provider_id,
        event_id: evidence.event_id,
        event_type: evidence.event_type,
        provider_reference: evidence.provider_reference,
        amount_minor: evidence.amount_minor,
        currency: evidence.currency,
        currency_exponent: evidence.currency_exponent,
      }),
    });
    trustedRefundAllocationDecisions.add(decision);
    return decision;
  } catch {
    // Hostile getters, revoked proxies and proxy traps are malformed input.
    return { eligible: false, reason: "invalid_input" };
  }
}
