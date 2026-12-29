// Offline replay/idempotency decision contract for #208 authenticated events.
// This module is pure: it reads injected state and clock values but never mutates
// state, persists an event, dispatches work, or confirms/marks a refund processed.
import {
  isAuthenticatedProviderWebhookEvidence,
  type AuthenticatedProviderWebhookEvidence,
  type ExpectedProviderWebhookEvent,
} from "./webhook-verifier.ts";

export type ReplayGuardDecision =
  | { decision: "accept"; event_id: string }
  | { decision: "duplicate"; reason: "event_id_already_seen" }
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
        | "invalid_seen_event_state";
    };

export type ReplayGuardInput = {
  evidence: unknown;
  expectedEvent: ExpectedProviderWebhookEvent;
  seenEventIds: ReadonlySet<string>;
  nowMs: number;
  maxAgeMs: number;
};

/**
 * Decide whether a genuine #208 authenticated event is eligible to be consumed.
 * "accept" is advisory only: it does not mutate seenEventIds, claim work, mark
 * anything processed, or imply provider refund confirmation. The caller must
 * durably coordinate idempotency separately before any future side effect.
 */
export function decideAuthenticatedWebhookReplay(
  input: ReplayGuardInput,
): ReplayGuardDecision {
  const { evidence, expectedEvent, seenEventIds, nowMs, maxAgeMs } = input;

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
  if (!(seenEventIds instanceof Set)) {
    return { decision: "stale_or_invalid", reason: "invalid_seen_event_state" };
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
  if (seenEventIds.has(evidence.event_id)) {
    return { decision: "duplicate", reason: "event_id_already_seen" };
  }

  return { decision: "accept", event_id: evidence.event_id };
}

// Keep the evidence type visible to callers without introducing a second
// structural representation of authenticated events.
export type { AuthenticatedProviderWebhookEvidence };
