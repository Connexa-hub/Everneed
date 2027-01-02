import { assertEquals } from "jsr:@std/assert@1";
import {
  isAuthenticatedProviderWebhookEvidence,
  verifyProviderWebhookEnvelope,
} from "./webhook-verifier.ts";
import {
  isMappedPaystackWebhookEvent,
  mapPaystackWebhookEvent,
} from "./paystack-webhook-event-mapping.ts";
import {
  isTrustedAuthenticatedRefundClaim,
  issueTrustedAuthenticatedRefundClaim,
  type DurableAtomicReplayClaimStore,
  type ExpectedRefundCorrelation,
  type NonProductionInMemoryReplayClaimStore,
} from "./trusted-evidence-replay-contract.ts";

const nowMs = 1_798_675_200_000;
const secret = "offline-trusted-evidence-contract-test-key";
const expected: ExpectedRefundCorrelation = {
  provider_id: "paystack",
  provider_reference: "refund_ref_001",
  amount_minor: 12_500,
  currency: "NGN",
  currency_exponent: 2,
  status: "succeeded",
};
const payload = {
  event_id: "evt_trusted_001",
  event_type: "refund.processed",
  timestamp: Math.floor(nowMs / 1000),
  data: {
    provider_reference: expected.provider_reference,
    amount_minor: expected.amount_minor,
    currency: expected.currency,
    currency_exponent: expected.currency_exponent,
    status: expected.status,
  },
};

async function sign(body: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const buffer = new ArrayBuffer(body.byteLength);
  new Uint8Array(buffer).set(body);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, buffer));
  return [...mac].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}


Deno.test("event contract is event_type only; legacy event and dual-field envelopes fail closed", async () => {
  const canonical = { ...payload };
  assertEquals(mapPaystackWebhookEvent(canonical).mapped, true);
  assertEquals(mapPaystackWebhookEvent({
    event_id: payload.event_id,
    event: payload.event_type,
    timestamp: payload.timestamp,
  }), { mapped: false, reason: "ambiguous_event_type" });
  assertEquals(mapPaystackWebhookEvent({
    ...canonical,
    event: payload.event_type,
  }), { mapped: false, reason: "ambiguous_event_type" });

  const legacyRaw = new TextEncoder().encode(JSON.stringify({
    event_id: payload.event_id,
    event: payload.event_type,
    timestamp: payload.timestamp,
    data: payload.data,
  }));
  const legacyResult = await verifyProviderWebhookEnvelope(
    legacyRaw,
    await sign(legacyRaw),
    { event_id: payload.event_id, event_type: payload.event_type },
    secret,
    nowMs,
    5 * 60 * 1000,
  );
  assertEquals(legacyResult, { accepted: false, rejection: "ambiguous_event_type" });
});

async function verifiedFixture(value: unknown = payload) {
  const raw = new TextEncoder().encode(JSON.stringify(value));
  const verified = await verifyProviderWebhookEnvelope(
    raw,
    await sign(raw),
    { event_id: payload.event_id, event_type: payload.event_type },
    secret,
    nowMs,
    5 * 60 * 1000,
  );
  if (!verified.accepted) throw new Error("Offline signed fixture failed verification.");
  const mapped = mapPaystackWebhookEvent(verified.evidence.payload);
  if (!mapped.mapped) throw new Error("Offline event mapping fixture failed.");
  return { evidence: verified.evidence, mapped };
}

function durableStore(result: unknown = "claimed", calls: string[] = []): DurableAtomicReplayClaimStore {
  return {
    kind: "durable_atomic_one_use",
    async claimOnce(providerId, eventId) {
      calls.push(providerId + ":" + eventId);
      return result;
    },
  };
}

Deno.test("verified raw evidence and canonical mapping execute; unregistered structural store cannot issue claim", async () => {
  const { evidence, mapped } = await verifiedFixture();
  assertEquals(isAuthenticatedProviderWebhookEvidence(evidence), true);
  assertEquals(evidence.event_id, payload.event_id);
  assertEquals(evidence.event_type, payload.event_type);
  assertEquals(evidence.timestamp_seconds, payload.timestamp);
  assertEquals(evidence.payload.data, payload.data);
  assertEquals(isMappedPaystackWebhookEvent(mapped), true);
  assertEquals(mapped.expectedEvent, {
    event_id: payload.event_id,
    event_type: payload.event_type,
  });
  assertEquals(mapped.timestamp_seconds, payload.timestamp);
  const calls: string[] = [];
  const result = await issueTrustedAuthenticatedRefundClaim({
    authenticatedEvidence: evidence,
    mappedEvent: mapped,
    expected,
    replayClaimStore: durableStore("claimed", calls),
  });
  assertEquals(result, { issued: false, reason: "replay_claim_store_not_durable" });
  assertEquals(calls, []);
  assertEquals(isTrustedAuthenticatedRefundClaim({}), false);
});

Deno.test("unverified mapping-shaped object is rejected even with genuine HMAC evidence", async () => {
  const { evidence, mapped } = await verifiedFixture();
  const forgedMapping = { ...mapped };
  assertEquals(isMappedPaystackWebhookEvent(forgedMapping), false);
  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    authenticatedEvidence: evidence,
    mappedEvent: forgedMapping,
    expected,
    replayClaimStore: durableStore(),
  }), { issued: false, reason: "unverified_or_mismatched_event_mapping" });
});

Deno.test("mapped event with different identity or timestamp is rejected", async () => {
  const { evidence } = await verifiedFixture();
  const other = mapPaystackWebhookEvent({
    ...payload,
    event_id: "evt_other",
  });
  assertEquals(other.mapped, true);
  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    authenticatedEvidence: evidence,
    mappedEvent: other,
    expected,
    replayClaimStore: durableStore(),
  }), { issued: false, reason: "unverified_or_mismatched_event_mapping" });
});

Deno.test("correlation mismatch in reference amount currency exponent or status rejects before claim", async () => {
  const patches = [
    { provider_reference: "refund_other" },
    { amount_minor: 12_501 },
    { currency: "USD" },
    { currency_exponent: 0 },
    { status: "processing" },
  ];
  for (const patch of patches) {
    const { evidence, mapped } = await verifiedFixture({
      ...payload,
      data: { ...payload.data, ...patch },
    });
    let called = false;
    const store: DurableAtomicReplayClaimStore = {
      kind: "durable_atomic_one_use",
      async claimOnce() {
        called = true;
        return "claimed";
      },
    };
    const result = await issueTrustedAuthenticatedRefundClaim({
      authenticatedEvidence: evidence,
      mappedEvent: mapped,
      expected,
      replayClaimStore: store,
    });
    assertEquals(result, {
      issued: false,
      reason: "authenticated_payload_correlation_mismatch",
    });
    assertEquals(called, false);
  }
});

Deno.test("duplicate-shaped caller store is not a registered durable capability and issues no evidence", async () => {
  const { evidence, mapped } = await verifiedFixture();
  const result = await issueTrustedAuthenticatedRefundClaim({
    authenticatedEvidence: evidence,
    mappedEvent: mapped,
    expected,
    replayClaimStore: durableStore("already_claimed"),
  });
  assertEquals(result, { issued: false, reason: "replay_claim_store_not_durable" });
});

Deno.test("unavailable store and forged throwing or ambiguous stores fail closed", async () => {
  const { evidence, mapped } = await verifiedFixture();
  const common = { authenticatedEvidence: evidence, mappedEvent: mapped, expected };
  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    ...common,
    replayClaimStore: null,
  }), { issued: false, reason: "replay_claim_store_unavailable" });

  const throwing: DurableAtomicReplayClaimStore = {
    kind: "durable_atomic_one_use",
    async claimOnce() { throw new Error("offline injected store failure"); },
  };
  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    ...common,
    replayClaimStore: throwing,
  }), { issued: false, reason: "replay_claim_store_not_durable" });

  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    ...common,
    replayClaimStore: durableStore("maybe"),
  }), { issued: false, reason: "replay_claim_store_not_durable" });
});

Deno.test("process-local in-memory claim store is explicitly non-production and rejected", async () => {
  const { evidence, mapped } = await verifiedFixture();
  const memoryStore: NonProductionInMemoryReplayClaimStore = {
    kind: "process_local_non_production",
    async claimOnce() { return "claimed"; },
  };
  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    authenticatedEvidence: evidence,
    mappedEvent: mapped,
    expected,
    replayClaimStore: memoryStore,
  }), { issued: false, reason: "replay_claim_store_not_durable" });
});


Deno.test("forged durable-tagged in-memory and non-atomic stores are rejected before invocation", async () => {
  const { evidence, mapped } = await verifiedFixture();
  let memoryCalled = false;
  let nonAtomicCalled = false;
  const forgedMemory = {
    kind: "durable_atomic_one_use",
    async claimOnce() {
      memoryCalled = true;
      return "claimed";
    },
    localClaims: new Set<string>(),
  };
  const forgedNonAtomic = {
    kind: "durable_atomic_one_use",
    async claimOnce() {
      nonAtomicCalled = true;
      // Deliberately models a read-then-write/local process check, not an atomic claim.
      return "claimed";
    },
    async hasSeen() { return false; },
    async insertSeen() { return true; },
  };
  for (const replayClaimStore of [forgedMemory, forgedNonAtomic]) {
    assertEquals(await issueTrustedAuthenticatedRefundClaim({
      authenticatedEvidence: evidence,
      mappedEvent: mapped,
      expected,
      replayClaimStore,
    }), { issued: false, reason: "replay_claim_store_not_durable" });
  }
  assertEquals(memoryCalled, false);
  assertEquals(nonAtomicCalled, false);
});

Deno.test("raw, mapped-but-unverified and arbitrary caller objects cannot forge trusted evidence", async () => {
  const { evidence, mapped } = await verifiedFixture();
  const raw = payload;
  const mappedOnly = mapped;
  const arbitrary = {
    kind: "authenticated_provider_refund_claim",
    trust: "authenticated_raw_webhook",
    event_id: payload.event_id,
    event_type: payload.event_type,
    timestamp_seconds: payload.timestamp,
    ...expected,
    provider_reported_status: "succeeded",
    replay_reservation: "durable_atomic_one_use_claimed",
  };
  assertEquals(isTrustedAuthenticatedRefundClaim(raw), false);
  assertEquals(isTrustedAuthenticatedRefundClaim(mappedOnly), false);
  assertEquals(isTrustedAuthenticatedRefundClaim(arbitrary), false);
  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    authenticatedEvidence: arbitrary,
    mappedEvent: mapped,
    expected,
    replayClaimStore: durableStore(),
  }), { issued: false, reason: "unverified_raw_webhook" });
});

Deno.test("authenticated raw payload snapshot is immutable", async () => {
  const { evidence } = await verifiedFixture();
  assertEquals(Object.isFrozen(evidence.payload), true);
  assertEquals(Object.isFrozen(evidence.payload.data), true);
});

Deno.test("mapped-but-unverified event alone cannot be used as authenticated raw evidence", async () => {
  const { mapped } = await verifiedFixture();
  assertEquals(isMappedPaystackWebhookEvent(mapped), true);
  assertEquals(await issueTrustedAuthenticatedRefundClaim({
    authenticatedEvidence: mapped,
    mappedEvent: mapped,
    expected,
    replayClaimStore: durableStore(),
  }), { issued: false, reason: "unverified_raw_webhook" });
});
