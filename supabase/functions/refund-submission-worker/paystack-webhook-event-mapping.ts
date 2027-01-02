// FIN-03 offline Paystack webhook identity/timestamp mapping contract.
//
// The current Paystack handler derives a local event key from event type and
// data.id/reference (or a random UUID); that key is not a provider event ID.
// The current handler also does not establish a signed top-level Unix timestamp.
// This mapper accepts only explicit top-level candidate fields. The current
// handler does not establish that Paystack actually emits them; this contract
// does not assert provider documentation or live payload support.
// It never falls back to transaction IDs, references, local keys, or wall time.
//
// Mapping is not signature verification. The caller must verify the exact raw
// request bytes with webhook-verifier.ts using the returned expectedEvent.
// This module performs no IO and issues no trusted provider/refund evidence.

export type PaystackWebhookEventMapping =
  | {
      mapped: true;
      provider_id: "paystack";
      expectedEvent: Readonly<{ event_id: string; event_type: string }>;
      timestamp_seconds: number;
      trust: "untrusted_until_raw_signature_verified";
    }
  | {
      mapped: false;
      reason:
        | "invalid_envelope"
        | "missing_provider_event_id"
        | "invalid_provider_event_id"
        | "missing_event_type"
        | "invalid_event_type"
        | "ambiguous_event_type"
        | "missing_provider_timestamp"
        | "invalid_provider_timestamp";
    };

const mappedPaystackEvents = new WeakSet<object>();

function boundedText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

/**
 * Map only explicit top-level candidate Paystack event identity/time fields.
 * Their presence in an arbitrary payload is not proof that Paystack issues them.
 *
 * Deliberately rejected as substitutes:
 * - data.id (transaction ID, not a webhook event ID);
 * - data.reference (refund/payment reference, not a webhook event ID);
 * - locally derived event keys or generated UUIDs;
 * - created_at/date strings or the local clock.
 */
export function mapPaystackWebhookEvent(value: unknown): PaystackWebhookEventMapping {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { mapped: false, reason: "invalid_envelope" };
  }

  const envelope = value as Record<string, unknown>;
  if (envelope.event_id === undefined || envelope.event_id === null) {
    return { mapped: false, reason: "missing_provider_event_id" };
  }
  if (!boundedText(envelope.event_id, 200)) {
    return { mapped: false, reason: "invalid_provider_event_id" };
  }
  if (Object.prototype.hasOwnProperty.call(envelope, "event")) {
    return { mapped: false, reason: "ambiguous_event_type" };
  }
  if (envelope.event_type === undefined || envelope.event_type === null) {
    return { mapped: false, reason: "missing_event_type" };
  }
  if (!boundedText(envelope.event_type, 100)) {
    return { mapped: false, reason: "invalid_event_type" };
  }
  if (envelope.timestamp === undefined || envelope.timestamp === null) {
    return { mapped: false, reason: "missing_provider_timestamp" };
  }
  if (typeof envelope.timestamp !== "number" ||
      !Number.isSafeInteger(envelope.timestamp) ||
      envelope.timestamp <= 0 ||
      !Number.isSafeInteger(envelope.timestamp * 1000)) {
    return { mapped: false, reason: "invalid_provider_timestamp" };
  }

  const mapping = Object.freeze({
    mapped: true as const,
    provider_id: "paystack" as const,
    expectedEvent: Object.freeze({
      event_id: envelope.event_id,
      event_type: envelope.event_type,
    }),
    timestamp_seconds: envelope.timestamp,
    trust: "untrusted_until_raw_signature_verified" as const,
  });
  mappedPaystackEvents.add(mapping);
  return mapping;
}

/** Runtime identity guard: caller-forged mapping-shaped objects are rejected. */
export function isMappedPaystackWebhookEvent(value: unknown): value is Extract<PaystackWebhookEventMapping, { mapped: true }> {
  return value !== null && typeof value === "object" && mappedPaystackEvents.has(value);
}
