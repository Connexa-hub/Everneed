import { assertEquals } from "jsr:@std/assert@1";
import { verifyProviderWebhookEnvelope } from "./webhook-verifier.ts";
import {
  composeOfflineWebhookHandler,
  type WebhookHandlerCompositionInput,
} from "./webhook-handler-composition.ts";
import type { ClaimProviderWebhookEventId } from "./webhook-replay-guard.ts";

const nowMs = 1_798_675_200_000;
const fakeSecret = "offline-composition-test-only-key";
const expectedEvent = {
  event_id: "evt_composition_001",
  event_type: "refund.processed",
};
const expectedRefund = {
  provider_reference: "rf_composition_001",
  amount_minor: 12_500,
  currency: "NGN",
};
const envelope = {
  ...expectedEvent,
  timestamp: Math.floor(nowMs / 1000),
};
const correlationEvidence = {
  ...expectedRefund,
  status: "succeeded",
};

async function authenticatedEvidence(): Promise<unknown> {
  const body = new TextEncoder().encode(JSON.stringify(envelope));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(fakeSecret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const bodyBuffer = new ArrayBuffer(body.byteLength);
  new Uint8Array(bodyBuffer).set(body);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, bodyBuffer));
  const signature = [...mac].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const result = await verifyProviderWebhookEnvelope(
    body,
    signature,
    expectedEvent,
    fakeSecret,
    nowMs,
    5 * 60 * 1000,
  );
  if (!result.accepted) throw new Error("Composition fixture did not authenticate.");
  return result.evidence;
}

const claimUsing = (claimed: Set<string>): ClaimProviderWebhookEventId =>
  async (eventId) => {
    if (claimed.has(eventId)) return "already_claimed";
    claimed.add(eventId);
    return "claimed";
  };

async function input(
  overrides: Partial<WebhookHandlerCompositionInput> = {},
  claim: ClaimProviderWebhookEventId = claimUsing(new Set<string>()),
): Promise<WebhookHandlerCompositionInput> {
  return {
    evidence: await authenticatedEvidence(),
    expectedEvent,
    expectedRefund,
    correlationEvidence,
    claimEventId: claim,
    nowMs,
    maxAgeMs: 5 * 60 * 1000,
    ...overrides,
  };
}

Deno.test("unverified envelope is rejected before correlation or claim", async () => {
  let claimCalled = false;
  const claim: ClaimProviderWebhookEventId = async () => {
    claimCalled = true;
    return "claimed";
  };
  const valid = await input({ evidence: { ...envelope, kind: "authenticated_event" } }, claim);
  assertEquals(await composeOfflineWebhookHandler(valid), {
    outcome: "rejected", stage: "envelope", reason: "unverified_evidence",
  });
  assertEquals(claimCalled, false);
});

Deno.test("duplicate one-use claim returns duplicate and never reconciliation eligibility", async () => {
  const evidence = await authenticatedEvidence();
  const claimed = new Set<string>();
  const claim = claimUsing(claimed);
  const value = await input({ evidence }, claim);

  assertEquals(await composeOfflineWebhookHandler(value), {
    outcome: "reconciliation_required",
    event_id: expectedEvent.event_id,
    correlation: "matched_untrusted",
    limitation: "provider_provenance_unverified",
  });
  assertEquals(await composeOfflineWebhookHandler(value), {
    outcome: "duplicate", reason: "event_id_already_claimed",
  });
});

Deno.test("correlation mismatch rejects before consuming the replay claim", async () => {
  let claimCalled = false;
  const claim: ClaimProviderWebhookEventId = async () => {
    claimCalled = true;
    return "claimed";
  };
  const value = await input({
    correlationEvidence: { ...correlationEvidence, amount_minor: 12_501 },
  }, claim);

  assertEquals(await composeOfflineWebhookHandler(value), {
    outcome: "rejected",
    stage: "correlation",
    reason: "amount_minor_mismatch",
  });
  assertEquals(claimCalled, false);
});

Deno.test("malformed top-level input and malformed expected refund fail closed", async () => {
  assertEquals(await composeOfflineWebhookHandler(null), {
    outcome: "rejected", stage: "input", reason: "malformed_input",
  });
  const valid = await input({
    expectedRefund: { ...expectedRefund, amount_minor: 0 },
  });
  assertEquals(await composeOfflineWebhookHandler(valid), {
    outcome: "rejected", stage: "input", reason: "invalid_expected_refund",
  });
});

Deno.test("matching tuple remains untrusted and no confirmation or processing outcome exists", async () => {
  const value = await input();
  const result = await composeOfflineWebhookHandler(value);

  assertEquals(result.outcome, "reconciliation_required");
  assertEquals("confirmation" in result, false);
  assertEquals("refund_confirmed" in result, false);
  assertEquals("processed" in result, false);
  assertEquals("allocated" in result, false);
  assertEquals("journalled" in result, false);
  assertEquals("status" in result, false);
  if (result.outcome === "reconciliation_required") {
    assertEquals(result.limitation, "provider_provenance_unverified");
    assertEquals(result.correlation, "matched_untrusted");
  }
});

Deno.test("claim failure and unknown claim result fail closed", async () => {
  const failed: ClaimProviderWebhookEventId = async () => {
    throw new Error("injected claim failure");
  };
  assertEquals(await composeOfflineWebhookHandler(await input({}, failed)), {
    outcome: "rejected", stage: "replay", reason: "claim_operation_failed",
  });

  const unknown: ClaimProviderWebhookEventId = async () => "unknown";
  assertEquals(await composeOfflineWebhookHandler(await input({}, unknown)), {
    outcome: "rejected", stage: "replay", reason: "invalid_claim_result",
  });
});
