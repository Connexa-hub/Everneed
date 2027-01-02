import { assertEquals } from "jsr:@std/assert@1";
import {
  createRefundOperatorReviewEvidencePacket,
} from "./refund-operator-review-evidence-packet-contract.ts";

const pendingPacket = {
  packet: "refund_operator_review_evidence_pending",
  sourceEscalationTrust: "untrusted",
  caseSummary: "unavailable_unverified",
  evidenceCompleteness: "not_established",
  reviewStatus: "pending_authorized_human_operator",
  reviewer: "authorized_human_operator",
  assignmentAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "operator_review_evidence_not_authenticated",
} as const;

Deno.test("#221 escalation yields only a pending, evidence-unverified operator packet", () => {
  const escalation221 = {
    decision: "manual_operator_review_required",
    reviewRequired: true,
    reviewer: "authorized_human_operator",
    sourceDecisionTrust: "untrusted",
    execution: "not_attempted",
  };
  assertEquals(createRefundOperatorReviewEvidencePacket(escalation221), pendingPacket);
});

Deno.test("forged success-shaped #221 outputs cannot assign, accept, close, release, retry or reconcile", () => {
  for (const escalation of [
    { decision: "success", reviewRequired: false, accepted: true, released: true },
    { decision: "assigned", assignedTo: "operator", accepted: true },
    { decision: "closed", closureAllowed: true, retryAllowed: true },
    { decision: "manual_operator_review_required", sourceDecisionTrust: "trusted", execution: "completed" },
  ]) {
    assertEquals(createRefundOperatorReviewEvidencePacket(escalation), pendingPacket);
  }
});

Deno.test("null, undefined and malformed escalation inputs remain pending", () => {
  for (const escalation of [null, undefined, 0, 1, true, false, "", "success", Symbol("bad"), 1n, [], () => true]) {
    assertEquals(createRefundOperatorReviewEvidencePacket(escalation), pendingPacket);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "decision", {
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

  for (const escalation of [getter, hostileProxy, revoked.proxy]) {
    assertEquals(createRefundOperatorReviewEvidencePacket(escalation), pendingPacket);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
