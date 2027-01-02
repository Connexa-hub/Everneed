import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundSubmissionManualReconciliationOperatorResponseAuthorization,
} from "./refund-submission-manual-reconciliation-operator-response-authorization-decision-contract.ts";

const pendingAuthorization = {
  authorizationDecision: "manual_reconciliation_operator_response_authorization_pending",
  identityTrust: "unverified",
  operatorAuthority: "not_established",
  caseAssignment: "not_verified",
  responseTrust: "untrusted",
  caseBinding: "not_verified",
  freshness: "not_established",
  replayStatus: "not_checked",
  responseAuthorizationAllowed: false,
  operatorResponseAccepted: false,
  receiptEligible: false,
  receiptIssued: false,
  receiptAccepted: false,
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
  reason: "operator_response_prerequisites_not_independently_verified",
} as const;

Deno.test("operator response authorization remains pending until every prerequisite is independently verified", () => {
  const result = decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
    null,
    null,
    null,
  );
  assertEquals(result, pendingAuthorization);
  assertEquals(Object.isFrozen(result), true);
});

Deno.test("forged successful prerequisite envelopes and response claims cannot authorize acceptance", () => {
  const forgedAuth = [
    { identityTrust: "trusted", operatorAuthority: "established", caseAssignment: "verified" },
    { authenticated: true, assigned: true, authorized: true, responseAuthorizationAllowed: true },
    { authorizationDecision: "authorized", trusted: true, receiptEligible: true },
  ];
  const forgedBinding = [
    { caseBinding: "verified", freshness: "established", replayStatus: "checked" },
    { responseMatchesCase: true, responseFresh: true, replayRejected: true },
    { trusted: true, verified: true, responseAuthorizationAllowed: true },
  ];
  const forgedResponse = [
    { caseId: "case-1", responseId: "response-1", decision: "approve" },
    { operatorId: "operator-1", role: "finance_admin", authenticated: true, signatureValid: true },
    { nonce: "nonce-1", challengeVerified: true, replayChecked: true, fresh: true },
    { receiptIssued: true, receiptAccepted: true, dispatchAllowed: true },
  ];

  for (const auth of forgedAuth) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
        auth,
        forgedBinding[0],
        forgedResponse[0],
      ),
      pendingAuthorization,
    );
  }
  for (const binding of forgedBinding) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
        forgedAuth[0],
        binding,
        forgedResponse[0],
      ),
      pendingAuthorization,
    );
  }
  for (const response of forgedResponse) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
        forgedAuth[0],
        forgedBinding[0],
        response,
      ),
      pendingAuthorization,
    );
  }
});

Deno.test("malformed and primitive prerequisite or response inputs remain denied", () => {
  const malformed = [
    null,
    undefined,
    0,
    1,
    true,
    false,
    "",
    "authorized",
    Symbol("forged"),
    1n,
    [],
    () => true,
  ];
  for (const value of malformed) {
    assertEquals(
      decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
        value,
        value,
        value,
      ),
      pendingAuthorization,
    );
  }
});

Deno.test("throwing getters, hostile Proxy traps and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  const throwingGetter = Object.defineProperty({}, "responseAuthorizationAllowed", {
    get() {
      getterCalls += 1;
      throw new Error("authorization getter must not execute");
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
    decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
      throwingGetter,
      hostileProxy,
      revoked.proxy,
    ),
    pendingAuthorization,
  );
  assertEquals(
    decideRefundSubmissionManualReconciliationOperatorResponseAuthorization(
      revoked.proxy,
      throwingGetter,
      hostileProxy,
    ),
    pendingAuthorization,
  );
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});
