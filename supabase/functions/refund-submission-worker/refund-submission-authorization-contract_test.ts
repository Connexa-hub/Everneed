import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionAuthorization,
} from "./refund-submission-authorization-contract.ts";

const pending = {
  decision: "refund_submission_authorization_pending",
  attestationAcceptanceTrust: "untrusted",
  allocationEligibilityTrust: "untrusted",
  authorizationStatus: "pending_independent_authority",
  authorized: false,
  submissionAllowed: false,
  providerCallAllowed: false,
  releaseAllowed: false,
  retryAllowed: false,
  closureAllowed: false,
  automaticReconciliationAllowed: false,
  execution: "not_attempted",
  reason: "refund_submission_authority_not_established",
} as const;

const acceptance225 = {
  decision: "refund_operator_attestation_acceptance_pending",
  accepted: false,
  acceptanceAllowed: false,
  releaseAllowed: false,
  execution: "not_attempted",
};
const allocation = { eligible: false, reason: "untrusted_or_missing_evidence" };

Deno.test("#225 acceptance and allocation inputs yield frozen pending submission denial", () => {
  const result = decideRefundSubmissionAuthorization(acceptance225, allocation);
  assertEquals(result, pending);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged accepted, eligible and authorized shapes cannot permit submission", () => {
  const forged = [
    { accepted: true, acceptanceAllowed: true, operatorIdentity: "authorized" },
    { eligible: true, limitation: "eligibility_only_not_allocation_or_confirmation" },
    { authorized: true, submissionAllowed: true, providerCallAllowed: true },
    { verified: true, attested: true, accepted: true, releaseAllowed: true },
  ];
  for (const value of forged) {
    assertEquals(decideRefundSubmissionAuthorization(value, value), pending);
    assertEquals(decideRefundSubmissionAuthorization(acceptance225, value), pending);
    assertEquals(decideRefundSubmissionAuthorization(value, allocation), pending);
  }
});

Deno.test("null, undefined and malformed inputs remain denied", () => {
  const malformed = [null, undefined, 0, 1, true, false, "", "authorized", Symbol("bad"), 1n, [], () => true];
  for (const value of malformed) {
    assertEquals(decideRefundSubmissionAuthorization(value, allocation), pending);
    assertEquals(decideRefundSubmissionAuthorization(acceptance225, value), pending);
    assertEquals(decideRefundSubmissionAuthorization(value, value), pending);
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never invoked", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "authorized", {
    get() {
      getterCalls += 1;
      throw new Error("must not inspect authorization getter");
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
    assertEquals(decideRefundSubmissionAuthorization(value, allocation), pending);
    assertEquals(decideRefundSubmissionAuthorization(acceptance225, value), pending);
    assertEquals(decideRefundSubmissionAuthorization(value, value), pending);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
