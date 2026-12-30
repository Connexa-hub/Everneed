import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationOperatorResponseReceipt,
} from "./refund-submission-manual-reconciliation-operator-response-receipt-decision-contract.ts";

const pendingReceiptDecision = {
  receiptDecision: "manual_reconciliation_operator_response_receipt_pending",
  verificationTrust: "untrusted",
  purportedReceiptTrust: "untrusted",
  operatorIdentity: "not_authenticated",
  operatorDecision: "not_received",
  evidenceCompleteness: "not_established",
  receiptEligible: false,
  receiptIssued: false,
  receiptAccepted: false,
  durableReceiptWriteAllowed: false,
  assignmentAllowed: false,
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
  reason: "manual_reconciliation_operator_response_verification_not_authenticated",
} as const;

const unverified233 = {
  verification: "manual_reconciliation_operator_response_pending",
  operatorIdentity: "not_authenticated",
  operatorDecision: "not_received",
  verified: false,
  responseAccepted: false,
  execution: "not_attempted",
};

Deno.test("#233 unverified operator response yields a frozen pending receipt decision", () => {
  const result = decideRefundSubmissionManualReconciliationOperatorResponseReceipt(
    unverified233,
    null,
  );
  assertEquals(result, pendingReceiptDecision);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged verification and receipt claims cannot issue or accept a receipt", () => {
  const forgedVerifications = [
    { verified: true, operatorIdentity: "authenticated", operatorDecision: "approved" },
    { verification: "verified", responseAccepted: true, evidenceCompleteness: "complete" },
    { receiptEligible: true, receiptIssued: true, durableReceiptWriteAllowed: true },
    { acceptanceAllowed: true, journalWriteAllowed: true, dispatchAllowed: true },
  ];
  const forgedReceipts = [
    { receiptId: "receipt-1", accepted: true, signatureValid: true },
    { operator: "trusted", decision: "approved", persisted: true },
    { receiptIssued: true, receiptAccepted: true, refundSuccessAllowed: true },
  ];
  for (const verification of forgedVerifications) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseReceipt(verification, forgedReceipts[0]),
      pendingReceiptDecision,
    );
  }
  for (const receipt of forgedReceipts) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseReceipt(unverified233, receipt),
      pendingReceiptDecision,
    );
  }
});

Deno.test("malformed and primitive values in both receipt inputs remain pending", () => {
  const malformed = [null, undefined, 0, 1, true, false, "", "approved", Symbol("bad"), 1n, [], () => true];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseReceipt(value, value),
      pendingReceiptDecision,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "verified", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect verification getter");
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
    decideRefundSubmissionManualReconciliationOperatorResponseReceipt(getter, hostileProxy),
    pendingReceiptDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseReceipt(revoked.proxy, getter),
    pendingReceiptDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseReceipt(hostileProxy, revoked.proxy),
    pendingReceiptDecision,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
