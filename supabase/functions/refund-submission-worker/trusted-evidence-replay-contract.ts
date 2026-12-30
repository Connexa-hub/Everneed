// FIN-03 offline trusted authenticated-claim and durable replay contract.
//
// This module is deliberately a pure boundary contract, not a durable store
// implementation or a refund state transition. A production adapter must
// supply a genuinely durable, cross-instance atomic one-use claim store.
// Process-local/in-memory stores are explicitly non-production and rejected.
//
// Evidence issued here means only: a refund-success claim was present in the
// exact raw webhook bytes authenticated by the verifier, mapped to the same
// event identity/timestamp, fully correlated, and uniquely reserved. It does
// NOT mean the refund has been independently reconciled or confirmed.

import {
  isAuthenticatedProviderWebhookEvidence,
  type AuthenticatedProviderWebhookEvidence,
} from "./webhook-verifier.ts";
import {
  isMappedPaystackWebhookEvent,
  type PaystackWebhookEventMapping,
} from "./paystack-webhook-event-mapping.ts";

export type ExpectedRefundCorrelation = Readonly<{
  provider_id: "paystack";
  provider_reference: string;
  amount_minor: number;
  currency: string;
  currency_exponent: number;
  status: "succeeded";
}>;

export type DurableAtomicReplayClaimStore = Readonly<{
  kind: "durable_atomic_one_use";
  /**
   * Must atomically reserve this provider/event identity across all worker
   * instances and survive process restart. The operation must be a single
   * unique insert/CAS/transaction, not read-then-write. It must never mark the
   * event processed or imply refund confirmation.
   */
  claimOnce(providerId: string, eventId: string): Promise<unknown>;
}>;

export type NonProductionInMemoryReplayClaimStore = Readonly<{
  kind: "process_local_non_production";
  claimOnce(providerId: string, eventId: string): Promise<unknown>;
}>;

export type TrustedAuthenticatedRefundClaim = Readonly<{
  kind: "authenticated_provider_refund_claim";
  trust: "authenticated_raw_webhook";
  provider_id: "paystack";
  event_id: string;
  event_type: string;
  timestamp_seconds: number;
  provider_reference: string;
  amount_minor: number;
  currency: string;
  currency_exponent: number;
  provider_reported_status: "succeeded";
  replay_reservation: "durable_atomic_one_use_claimed";
  limitation: "claim_is_not_refund_confirmation_or_processing";
}>;

const issuedClaims = new WeakSet<object>();
// Closed runtime capability registry. No registration API is exported: until a
// reviewed production adapter is implemented inside this module, no caller-
// supplied object (including one tagged durable_atomic_one_use) is trusted.
const registeredDurableReplayStores = new WeakSet<object>();

export type TrustedRefundClaimIssueResult =
  | { issued: true; evidence: TrustedAuthenticatedRefundClaim }
  | {
      issued: false;
      reason:
        | "unverified_raw_webhook"
        | "unverified_or_mismatched_event_mapping"
        | "invalid_expected_correlation"
        | "authenticated_payload_correlation_mismatch"
        | "replay_claim_store_unavailable"
        | "replay_claim_store_not_durable"
        | "replay_claim_duplicate"
        | "replay_claim_store_error"
        | "replay_claim_store_ambiguous";
    };

function validExpected(value: ExpectedRefundCorrelation): boolean {
  return value !== null && typeof value === "object" &&
    value.provider_id === "paystack" &&
    typeof value.provider_reference === "string" &&
    value.provider_reference.length > 0 &&
    value.provider_reference.length <= 200 &&
    value.provider_reference.trim() === value.provider_reference &&
    Number.isSafeInteger(value.amount_minor) && value.amount_minor > 0 &&
    typeof value.currency === "string" && /^[A-Z]{3}$/.test(value.currency) &&
    Number.isSafeInteger(value.currency_exponent) &&
    value.currency_exponent >= 0 && value.currency_exponent <= 6 &&
    value.status === "succeeded";
}

function readAuthenticatedRefundTuple(
  evidence: AuthenticatedProviderWebhookEvidence,
): Record<string, unknown> | null {
  const payload = evidence.payload;
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) return null;
  const data = payload.data;
  if (data === null || typeof data !== "object" || Array.isArray(data)) return null;
  return data as Record<string, unknown>;
}

/**
 * Issue a non-confirming trusted record of an authenticated provider assertion.
 *
 * Order is intentional:
 * 1) require verifier-created runtime evidence (exact raw bytes + valid HMAC);
 * 2) require mapper-created runtime evidence and exact event ID/type/time match;
 * 3) read full refund correlation ONLY from the immutable verified payload;
 * 4) require a runtime-registered durable atomic one-use store capability;
 * 5) issue evidence only after an unambiguous "claimed" response.
 *
 * No store implementation or public registration path is included. A structural
 * tag is never a capability. Until a reviewed adapter is registered internally,
 * all caller-supplied stores fail closed; missing, duplicate, ambiguous, or
 * failing stores can never issue evidence.
 */
export async function issueTrustedAuthenticatedRefundClaim(input: {
  authenticatedEvidence: unknown;
  mappedEvent: unknown;
  expected: ExpectedRefundCorrelation;
  replayClaimStore: unknown;
}): Promise<TrustedRefundClaimIssueResult> {
  const authenticated = input?.authenticatedEvidence;
  if (!isAuthenticatedProviderWebhookEvidence(authenticated)) {
    return { issued: false, reason: "unverified_raw_webhook" };
  }

  const mapped = input.mappedEvent;
  if (!isMappedPaystackWebhookEvent(mapped) ||
      mapped.provider_id !== "paystack" ||
      mapped.expectedEvent.event_id !== authenticated.event_id ||
      mapped.expectedEvent.event_type !== authenticated.event_type ||
      mapped.timestamp_seconds !== authenticated.timestamp_seconds) {
    return { issued: false, reason: "unverified_or_mismatched_event_mapping" };
  }

  const expected = input.expected;
  if (!validExpected(expected)) {
    return { issued: false, reason: "invalid_expected_correlation" };
  }

  const tuple = readAuthenticatedRefundTuple(authenticated);
  if (!tuple ||
      tuple.provider_reference !== expected.provider_reference ||
      tuple.amount_minor !== expected.amount_minor ||
      tuple.currency !== expected.currency ||
      tuple.currency_exponent !== expected.currency_exponent ||
      tuple.status !== expected.status) {
    return { issued: false, reason: "authenticated_payload_correlation_mismatch" };
  }

  const store = input.replayClaimStore as Partial<DurableAtomicReplayClaimStore> | null;
  if (store === null || store === undefined) {
    return { issued: false, reason: "replay_claim_store_unavailable" };
  }
  if (typeof store !== "object" ||
      store.kind !== "durable_atomic_one_use" ||
      typeof store.claimOnce !== "function" ||
      !registeredDurableReplayStores.has(store as object)) {
    return { issued: false, reason: "replay_claim_store_not_durable" };
  }

  let claim: unknown;
  try {
    claim = await store.claimOnce("paystack", authenticated.event_id);
  } catch {
    return { issued: false, reason: "replay_claim_store_error" };
  }
  if (claim === "already_claimed") {
    return { issued: false, reason: "replay_claim_duplicate" };
  }
  if (claim !== "claimed") {
    return { issued: false, reason: "replay_claim_store_ambiguous" };
  }

  const evidence = Object.freeze({
    kind: "authenticated_provider_refund_claim" as const,
    trust: "authenticated_raw_webhook" as const,
    provider_id: "paystack" as const,
    event_id: authenticated.event_id,
    event_type: authenticated.event_type,
    timestamp_seconds: authenticated.timestamp_seconds,
    provider_reference: expected.provider_reference,
    amount_minor: expected.amount_minor,
    currency: expected.currency,
    currency_exponent: expected.currency_exponent,
    provider_reported_status: "succeeded" as const,
    replay_reservation: "durable_atomic_one_use_claimed" as const,
    limitation: "claim_is_not_refund_confirmation_or_processing" as const,
  });
  issuedClaims.add(evidence);
  return { issued: true, evidence };
}

/** Caller-created lookalikes cannot pass this runtime identity check. */
export function isTrustedAuthenticatedRefundClaim(
  value: unknown,
): value is TrustedAuthenticatedRefundClaim {
  return value !== null && typeof value === "object" && issuedClaims.has(value);
}

/**
 * Contract-only test helper type: process-local implementations must use
 * kind="process_local_non_production" and are never accepted by the issuer.
 * No in-memory implementation is exported or treated as a production store.
 */
export type { AuthenticatedProviderWebhookEvidence, PaystackWebhookEventMapping };
