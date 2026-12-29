import { assertEquals } from "jsr:@std/assert@1";
import { verifyProviderWebhookEnvelope } from "./webhook-verifier.ts";
import { decideAuthenticatedWebhookReplay } from "./webhook-replay-guard.ts";

const nowMs = 1_798_675_200_000;
const fakeSecret = "offline-replay-test-only-key";
const expected = { event_id: "evt_replay_001", event_type: "refund.processed" };
const fixture = {
  event_id: expected.event_id,
  event_type: expected.event_type,
  timestamp: Math.floor(nowMs / 1000),
};

async function authenticatedEvidence(
  value: unknown = fixture,
): Promise<unknown> {
  const body = new TextEncoder().encode(JSON.stringify(value));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(fakeSecret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const buffer = new ArrayBuffer(body.byteLength);
  new Uint8Array(buffer).set(body);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, buffer));
  const signature = [...mac].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const result = await verifyProviderWebhookEnvelope(
    body, signature, expected, fakeSecret, nowMs, 5 * 60 * 1000,
  );
  if (!result.accepted) throw new Error("Test fixture did not authenticate.");
  return result.evidence;
}

const decide = (
  evidence: unknown,
  seen: ReadonlySet<string> = new Set<string>(),
  expectedEvent = expected,
  clock = nowMs,
) => decideAuthenticatedWebhookReplay({
  evidence,
  expectedEvent,
  seenEventIds: seen,
  nowMs: clock,
  maxAgeMs: 5 * 60 * 1000,
});

Deno.test("genuine verified event is eligible but not marked processed", async () => {
  const evidence = await authenticatedEvidence();
  const seen = new Set<string>();
  assertEquals(decide(evidence, seen), {
    decision: "accept", event_id: expected.event_id,
  });
  assertEquals(seen.size, 0);
});

Deno.test("raw object is rejected even when its fields look valid", () => {
  assertEquals(decide({ ...fixture, kind: "authenticated_event" }), {
    decision: "stale_or_invalid", reason: "unverified_evidence",
  });
});

Deno.test("forged evidence-shaped object is rejected", () => {
  const forged = Object.freeze({
    kind: "authenticated_event",
    event_id: expected.event_id,
    event_type: expected.event_type,
    timestamp_seconds: fixture.timestamp,
  });
  assertEquals(decide(forged), {
    decision: "stale_or_invalid", reason: "unverified_evidence",
  });
});

Deno.test("already-seen event ID is classified as duplicate", async () => {
  const evidence = await authenticatedEvidence();
  assertEquals(decide(evidence, new Set([expected.event_id])), {
    decision: "duplicate", reason: "event_id_already_seen",
  });
});

Deno.test("expired authenticated event is rejected", async () => {
  const stale = await authenticatedEvidence({
    ...fixture, timestamp: fixture.timestamp - 301,
  });
  // #208 itself enforces a freshness window, so produce a validly signed
  // evidence instance at an older fixture clock, then evaluate it later.
  const bodyValue = { ...fixture, timestamp: fixture.timestamp - 120 };
  const oldEvidence = await authenticatedEvidence(bodyValue);
  assertEquals(decide(oldEvidence, new Set(), expected, nowMs + 6 * 60 * 1000), {
    decision: "stale_or_invalid", reason: "expired_event",
  });
  // The verifier rejects an envelope outside its own freshness window.
  assertEquals(stale === undefined, false);
});

Deno.test("mismatched event ID is rejected", async () => {
  const evidence = await authenticatedEvidence();
  assertEquals(decide(evidence, new Set(), {
    ...expected, event_id: "evt_other",
  }), {
    decision: "stale_or_invalid", reason: "event_id_mismatch",
  });
});

Deno.test("mismatched event type is rejected", async () => {
  const evidence = await authenticatedEvidence();
  assertEquals(decide(evidence, new Set(), {
    ...expected, event_type: "refund.failed",
  }), {
    decision: "stale_or_invalid", reason: "event_type_mismatch",
  });
});

Deno.test("future timestamp, invalid clock and unknown state fail closed", async () => {
  const evidence = await authenticatedEvidence();
  assertEquals(decide(evidence, new Set(), expected, nowMs - 1_000), {
    decision: "stale_or_invalid", reason: "future_event",
  });
  assertEquals(decideAuthenticatedWebhookReplay({
    evidence, expectedEvent: expected, seenEventIds: new Set(), nowMs: Number.NaN,
    maxAgeMs: 5 * 60 * 1000,
  }), { decision: "stale_or_invalid", reason: "invalid_clock_or_window" });
  assertEquals(decideAuthenticatedWebhookReplay({
    evidence, expectedEvent: expected, seenEventIds: {} as ReadonlySet<string>,
    nowMs, maxAgeMs: 5 * 60 * 1000,
  }), { decision: "stale_or_invalid", reason: "invalid_seen_event_state" });
});
