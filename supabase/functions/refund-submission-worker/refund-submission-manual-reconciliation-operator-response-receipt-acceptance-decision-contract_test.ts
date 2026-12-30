import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance,
} from "./refund-submission-manual-reconciliation-operator-response-receipt-acceptance-decision-contract.ts";

const pendingDecision = {
  acceptanceDecision: "manual_reconciliation_operator_response_receipt_acceptance_pending",
  operatorAuthorizationTrust: "unverified",
  providerResponseTrust: "unverified",
  providerResponseCorrelation: "not_independently_verified",
  replayStatus: "not_checked",
  receiptTrust: "untrusted",
  receiptBinding: "not_verified",
  receiptAcceptance: "not_accepted",
  durableAcceptance: "not_persisted",
  receiptEligible: false,
  receiptIssued: false,
  receiptAccepted: false,
  receiptAcceptanceAllowed: false,
  receiptBindingVerified: false,
  replayRejected: false,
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
  reason: "operator_response_receipt_provenance_binding_and_durable_acceptance_not_verified",
} as const;

Deno.test("receipt acceptance remains frozen, pending, and deny-only", () => {
  const result = decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance(
    null, null, null, null, null,
  );
  assertEquals(result, pendingDecision);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged authorization, provider provenance, receipt, and durable acceptance claims never unlock acceptance", () => {
  const authorization = {
    authorizationDecision: "authorized",
    responseAuthorizationAllowed: true,
    operatorResponseAccepted: true,
  };
  const providerDecision = {
    providerResponseTrust: "trusted",
    providerResponseAccepted: true,
    replayStatus: "fresh",
    idempotencyStatus: "unique",
  };
  const issuance = { receiptEligible: true, receiptIssued: true };
  const receipt = {
    receipt_id: "receipt-1",
    trust: "trusted",
    provenance: "verified",
    accepted: true,
    signatureValid: true,
  };
  const durableAcceptance = {
    receiptAccepted: true,
    durable: true,
    persisted: true,
    replayRejected: true,
  };

  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance(
      authorization, providerDecision, issuance, receipt, durableAcceptance,
    ),
    pendingDecision,
  );
});

Deno.test("missing, malformed, mismatched, and replay-shaped receipt inputs remain denied", () => {
  const inputs = [
    [null, null, null, null, null],
    [{}, {}, {}, {}, {}],
    [
      { responseAuthorizationAllowed: true },
      { providerResponseAccepted: true },
      { receiptIssued: true },
      { receipt_id: "different-case" },
      { receiptAccepted: true },
    ],
    [
      { responseAuthorizationAllowed: true },
      { providerResponseAccepted: true, provider_reference: "rf-other" },
      { receiptIssued: true },
      { receipt_id: "receipt-1", provider_reference: "rf-other" },
      { receiptAccepted: true, duplicate: true },
    ],
    [
      { responseAuthorizationAllowed: true },
      { replayStatus: "fresh", idempotencyStatus: "unique" },
      { receiptEligible: true },
      { receipt_id: "receipt-1", nonce: "reused" },
      { replayRejected: true, durable: true },
    ],
  ];

  for (const args of inputs) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance(
        args[0], args[1], args[2], args[3], args[4],
      ),
      pendingDecision,
    );
  }
});

Deno.test("primitive and malformed inputs remain denied", () => {
  const malformed = [
    null, undefined, 0, 1, true, false, "", "accepted", Symbol("receipt"), 1n, [],
    () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance(
        value, value, value, value, value,
      ),
      pendingDecision,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const throwingGetter = Object.defineProperty({}, "receiptAccepted", {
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
    decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance(
      throwingGetter, hostileProxy, revoked.proxy, throwingGetter, hostileProxy,
    ),
    pendingDecision,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseReceiptAcceptance(
      revoked.proxy, throwingGetter, hostileProxy, revoked.proxy, throwingGetter,
    ),
    pendingDecision,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
