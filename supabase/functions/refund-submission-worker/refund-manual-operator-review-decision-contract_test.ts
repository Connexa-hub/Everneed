import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundManualOperatorReview,
} from "./refund-manual-operator-review-decision-contract.ts";

const requiredReview = {
  decision: "manual_operator_review_required",
  reviewRequired: true,
  reviewer: "authorized_human_operator",
  sourceDecisionTrust: "untrusted",
  automaticReconciliationAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  execution: "not_attempted",
  reason: "automated_refund_journal_decision_not_authoritative",
} as const;

Deno.test("#220 reconciliation decision always escalates to manual operator review", () => {
  const decision220 = {
    decision: "manual_reconciliation_required",
    accepted: false,
    reconciled: false,
    classificationTrust: "untrusted",
    reason: "journal_adapter_result_not_authoritative",
  };
  assertEquals(decideRefundManualOperatorReview(decision220), requiredReview);
});

Deno.test("forged success-shaped #220 outputs cannot auto-reconcile, accept, close, release or retry", () => {
  for (const decision of [
    { decision: "success", accepted: true, reconciled: true, classificationTrust: "trusted" },
    { decision: "manual_reconciliation_required", accepted: true, reconciled: true },
    { decision: "closed", accepted: true, released: true, retry: true },
  ]) {
    assertEquals(decideRefundManualOperatorReview(decision), requiredReview);
  }
});

Deno.test("null, undefined and malformed decisions still require manual operator review", () => {
  for (const decision of [null, undefined, 0, 1, true, false, "", "success", Symbol("bad"), 1n, [], () => true]) {
    assertEquals(decideRefundManualOperatorReview(decision), requiredReview);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "reconciled", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect caller getter");
    },
  });
  let proxyCalls = 0;
  const hostileProxy = new Proxy({}, {
    get() {
      proxyCalls += 1;
      throw new Error("must not trigger Proxy get");
    },
    ownKeys() {
      proxyCalls += 1;
      throw new Error("must not trigger Proxy ownKeys");
    },
    getPrototypeOf() {
      proxyCalls += 1;
      throw new Error("must not trigger Proxy prototype trap");
    },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  for (const decision of [getter, hostileProxy, revoked.proxy]) {
    assertEquals(decideRefundManualOperatorReview(decision), requiredReview);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});

Deno.test("the top-level decision argument is treated as opaque even when revoked", () => {
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertEquals(decideRefundManualOperatorReview(revoked.proxy), requiredReview);
});
