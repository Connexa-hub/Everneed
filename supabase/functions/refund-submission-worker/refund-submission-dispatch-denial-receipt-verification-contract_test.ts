import { assertEquals } from "jsr:@std/assert@1";
import {
  verifyRefundSubmissionDispatchDenialReceipt,
} from "./refund-submission-dispatch-denial-receipt-verification-contract.ts";

const pending = {
  receipt: "refund_submission_dispatch_denial_receipt_pending",
  sourceDenialTrust: "untrusted",
  purportedReceiptTrust: "untrusted",
  verificationStatus: "pending_authenticated_receipt",
  denialVerified: false,
  dispatchDenialVerified: false,
  submissionOccurrenceEstablished: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  receiptPersisted: false,
  retryAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "dispatch_denial_receipt_not_authenticated",
} as const;

const denial227 = {
  decision: "refund_submission_dispatch_denied",
  authorizationTrust: "untrusted",
  dispatchStatus: "not_dispatched",
  dispatchAllowed: false,
  providerCallAllowed: false,
  submissionAttempted: false,
  receiptPersisted: false,
  execution: "not_attempted",
};

Deno.test("#227 denial plus purported receipt remains pending and frozen", () => {
  const purportedReceipt = {
    receiptId: "receipt-123",
    dispatchDenied: true,
    providerCallMade: false,
    verified: true,
    persisted: true,
  };
  const result = verifyRefundSubmissionDispatchDenialReceipt(denial227, purportedReceipt);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged denial, receipt, dispatch and success-shaped values cannot verify", () => {
  const forged = [
    { decision: "refund_submission_dispatch_denied", dispatchDenialVerified: true, verified: true },
    { receipt: "persisted", receiptPersisted: true, denialVerified: true },
    { dispatchStatus: "not_dispatched", providerCallMade: false, submissionOccurrenceEstablished: false },
    { dispatchAllowed: true, providerCallAllowed: true, retryAllowed: true, releaseAllowed: true },
  ];
  for (const value of forged) {
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(value, value), pending);
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(denial227, value), pending);
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(value, denial227), pending);
  }
});

Deno.test("null, undefined and malformed denial/receipt values remain pending", () => {
  const malformed = [null, undefined, 0, 1, true, false, "", "verified", Symbol("bad"), 1n, [], () => true];
  for (const value of malformed) {
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(value, denial227), pending);
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(denial227, value), pending);
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(value, value), pending);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never invoked", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "dispatchDenialVerified", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect purported receipt getter");
    },
  });
  let proxyCalls = 0;
  const hostileProxy = new Proxy({}, {
    get() {
      proxyCalls += 1;
      throw new Error("must not trigger get");
    },
    ownKeys() {
      proxyCalls += 1;
      throw new Error("must not trigger ownKeys");
    },
    getPrototypeOf() {
      proxyCalls += 1;
      throw new Error("must not trigger getPrototypeOf");
    },
    has() {
      proxyCalls += 1;
      throw new Error("must not trigger has");
    },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  for (const value of [getter, hostileProxy, revoked.proxy]) {
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(value, denial227), pending);
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(denial227, value), pending);
    assertEquals(verifyRefundSubmissionDispatchDenialReceipt(value, value), pending);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
