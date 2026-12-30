import { assertEquals } from "jsr:@std/assert@1";
import {
  createRefundOperatorAttestationRequest,
} from "./refund-operator-attestation-request-contract.ts";

const pendingRequest = {
  request: "refund_operator_attestation_request_pending",
  sourceEvidencePacketTrust: "untrusted",
  attestationStatus: "pending_authorized_human_operator",
  attestor: "authorized_human_operator",
  evidenceCompleteness: "not_established",
  verified: false,
  attestationAllowed: false,
  assignmentAllowed: false,
  acceptanceAllowed: false,
  closureAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "operator_attestation_not_authorized",
} as const;

Deno.test("#222 evidence packet yields only a frozen pending human-attestation request", () => {
  const evidencePacket222 = {
    packet: "refund_operator_review_evidence_pending",
    sourceEscalationTrust: "untrusted",
    caseSummary: "unavailable_unverified",
    evidenceCompleteness: "not_established",
    reviewStatus: "pending_authorized_human_operator",
    execution: "not_attempted",
  };
  const request = createRefundOperatorAttestationRequest(evidencePacket222);
  assertEquals(request, pendingRequest);
  assertEquals(Object.isFrozen(request), true);
});

Deno.test("forged success-shaped evidence packets cannot attest or authorize workflow actions", () => {
  for (const packet of [
    { request: "attested", verified: true, attestationAllowed: true },
    { attestationStatus: "approved", attestor: "admin", evidenceCompleteness: "complete" },
    { packet: "refund_operator_review_evidence_pending", reviewStatus: "accepted", releaseAllowed: true },
    { packet: "refund_operator_review_evidence_pending", verified: true, automaticReconciliationAllowed: true },
  ]) {
    assertEquals(createRefundOperatorAttestationRequest(packet), pendingRequest);
  }
});

Deno.test("null, undefined and malformed evidence packets remain pending", () => {
  for (const packet of [null, undefined, 0, 1, true, false, "", "attested", Symbol("bad"), 1n, [], () => true]) {
    assertEquals(createRefundOperatorAttestationRequest(packet), pendingRequest);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "verified", {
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

  for (const packet of [getter, hostileProxy, revoked.proxy]) {
    assertEquals(createRefundOperatorAttestationRequest(packet), pendingRequest);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
