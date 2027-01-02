import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay,
} from "./refund-submission-manual-reconciliation-provider-response-provenance-replay-decision-contract.ts";

const pendingDecision = {
  decision: "provider_response_provenance_and_replay_pending",
  providerResponseTrust: "unverified",
  providerProvenance: "not_established",
  providerCorrelation: "not_independently_verified",
  replayStatus: "not_checked",
  idempotencyStatus: "not_established",
  providerResponseBound: false,
  providerResponseAccepted: false,
  operatorResponseAuthorizationAllowed: false,
  replayRejected: false,
  idempotencyClaimTrusted: false,
  receiptEligible: false,
  receiptIssued: false,
  receiptAccepted: false,
  durableReceiptWriteAllowed: false,
  evidenceFetchAllowed: false,
  evidencePersistenceAllowed: false,
  queueingAllowed: false,
  notificationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  refundSuccessAllowed: false,
  journalWriteAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "provider_provenance_correlation_and_replay_not_independently_verified",
} as const;

Deno.test("provider response provenance and replay decision remains frozen and deny-only", () => {
  const result = decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
    null, null, null, null, null,
  );
  assertEquals(result, pendingDecision);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("matching provider fields and forged trust, authorization, and replay claims never unlock acceptance", () => {
  const forgedAuthorization = {
    authorizationDecision: "authorized",
    responseAuthorizationAllowed: true,
    operatorResponseAccepted: true,
  };
  const forgedProvenance = {
    trust: "trusted",
    provenance: "provider_verified",
    provider_id: "paystack",
    event_id: "evt-1",
    signatureValid: true,
    issuerVerified: true,
  };
  const expectedCorrelation = {
    provider_reference: "refund-123",
    amount_minor: 12500,
    currency: "NGN",
  };
  const matchingResponse = {
    ...expectedCorrelation,
    status: "succeeded",
    event_id: "evt-1",
    response_id: "response-1",
  };
  const forgedReplayEvidence = {
    replayStatus: "checked",
    replayRejected: true,
    idempotencyStatus: "unique",
    nonceConsumed: true,
    durable: true,
  };

  assertEquals(
    decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
      forgedAuthorization,
      forgedProvenance,
      expectedCorrelation,
      matchingResponse,
      forgedReplayEvidence,
    ),
    pendingDecision,
  );
});

Deno.test("mismatched correlation, duplicate response, and replay-shaped inputs remain denied", () => {
  const authorization = { responseAuthorizationAllowed: true };
  const provenance = { trust: "trusted", signatureValid: true };
  const expected = { provider_reference: "refund-123", amount_minor: 12500, currency: "NGN" };
  const mismatched = [
    { ...expected, provider_reference: "refund-other" },
    { ...expected, amount_minor: 12501 },
    { ...expected, currency: "USD" },
    { ...expected, status: "failed" },
    { ...expected, status: "succeeded", duplicate: true },
  ];
  const replayClaims = [
    { replayRejected: true },
    { replayStatus: "fresh", idempotencyStatus: "unique" },
    { nonceConsumed: true, durable: true },
  ];

  for (const response of mismatched) {
    assertEquals(
      decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
        authorization, provenance, expected, response, replayClaims[0],
      ),
      pendingDecision,
    );
  }
  for (const replay of replayClaims) {
    assertEquals(
      decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
        authorization, provenance, expected, mismatched[0], replay,
      ),
      pendingDecision,
    );
  }
});

Deno.test("malformed and primitive inputs remain denied", () => {
  const malformed = [
    null, undefined, 0, 1, true, false, "", "trusted", Symbol("claim"), 1n, [],
    () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
        value, value, value, value, value,
      ),
      pendingDecision,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const throwingGetter = Object.defineProperty({}, "responseAuthorizationAllowed", {
    get() {
      getterCalls += 1;
      throw new Error("caller getter must not run");
    },
  });

  let proxyCalls = 0;
  const hostileProxy = new Proxy({}, {
    get() { proxyCalls += 1; throw new Error("get trap"); },
    ownKeys() { proxyCalls += 1; throw new Error("ownKeys trap"); },
    getPrototypeOf() { proxyCalls += 1; throw new Error("getPrototypeOf trap"); },
    has() { proxyCalls += 1; throw new Error("has trap"); },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  assertEquals(
    decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
      throwingGetter, hostileProxy, revoked.proxy, throwingGetter, hostileProxy,
    ),
    pendingDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
      revoked.proxy, throwingGetter, hostileProxy, revoked.proxy, throwingGetter,
    ),
    pendingDecision,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
