import { assertEquals } from "jsr:@std/assert@1";
import {
  isAuthenticatedProviderWebhookEvidence,
  verifyProviderWebhookEnvelope,
} from "./webhook-verifier.ts";

const fakeSecret = "offline-test-only-fake-signing-key";
const nowMs = 1_798_675_200_000; // injected fixture clock: 2026-12-31T00:00:00Z
const expected = { event_id: "evt_test_001", event_type: "refund.processed" };
const fixture = {
  event_id: expected.event_id,
  event_type: expected.event_type,
  timestamp: Math.floor(nowMs / 1000),
  data: { reference: "refund_test_001", status: "succeeded" },
};

function rawBody(value: unknown = fixture): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(value));
}

async function sign(body: Uint8Array, secret = fakeSecret): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const bodyBuffer = new ArrayBuffer(body.byteLength);\n  new Uint8Array(bodyBuffer).set(body);\n  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, bodyBuffer));
  return [...mac].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const verify = (
  body: Uint8Array,
  signature: string | null,
  event = expected,
  secret = fakeSecret,
  clock = nowMs,
) => verifyProviderWebhookEnvelope(body, signature, event, secret, clock, 5 * 60 * 1000);

Deno.test("valid HMAC-SHA512 envelope yields authenticated-event evidence only", async () => {
  const body = rawBody();
  const result = await verify(body, await sign(body));
  assertEquals(result.accepted, true);
  if (!result.accepted) throw new Error("Valid signature was rejected.");
  assertEquals(result.evidence.kind, "authenticated_event");
  assertEquals(result.evidence.event_id, expected.event_id);
  assertEquals(result.evidence.event_type, expected.event_type);
  assertEquals(isAuthenticatedProviderWebhookEvidence(result.evidence), true);
  assertEquals("refund_confirmed" in result, false);
  assertEquals("status" in result.evidence, false);
  assertEquals("refund_confirmed" in result.evidence, false);
});

Deno.test("tampered raw body bytes fail signature verification", async () => {
  const original = rawBody();
  const signature = await sign(original);
  const tampered = rawBody({ ...fixture, data: { reference: "refund_test_001", status: "failed" } });
  const result = await verify(tampered, signature);
  assertEquals(result, { accepted: false, rejection: "signature_mismatch" });
});

Deno.test("wrong injected signing secret is rejected", async () => {
  const body = rawBody();
  const result = await verify(body, await sign(body), expected, "different-fake-key");
  assertEquals(result, { accepted: false, rejection: "signature_mismatch" });
});

Deno.test("missing signature is rejected", async () => {
  assertEquals(await verify(rawBody(), null), {
    accepted: false, rejection: "missing_signature",
  });
  assertEquals(await verify(rawBody(), ""), {
    accepted: false, rejection: "missing_signature",
  });
});

Deno.test("malformed, non-hex, and wrong-length signatures are rejected", async () => {
  for (const signature of ["xyz", "a".repeat(127), "a".repeat(129), "g".repeat(128)]) {
    assertEquals(await verify(rawBody(), signature), {
      accepted: false, rejection: "malformed_signature",
    });
  }
});

Deno.test("stale signed timestamp is rejected", async () => {
  const body = rawBody({ ...fixture, timestamp: fixture.timestamp - 301 });
  assertEquals(await verify(body, await sign(body)), {
    accepted: false, rejection: "stale_timestamp",
  });
});

Deno.test("far-future signed timestamp is rejected", async () => {
  const body = rawBody({ ...fixture, timestamp: fixture.timestamp + 301 });
  assertEquals(await verify(body, await sign(body)), {
    accepted: false, rejection: "future_timestamp",
  });
});

Deno.test("event id mismatch is rejected even with a valid signature", async () => {
  const body = rawBody();
  const result = await verify(body, await sign(body), { ...expected, event_id: "evt_other" });
  assertEquals(result, { accepted: false, rejection: "event_id_mismatch" });
});

Deno.test("event type mismatch is rejected even with a valid signature", async () => {
  const body = rawBody();
  const result = await verify(body, await sign(body), { ...expected, event_type: "refund.failed" });
  assertEquals(result, { accepted: false, rejection: "event_type_mismatch" });
});

Deno.test("forged evidence-shaped object is not authenticated evidence", async () => {
  const forged = {
    kind: "authenticated_event",
    event_id: expected.event_id,
    event_type: expected.event_type,
    timestamp_seconds: fixture.timestamp,
  };
  assertEquals(isAuthenticatedProviderWebhookEvidence(forged), false);
});

Deno.test("invalid JSON and invalid timestamp fail closed", async () => {
  const invalidJson = new TextEncoder().encode("{");
  assertEquals(await verify(invalidJson, await sign(invalidJson)), {
    accepted: false, rejection: "invalid_body",
  });
  const invalidTimestamp = rawBody({ ...fixture, timestamp: "not-a-number" });
  assertEquals(await verify(invalidTimestamp, await sign(invalidTimestamp)), {
    accepted: false, rejection: "invalid_body",
  });
});

Deno.test("empty injected secret and invalid clock configuration fail closed", async () => {
  const body = rawBody();
  const signature = await sign(body);
  assertEquals(await verify(body, signature, expected, ""), {
    accepted: false, rejection: "invalid_secret",
  });
  assertEquals(await verifyProviderWebhookEnvelope(body, signature, expected, fakeSecret, nowMs, 0), {
    accepted: false, rejection: "invalid_timestamp",
  });
});
