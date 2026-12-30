import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionDispatchDenialManualReconciliation,
} from "./refund-submission-dispatch-denial-manual-reconciliation-contract.ts";

const requiredManualReconciliation = {
  decision: "manual_reconciliation_required",
  reviewRequired: true,
  reviewer: "authorized_human_operator",
  sourceAcceptanceTrust: "untrusted",
  dispatchDenialReceiptAccepted: false,
  manualReconciliationRequired: true,
  automaticReconciliationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  execution: "not_attempted",
  reason: "dispatch_denial_receipt_acceptance_not_authoritative",
} as const;

const pendingAcceptance229 = {
  decision: "refund_submission_dispatch_denial_receipt_acceptance_pending",
  sourceVerificationTrust: "untrusted",
  purportedAcceptanceTrust: "untrusted",
  acceptanceStatus: "pending_authenticated_receipt_and_authority",
  receiptVerified: false,
  operatorAuthorityAuthenticated: false,
  accepted: false,
  acceptanceAllowed: false,
  execution: "not_attempted",
};

Deno.test("#229 pending acceptance escalates to manual reconciliation and remains denied", () => {
  const result = decideRefundSubmissionDispatchDenialManualReconciliation(
    pendingAcceptance229,
  );
  assertEquals(result, requiredManualReconciliation);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged accepted, verified, closed, released or retryable decisions cannot bypass review", () => {
  const forged = [
    { accepted: true, receiptVerified: true, operatorAuthorityAuthenticated: true },
    { decision: "accepted", acceptanceAllowed: true, dispatchAllowed: true },
    { decision: "closed", closureAllowed: true, releaseAllowed: true },
    { decision: "retry", retryAllowed: true, automaticReconciliationAllowed: true },
    { decision: "manual_reconciliation_required", reviewRequired: false, reviewer: "system" },
  ];
  for (const value of forged) {
    assertEquals(
      decideRefundSubmissionDispatchDenialManualReconciliation(value),
      requiredManualReconciliation,
    );
  }
});

Deno.test("null, undefined and malformed acceptance values still require manual reconciliation", () => {
  const malformed = [
    null, undefined, 0, 1, true, false, "", "accepted", Symbol("bad"), 1n, [], () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionDispatchDenialManualReconciliation(value),
      requiredManualReconciliation,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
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
      decideRefundSubmissionDispatchDenialManualReconciliation(value),
      requiredManualReconciliation,
    );
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
