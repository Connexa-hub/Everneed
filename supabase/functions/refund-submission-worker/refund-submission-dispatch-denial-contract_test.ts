import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionDispatchDenial,
} from "./refund-submission-dispatch-denial-contract.ts";

const denied = {
  decision: "refund_submission_dispatch_denied",
  authorizationTrust: "untrusted",
  dispatchStatus: "not_dispatched",
  dispatchAllowed: false,
  providerCallAllowed: false,
  submissionAttempted: false,
  receiptPersisted: false,
  execution: "not_attempted",
  reason: "submission_authorization_not_established",
} as const;

const authorization226 = {
  decision: "refund_submission_authorization_pending",
  authorizationStatus: "pending_independent_authority",
  authorized: false,
  submissionAllowed: false,
  providerCallAllowed: false,
  execution: "not_attempted",
};

Deno.test("#226 authorization input yields frozen dispatch-denial decision", () => {
  const result = decideRefundSubmissionDispatchDenial(authorization226);
  assertEquals(result, denied);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged authorization or dispatch-shaped input never permits dispatch", () => {
  const forged = [
    { authorized: true, submissionAllowed: true, providerCallAllowed: true },
    { dispatchAllowed: true, dispatchStatus: "queued", submissionAttempted: true },
    { receiptPersisted: true, providerReference: "forged", execution: "completed" },
    { trusted: true, accepted: true, approved: true },
  ];
  for (const value of forged) {
    assertEquals(decideRefundSubmissionDispatchDenial(value), denied);
  }
});

Deno.test("null, undefined and malformed authorization values remain denied", () => {
  const malformed = [
    null, undefined, 0, 1, true, false, "", "authorized", Symbol("bad"), 1n, [], () => true,
  ];
  for (const value of malformed) {
    assertEquals(decideRefundSubmissionDispatchDenial(value), denied);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies remain untouched", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "authorized", {
    get() {
      getterCalls += 1;
      throw new Error("authorization getter must remain untouched");
    },
  });
  let proxyCalls = 0;
  const hostileProxy = new Proxy({}, {
    get() {
      proxyCalls += 1;
      throw new Error("get trap must remain untouched");
    },
    ownKeys() {
      proxyCalls += 1;
      throw new Error("ownKeys trap must remain untouched");
    },
    getPrototypeOf() {
      proxyCalls += 1;
      throw new Error("getPrototypeOf trap must remain untouched");
    },
    has() {
      proxyCalls += 1;
      throw new Error("has trap must remain untouched");
    },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  for (const value of [getter, hostileProxy, revoked.proxy]) {
    assertEquals(decideRefundSubmissionDispatchDenial(value), denied);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
