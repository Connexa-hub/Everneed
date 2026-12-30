import { assertEquals } from "jsr:@std/assert@1";
import { mapPaystackWebhookEvent } from "./paystack-webhook-event-mapping.ts";

const mappedEnvelope = {
  event_id: "evt_paystack_001",
  event_type: "refund.processed",
  timestamp: 1_798_675_200,
  data: { id: 987654, reference: "rf_paystack_001" },
};

Deno.test("explicit provider event ID/type/timestamp map without becoming trusted evidence", () => {
  assertEquals(mapPaystackWebhookEvent(mappedEnvelope), {
    mapped: true,
    provider_id: "paystack",
    expectedEvent: {
      event_id: "evt_paystack_001",
      event_type: "refund.processed",
    },
    timestamp_seconds: 1_798_675_200,
    trust: "untrusted_until_raw_signature_verified",
  });
});

Deno.test("legacy handler-style event key is rejected as ambiguous", () => {
  assertEquals(mapPaystackWebhookEvent({
    // Satisfy higher-priority identity/time requirements so this fixture
    // reaches the legacy-field ambiguity guard rather than failing earlier.
    event_id: "evt_legacy_should_reject",
    event: "refund.processed",
    timestamp: 1_798_675_200,
    data: { id: 987654, reference: "rf_paystack_001" },
  }), { mapped: false, reason: "ambiguous_event_type" });
});

Deno.test("transaction IDs, refund references, and local event keys are not fallback event IDs", () => {
  for (const value of [
    { event_type: "refund.processed", timestamp: 1_798_675_200, data: { id: 987654 } },
    { event_type: "refund.processed", timestamp: 1_798_675_200, data: { reference: "rf_001" } },
    { event_type: "refund.processed", timestamp: 1_798_675_200, event_key: "refund.processed:987654" },
  ]) {
    assertEquals(mapPaystackWebhookEvent(value), {
      mapped: false, reason: "missing_provider_event_id",
    });
  }
});

Deno.test("missing provider timestamp fails closed without using local time or created_at", () => {
  assertEquals(mapPaystackWebhookEvent({
    event_id: "evt_001",
    event_type: "refund.processed",
    created_at: "2026-12-30T00:00:00Z",
  }), { mapped: false, reason: "missing_provider_timestamp" });
});

Deno.test("malformed identity, event type, and timestamp fail closed", () => {
  const invalid = [
    [{ ...mappedEnvelope, event_id: " " }, "invalid_provider_event_id"],
    [{ ...mappedEnvelope, event_type: "refund.processed" + String.fromCharCode(10) + "forged" }, "invalid_event_type"],
    [{ ...mappedEnvelope, timestamp: "1798675200" }, "invalid_provider_timestamp"],
    [{ ...mappedEnvelope, timestamp: 0 }, "invalid_provider_timestamp"],
    [{ ...mappedEnvelope, timestamp: Number.MAX_SAFE_INTEGER }, "invalid_provider_timestamp"],
  ] as const;
  for (const [value, reason] of invalid) {
    assertEquals(mapPaystackWebhookEvent(value), { mapped: false, reason });
  }
});

Deno.test("null, arrays, and primitive payloads fail closed", () => {
  for (const value of [null, [], "refund.processed", 42]) {
    assertEquals(mapPaystackWebhookEvent(value), {
      mapped: false, reason: "invalid_envelope",
    });
  }
});
