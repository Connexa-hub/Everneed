// Offline replay/idempotency decision contract for #208 authenticated events.
// This module consumes injected one-use claims only; it never persists state,
// dispatches work, marks an event processed, or confirms a refund.
import {
  isAuthenticatedProviderWebhookEvidence,
  type AuthenticatedProviderWebhookEvidence,
  type ExpectedProviderWebhookEvent,
} from "./webhook-verifier.ts";

export type ReplayGuardDecision =
  | { decision: "accept"; event_id: string }
  | { decision: "duplicate"; reason: "event_id_already_claimed" }
  | {
      decision: "stale_or_invalid";
      reason:
        | "unverified_evidence"
        | "invalid_expected_event"
        | "event_id_mismatch"
        | "event_type_mismatch"
        | "invalid_timestamp"
        | "expired_event"
        | "future_event"
        | "invalid_clock_or_window"
        | "invalid_claim_operation"
        | "claim_operation_failed"
        | "invalid_claim_result";
    };

export type ClaimProviderWebhookEventId = (
  eventId: string,
) => Promise<unknown>;

export type ReplayGuardInput = {
  evidence: unknown;
  expectedEvent: ExpectedProviderWebhookEvent;
  /**
   * Atomic one-use reservation contract. It must resolve to "claimed" only
   * when this invocation has exclusively reserved eventId, or
   * "already_claimed" when another invocation has reserved it. The operation
   * must be atomic at its backing boundary; a read-then-write implementation
   * is not sufficient. This injected contract does not mark processing done.
   */
  claimEventId: ClaimProviderWebhookEventId;
  nowMs: number;
  maxAgeMs: number;
};

/**
 * Accept only genuine #208 evidence after the injected atomic one-use claim
 * succeeds. A successful claim is reservation/eligibility only: it does not
 * mark an event processed, perform work, or imply provider refund confirmation.
 */
export async function decideAuthenticatedWebhookReplay(
  input: ReplayGuardInput,
): Promise<ReplayGuardDecision> {
  const { evidence, expectedEvent, claimEventId, nowMs, maxAgeMs } = input;

  // WeakSet identity from #208 is mandatory; structural lookalikes are rejected.
  if (!isAuthenticatedProviderWebhookEvidence(evidence)) {
    return { decision: "stale_or_invalid", reason: "unverified_evidence" };
  }
  if (typeof expectedEvent?.event_id !== "string" || expectedEvent.event_id.length === 0 ||
      typeof expectedEvent?.event_type !== "string" || expectedEvent.event_type.length === 0) {
    return { decision: "stale_or_invalid", reason: "invalid_expected_event" };
  }
  if (evidence.event_id !== expectedEvent.event_id) {
    return { decision: "stale_or_invalid", reason: "event_id_mismatch" };
  }
  if (evidence.event_type !== expectedEvent.event_type) {
    return { decision: "stale_or_invalid", reason: "event_type_mismatch" };
  }
  if (!Number.isSafeInteger(evidence.timestamp_seconds) || evidence.timestamp_seconds < 0) {
    return { decision: "stale_or_invalid", reason: "invalid_timestamp" };
  }
  if (!Number.isSafeInteger(nowMs) || !Number.isSafeInteger(maxAgeMs) || maxAgeMs <= 0) {
    return { decision: "stale_or_invalid", reason: "invalid_clock_or_window" };
  }
  if (typeof claimEventId !== "function") {
    return { decision: "stale_or_invalid", reason: "invalid_claim_operation" };
  }

  const eventTimeMs = evidence.timestamp_seconds * 1000;
  if (!Number.isSafeInteger(eventTimeMs)) {
    return { decision: "stale_or_invalid", reason: "invalid_timestamp" };
  }
  const ageMs = nowMs - eventTimeMs;
  if (ageMs < 0) {
    return { decision: "stale_or_invalid", reason: "future_event" };
  }
  if (ageMs > maxAgeMs) {
    return { decision: "stale_or_invalid", reason: "expired_event" };
  }

  // The claim operation, not a stale snapshot read, arbitrates concurrent and
  // repeated deliveries. Any failure or unrecognized result fails closed.
  let claimResult: unknown;
  try {
    claimResult = await claimEventId(evidence.event_id);
  } catch {
    return { decision: "stale_or_invalid", reason: "claim_operation_failed" };
  }
  if (claimResult === "already_claimed") {
    return { decision: "duplicate", reason: "event_id_already_claimed" };
  }
  if (claimResult !== "claimed") {
    return { decision: "stale_or_invalid", reason: "invalid_claim_result" };
  }

  return { decision: "accept", event_id: evidence.event_id };
}

// Keep the evidence type visible to callers without introducing a second
// structural representation of authenticated events.
export type { AuthenticatedProviderWebhookEvidence };
