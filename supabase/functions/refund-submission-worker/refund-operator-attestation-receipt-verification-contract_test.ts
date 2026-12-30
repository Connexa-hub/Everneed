import { assertEquals } from "jsr:@std/assert@1";
import {
  verifyRefundOperatorAttestationReceipt,
} from "./refund-operator-attestation-receipt-verification-contract.ts";

const pending = {
  receipt: "refund_operator_attestation_receipt_pending",
  sourceRequestTrust: "untrusted",
  purportedResponseTrust: "untrusted",
  verificationStatus: "pending_authenticated_verification",
  operatorIdentity: "not_authenticated",
  attestation: "not_established",
  evidenceCompleteness: "not_established",
  verified: false,
  attested: false,
  attestationAllowed: false,
  assignmentAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "operator_attestation_receipt_not_authenticated",
} as const;

const request223 = {
  request: "refund_operator_attestation_request_pending",
  sourceEvidencePacketTrust: "untrusted",
  attestationStatus: "pending_authorized_human_operator",
  verified: false,
  execution: "not_attempted",
};

Deno.test("#223 request plus purported operator response remains pending and frozen", () => {
  const response = {
    operator: "someone",
    attested: true,
    verified: true,
    evidenceCompleteness: "complete",
    releaseAllowed: true,
  };
  const result = verifyRefundOperatorAttestationReceipt(request223, response);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged success-shaped requests and responses cannot verify or authorize", () => {
  const forged = [
    { request: "attested", verified: true, attested: true, attestationAllowed: true },
    { operatorIdentity: "authorized", verificationStatus: "verified", evidenceCompleteness: "complete" },
    { attested: true, acceptanceAllowed: true, releaseAllowed: true, automaticReconciliationAllowed: true },
  ];
  for (const value of forged) {
    assertEquals(verifyRefundOperatorAttestationReceipt(value, value), pending);
    assertEquals(verifyRefundOperatorAttestationReceipt(request223, value), pending);
    assertEquals(verifyRefundOperatorAttestationReceipt(value, request223), pending);
  }
});

Deno.test("null, undefined and malformed request/response values remain pending", () => {
  const malformed = [null, undefined, 0, 1, true, false, "", "verified", Symbol("bad"), 1n, [], () => true];
  for (const value of malformed) {
    assertEquals(verifyRefundOperatorAttestationReceipt(value, request223), pending);
    assertEquals(verifyRefundOperatorAttestationReceipt(request223, value), pending);
    assertEquals(verifyRefundOperatorAttestationReceipt(value, value), pending);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never invoked", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "attested", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect operator response getter");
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

  const hostileValues = [getter, hostileProxy, revoked.proxy];
  for (const value of hostileValues) {
    assertEquals(verifyRefundOperatorAttestationReceipt(value, request223), pending);
    assertEquals(verifyRefundOperatorAttestationReceipt(request223, value), pending);
    assertEquals(verifyRefundOperatorAttestationReceipt(value, value), pending);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
