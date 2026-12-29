import { assertEquals } from "jsr:@std/assert@1";
import { verifyProviderWebhookEnvelope } from "./webhook-verifier.ts";
import {
  decideAuthenticatedWebhookReplay,
  type ClaimProviderWebhookEventId,
} from "./webhook-replay-guard.ts";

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

// Test double for the injected atomic one-use claim contract. The production
// boundary must provide equivalent atomic reservation semantics.
const claimUsing = (claimedIds: Set<string>): ClaimProviderWebhookEventId =>
  async (eventId) => {
    if (claimedIds.has(eventId)) return "already_claimed";
    claimedIds.add(eventId);
    return "claimed";
  };

const decide = (
  evidence: unknown,
  claimedIds: Set<string> = new Set<string>(),
  expectedEvent = expected,
  clock = nowMs,
  claimEventId: ClaimProviderWebhookEventId = claimUsing(claimedIds),
) => decideAuthenticatedWebhookReplay({
  evidence,
  expectedEvent,
  claimEventId,
  nowMs: clock,
  maxAgeMs: 5 * 60 * 1000,
});

Deno.test("genuine verified event is accepted only after one-use reservation", async () => {
  const evidence = await authenticatedEvidence();
  const claimedIds = new Set<string>();
  assertEquals(await decide(evidence, claimedIds), {
    decision: "accept", event_id: expected.event_id,
  });
  // A claim is reservation/eligibility only, not a processed/confirmed marker.
  assertEquals([...claimedIds], [expected.event_id]);
});

Deno.test("same authenticated evidence cannot be accepted twice", async () => {
  const evidence = await authenticatedEvidence();
  const claimedIds = new Set<string>();
  const claim = claimUsing(claimedIds);

  assertEquals(await decide(evidence, claimedIds, expected, nowMs, claim), {
    decision: "accept", event_id: expected.event_id,
  });
  assertEquals(await decide(evidence, claimedIds, expected, nowMs, claim), {
    decision: "duplicate", reason: "event_id_already_claimed",
  });
  assertEquals([...claimedIds], [expected.event_id]);
});

Deno.test("raw object is rejected even when its fields look valid", async () => {
  assertEquals(await decide({ ...fixture, kind: "authenticated_event" }), {
    decision: "stale_or_invalid", reason: "unverified_evidence",
  });
});

Deno.test("forged evidence-shaped object is rejected", async () => {
  const forged = Object.freeze({
    kind: "authenticated_event",
    event_id: expected.event_id,
    event_type: expected.event_type,
    timestamp_seconds: fixture.timestamp,
  });
  assertEquals(await decide(forged), {
    decision: "stale_or_invalid", reason: "unverified_evidence",
  });
});

Deno.test("already-claimed event ID is classified as duplicate", async () => {
  const evidence = await authenticatedEvidence();
  assertEquals(await decide(evidence, new Set([expected.event_id])), {
    decision: "duplicate", reason: "event_id_already_claimed",
  });
});

Deno.test("claim failure and unknown claim result fail closed", async () => {
  const evidence = await authenticatedEvidence();
  const failedClaim: ClaimProviderWebhookEventId = async () => {
    throw new Error("injected claim unavailable");
  };
  assertEquals(await decide(evidence, new Set(), expected, nowMs, failedClaim), {
    decision: "stale_or_invalid", reason: "claim_operation_failed",
  });

  const unknownClaim: ClaimProviderWebhookEventId = async () => "maybe";
  assertEquals(await decide(evidence, new Set(), expected, nowMs, unknownClaim), {
    decision: "stale_or_invalid", reason: "invalid_claim_result",
  });
});

Deno.test("expired authenticated event is rejected before attempting a claim", async () => {
  // #208 itself enforces a freshness window, so produce a validly signed
  // evidence instance at an older fixture clock, then evaluate it later.
  const bodyValue = { ...fixture, timestamp: fixture.timestamp - 120 };
  const oldEvidence = await authenticatedEvidence(bodyValue);
  let claimCalled = false;
  const claim: ClaimProviderWebhookEventId = async () => {
    claimCalled = true;
    return "claimed";
  };
  assertEquals(await decide(oldEvidence, new Set(), expected, nowMs + 6 * 60 * 1000, claim), {
    decision: "stale_or_invalid", reason: "expired_event",
  });
  assertEquals(claimCalled, false);
});

Deno.test("mismatched event ID is rejected before attempting a claim", async () => {
  const evidence = await authenticatedEvidence();
  let claimCalled = false;
  const claim: ClaimProviderWebhookEventId = async () => {
    claimCalled = true;
    return "claimed";
  };
  assertEquals(await decide(evidence, new Set(), {
    ...expected, event_id: "evt_other",
  }, nowMs, claim), {
    decision: "stale_or_invalid", reason: "event_id_mismatch",
  });
  assertEquals(claimCalled, false);
});

Deno.test("mismatched event type is rejected before attempting a claim", async () => {
  const evidence = await authenticatedEvidence();
  let claimCalled = false;
  const claim: ClaimProviderWebhookEventId = async () => {
    claimCalled = true;
    return "claimed";
  };
  assertEquals(await decide(evidence, new Set(), {
    ...expected, event_type: "refund.failed",
  }, nowMs, claim), {
    decision: "stale_or_invalid", reason: "event_type_mismatch",
  });
  assertEquals(claimCalled, false);
});

Deno.test("future timestamp and invalid clock fail closed before claim", async () => {
  const evidence = await authenticatedEvidence();
  let claimCalled = false;
  const claim: ClaimProviderWebhookEventId = async () => {
    claimCalled = true;
    return "claimed";
  };
  assertEquals(await decide(evidence, new Set(), expected, nowMs - 1_000, claim), {
    decision: "stale_or_invalid", reason: "future_event",
  });
  assertEquals(await decideAuthenticatedWebhookReplay({
    evidence,
    expectedEvent: expected,
    claimEventId: claim,
    nowMs: Number.NaN,
    maxAgeMs: 5 * 60 * 1000,
  }), { decision: "stale_or_invalid", reason: "invalid_clock_or_window" });
  assertEquals(claimCalled, false);
});

Deno.test("missing claim operation fails closed", async () => {
  const evidence = await authenticatedEvidence();
  assertEquals(await decideAuthenticatedWebhookReplay({
    evidence,
    expectedEvent: expected,
    claimEventId: null as unknown as ClaimProviderWebhookEventId,
    nowMs,
    maxAgeMs: 5 * 60 * 1000,
  }), { decision: "stale_or_invalid", reason: "invalid_claim_operation" });
});
