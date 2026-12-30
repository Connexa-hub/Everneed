import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionDispatchDenialReceiptAcceptance,
} from "./refund-submission-dispatch-denial-receipt-acceptance-contract.ts";

const pending = {
  decision: "refund_submission_dispatch_denial_receipt_acceptance_pending",
  sourceVerificationTrust: "untrusted",
  purportedAcceptanceTrust: "untrusted",
  acceptanceStatus: "pending_authenticated_receipt_and_authority",
  receiptVerified: false,
  operatorAuthorityAuthenticated: false,
  accepted: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "dispatch_denial_receipt_acceptance_not_authorized",
} as const;

const verification228 = {
  receipt: "refund_submission_dispatch_denial_receipt_pending",
  verificationStatus: "pending_authenticated_receipt",
  denialVerified: false,
  dispatchDenialVerified: false,
  submissionOccurrenceEstablished: false,
  execution: "not_attempted",
};

Deno.test("#228 verification plus purported acceptance remains pending and frozen", () => {
  const purportedAcceptance = {
    receiptVerified: true,
    operatorAuthorityAuthenticated: true,
    accepted: true,
    acceptanceAllowed: true,
    closureAllowed: true,
    releaseAllowed: true,
  };
  const result = decideRefundSubmissionDispatchDenialReceiptAcceptance(
    verification228,
    purportedAcceptance,
  );
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged verified receipts and success-shaped acceptance cannot authorize", () => {
  const forged = [
    { receiptVerified: true, denialVerified: true, dispatchDenialVerified: true },
    { operatorAuthorityAuthenticated: true, accepted: true, acceptanceAllowed: true },
    { receipt: "persisted", verified: true, accepted: true, releaseAllowed: true },
    { acceptanceStatus: "approved", closureAllowed: true, retryAllowed: true },
  ];
  for (const value of forged) {
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(value, value),
      pending,
    );
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(verification228, value),
      pending,
    );
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(value, verification228),
      pending,
    );
  }
});

Deno.test("null, undefined and malformed verification/acceptance remain denied", () => {
  const malformed = [
    null, undefined, 0, 1, true, false, "", "accepted", Symbol("bad"), 1n, [], () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(value, verification228),
      pending,
    );
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(verification228, value),
      pending,
    );
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(value, value),
      pending,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never invoked", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "accepted", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect purported acceptance getter");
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
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(value, verification228),
      pending,
    );
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(verification228, value),
      pending,
    );
    assertEquals(
      decideRefundSubmissionDispatchDenialReceiptAcceptance(value, value),
      pending,
    );
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
