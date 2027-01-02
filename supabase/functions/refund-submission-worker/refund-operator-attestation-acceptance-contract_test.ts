import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundOperatorAttestationAcceptance,
} from "./refund-operator-attestation-acceptance-contract.ts";

const pending = {
  decision: "refund_operator_attestation_acceptance_pending",
  sourceReceiptTrust: "untrusted",
  purportedAcceptanceTrust: "untrusted",
  acceptanceStatus: "pending_authenticated_operator_authority",
  operatorIdentity: "not_authenticated",
  attestation: "not_established",
  accepted: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "operator_attestation_acceptance_not_authorized",
} as const;

const receipt224 = {
  receipt: "refund_operator_attestation_receipt_pending",
  verificationStatus: "pending_authenticated_verification",
  verified: false,
  attested: false,
  acceptanceAllowed: false,
  execution: "not_attempted",
};

Deno.test("#224 receipt and purported operator acceptance remain pending and frozen", () => {
  const purportedAcceptance = {
    operatorIdentity: "authorized",
    authenticated: true,
    attested: true,
    accepted: true,
    acceptanceAllowed: true,
    releaseAllowed: true,
  };
  const result = decideRefundOperatorAttestationAcceptance(receipt224, purportedAcceptance);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged success-shaped receipts and acceptance instructions cannot authorize", () => {
  const forged = [
    { verified: true, attested: true, accepted: true, acceptanceAllowed: true },
    { operatorIdentity: "authorized", authenticated: true, acceptanceStatus: "approved" },
    { accepted: true, closureAllowed: true, releaseAllowed: true, retryAllowed: true },
    { receipt: "verified", evidenceCompleteness: "complete", automaticReconciliationAllowed: true },
  ];
  for (const value of forged) {
    assertEquals(decideRefundOperatorAttestationAcceptance(value, value), pending);
    assertEquals(decideRefundOperatorAttestationAcceptance(receipt224, value), pending);
    assertEquals(decideRefundOperatorAttestationAcceptance(value, receipt224), pending);
  }
});

Deno.test("null, undefined and malformed receipt/acceptance values remain denied", () => {
  const malformed = [null, undefined, 0, 1, true, false, "", "accepted", Symbol("bad"), 1n, [], () => true];
  for (const value of malformed) {
    assertEquals(decideRefundOperatorAttestationAcceptance(value, receipt224), pending);
    assertEquals(decideRefundOperatorAttestationAcceptance(receipt224, value), pending);
    assertEquals(decideRefundOperatorAttestationAcceptance(value, value), pending);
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
    assertEquals(decideRefundOperatorAttestationAcceptance(value, receipt224), pending);
    assertEquals(decideRefundOperatorAttestationAcceptance(receipt224, value), pending);
    assertEquals(decideRefundOperatorAttestationAcceptance(value, value), pending);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
