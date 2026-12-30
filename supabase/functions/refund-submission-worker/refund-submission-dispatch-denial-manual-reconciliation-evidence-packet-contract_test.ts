import { assertEquals } from "jsr:@std/assert@1";
import {
  createRefundSubmissionDispatchDenialManualReconciliationEvidencePacket,
} from "./refund-submission-dispatch-denial-manual-reconciliation-evidence-packet-contract.ts";

const pendingPacket = {
  packet: "refund_submission_dispatch_denial_manual_reconciliation_evidence_pending",
  sourceDecisionTrust: "untrusted",
  caseSummary: "unavailable_unverified",
  evidenceCompleteness: "not_established",
  reviewStatus: "pending_authorized_human_operator",
  reviewer: "authorized_human_operator",
  assignmentAllowed: false,
  evidenceFetchAllowed: false,
  evidencePersistenceAllowed: false,
  queueingAllowed: false,
  notificationAllowed: false,
  dispatchAllowed: false,
  providerCallAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "manual_reconciliation_evidence_not_authenticated",
} as const;

const manualReconciliation230 = {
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
};

Deno.test("#230 manual-reconciliation decision yields only a pending unverified evidence packet", () => {
  const result = createRefundSubmissionDispatchDenialManualReconciliationEvidencePacket(
    manualReconciliation230,
  );
  assertEquals(result, pendingPacket);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged assignment, evidence, acceptance, closure, release, retry and reconciliation cannot authorize action", () => {
  const forged = [
    { assigned: true, assignmentAllowed: true, evidenceComplete: true },
    { decision: "evidence_verified", evidenceFetchAllowed: true, evidencePersistenceAllowed: true },
    { decision: "accepted", acceptanceAllowed: true, dispatchAllowed: true, providerCallAllowed: true },
    { decision: "closed", closureAllowed: true, releaseAllowed: true },
    { decision: "retry", retryAllowed: true, automaticReconciliationAllowed: true },
    { decision: "manual_reconciliation_required", reviewRequired: false, reviewer: "system" },
  ];
  for (const value of forged) {
    assertEquals(
      createRefundSubmissionDispatchDenialManualReconciliationEvidencePacket(value),
      pendingPacket,
    );
  }
});

Deno.test("null, undefined and malformed decisions remain pending and deny every action", () => {
  const malformed = [
    null, undefined, 0, 1, true, false, "", "accepted", Symbol("bad"), 1n, [], () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      createRefundSubmissionDispatchDenialManualReconciliationEvidencePacket(value),
      pendingPacket,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "decision", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect caller decision getter");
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
      createRefundSubmissionDispatchDenialManualReconciliationEvidencePacket(value),
      pendingPacket,
    );
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
