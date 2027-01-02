// FIN-03 offline operator/provider response replay-consumption gate.
//
// #238 leaves provider replay/idempotency unchecked and #239 leaves receipt
// acceptance pending. This next boundary makes the missing one-time nonce /
// replay consumption prerequisite explicit without trusting caller assertions
// or pretending a durable replay store exists.
export type RefundSubmissionManualReconciliationReplayConsumptionDecision = Readonly<{
  replayConsumptionDecision: "manual_reconciliation_response_replay_consumption_pending";
  operatorAuthorizationTrust: "unverified";
  providerResponseTrust: "unverified";
  receiptAcceptanceTrust: "unverified";
  challengeBinding: "not_verified";
  nonceFreshness: "not_established";
  replayLookup: "not_performed";
  nonceConsumption: "not_persisted";
  replayClaimTrust: "untrusted";
  responseReplayRejected: false;
  nonceConsumptionAllowed: false;
  durableReplayWriteAllowed: false;
  operatorResponseAccepted: false;
  providerResponseAccepted: false;
  receiptAccepted: false;
  evidenceFetchAllowed: false;
  evidencePersistenceAllowed: false;
  queueingAllowed: false;
  notificationAllowed: false;
  dispatchAllowed: false;
  providerCallAllowed: false;
  refundSuccessAllowed: false;
  journalWriteAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "authoritative_challenge_binding_freshness_and_durable_replay_consumption_not_verified";
}>;

/**
 * Compose the #237 authorization, #238 provider provenance/replay, #239
 * receipt-acceptance decisions, challenge/nonce material, and purported
 * durable replay evidence as opaque prerequisites. Caller-supplied "fresh",
 * "unique", "consumed", "replay rejected", timestamps, nonce IDs, or durable
 * markers cannot prove challenge binding, freshness, or one-time consumption.
 *
 * This pure offline decision performs no property access, clock read, storage
 * access, nonce consumption, I/O, provider call, or state mutation. There is
 * deliberately no positive path until an authoritative replay store exists.
 */
export function decideRefundSubmissionManualReconciliationReplayConsumption(
  _operatorResponseAuthorizationDecision: unknown,
  _providerResponseProvenanceReplayDecision: unknown,
  _receiptAcceptanceDecision: unknown,
  _challengeAndNonce: unknown,
  _durableReplayConsumptionEvidence: unknown,
): RefundSubmissionManualReconciliationReplayConsumptionDecision {
  return Object.freeze({
    replayConsumptionDecision: "manual_reconciliation_response_replay_consumption_pending",
    operatorAuthorizationTrust: "unverified",
    providerResponseTrust: "unverified",
    receiptAcceptanceTrust: "unverified",
    challengeBinding: "not_verified",
    nonceFreshness: "not_established",
    replayLookup: "not_performed",
    nonceConsumption: "not_persisted",
    replayClaimTrust: "untrusted",
    responseReplayRejected: false,
    nonceConsumptionAllowed: false,
    durableReplayWriteAllowed: false,
    operatorResponseAccepted: false,
    providerResponseAccepted: false,
    receiptAccepted: false,
    evidenceFetchAllowed: false,
    evidencePersistenceAllowed: false,
    queueingAllowed: false,
    notificationAllowed: false,
    dispatchAllowed: false,
    providerCallAllowed: false,
    refundSuccessAllowed: false,
    journalWriteAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "authoritative_challenge_binding_freshness_and_durable_replay_consumption_not_verified",
  });
}
