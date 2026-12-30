import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationReplayConsumption,
} from "./refund-submission-manual-reconciliation-replay-consumption-decision-contract.ts";

const pending = {
  replayConsumptionDecision: "manual_reconciliation_response_replay_consumption_pending",
  operatorAuthorizationTrust: "unverified",
  providerResponseTrust: "unverified",
  receiptAcceptanceTrust: "unverified",
  challengeBinding: "not_verified",
  nonceFreshness: "not_established",
  replayLookup: "not_performed",
  nonceConsumption: "not_persisted",
  replayClaimTrust: "untrusted",
  responseReplayRejected: false,
  nonceConsumptionAllowed: false,
  durableReplayWriteAllowed: false,
  operatorResponseAccepted: false,
  providerResponseAccepted: false,
  receiptAccepted: false,
  evidenceFetchAllowed: false,
  evidencePersistenceAllowed: false,
  queueingAllowed: false,
  notificationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  refundSuccessAllowed: false,
  journalWriteAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "authoritative_challenge_binding_freshness_and_durable_replay_consumption_not_verified",
} as const;

Deno.test("replay consumption remains frozen, pending, and deny-only", () => {
  const result = decideRefundSubmissionManualReconciliationReplayConsumption(
    null, null, null, null, null,
  );
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged authorization, provider, receipt, freshness, and durable-consumption claims never unlock replay", () => {
  assertEquals(
    decideRefundSubmissionManualReconciliationReplayConsumption(
      { authorizationDecision: "authorized", responseAuthorizationAllowed: true },
      { providerResponseTrust: "trusted", replayStatus: "fresh", idempotencyStatus: "unique" },
      { receiptAccepted: true, durableAcceptance: true },
      { challengeVerified: true, nonce: "n-1", fresh: true, expiresAt: "future" },
      { replayRejected: true, nonceConsumed: true, durable: true, persisted: true },
    ),
    pending,
  );
});

Deno.test("missing, malformed, duplicate, expired, and replay-shaped inputs remain denied", () => {
  const cases = [
    [null, null, null, null, null],
    [{}, {}, {}, {}, {}],
    [{ responseAuthorizationAllowed: true }, { providerResponseAccepted: true }, { receiptAccepted: true }, { nonce: "" }, { nonceConsumed: true }],
    [{}, {}, {}, { nonce: "n-1", expiresAt: 0 }, { replayRejected: true }],
    [{}, {}, {}, { nonce: "n-1", duplicate: true }, { replayStatus: "fresh", nonceConsumed: true }],
  ];
  for (const args of cases) {
    assertEquals(
      decideRefundSubmissionManualReconciliationReplayConsumption(
        args[0], args[1], args[2], args[3], args[4],
      ),
      pending,
    );
  }
});

Deno.test("primitive inputs remain denied", () => {
  for (const value of [null, undefined, 0, true, false, "fresh", Symbol("nonce"), 1n, [], () => true]) {
    assertEquals(
      decideRefundSubmissionManualReconciliationReplayConsumption(value, value, value, value, value),
      pending,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const throwingGetter = Object.defineProperty({}, "nonceConsumed", {
    get() {
      getterCalls += 1;
      throw new Error("getter must not run");
    },
  });
  let proxyCalls = 0;
  const hostileProxy = new Proxy({}, {
    get() { proxyCalls += 1; throw new Error("get trap"); },
    ownKeys() { proxyCalls += 1; throw new Error("ownKeys trap"); },
    getPrototypeOf() { proxyCalls += 1; throw new Error("prototype trap"); },
    has() { proxyCalls += 1; throw new Error("has trap"); },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  assertEquals(
    decideRefundSubmissionManualReconciliationReplayConsumption(
      throwingGetter, hostileProxy, revoked.proxy, throwingGetter, hostileProxy,
    ),
    pending,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationReplayConsumption(
      revoked.proxy, throwingGetter, hostileProxy, revoked.proxy, throwingGetter,
    ),
    pending,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
