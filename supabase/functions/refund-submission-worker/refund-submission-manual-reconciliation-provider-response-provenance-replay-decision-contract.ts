// FIN-03 offline provider-response provenance, correlation, and replay gate.
//
// Provider response fields, normalized webhook claims, matching correlation
// tuples, operator authorization envelopes, and replay/idempotency assertions
// are not authoritative evidence by themselves. The trusted provider issuer,
// independently verified operator authorization, and durable replay store are
// not available at this boundary. Keep every input opaque and deny by default.

export type RefundSubmissionManualReconciliationProviderResponseProvenanceReplayDecision =
  Readonly<{
    decision: "provider_response_provenance_and_replay_pending";
    providerResponseTrust: "unverified";
    providerProvenance: "not_established";
    providerCorrelation: "not_independently_verified";
    replayStatus: "not_checked";
    idempotencyStatus: "not_established";
    providerResponseBound: false;
    providerResponseAccepted: false;
    operatorResponseAuthorizationAllowed: false;
    replayRejected: false;
    idempotencyClaimTrusted: false;
    receiptEligible: false;
    receiptIssued: false;
    receiptAccepted: false;
    durableReceiptWriteAllowed: false;
    evidenceFetchAllowed: false;
    evidencePersistenceAllowed: false;
    queueingAllowed: false;
    notificationAllowed: false;
    dispatchAllowed: false;
    providerCallAllowed: false;
    refundSuccessAllowed: false;
    journalWriteAllowed: false;
    acceptanceAllowed: false;
    closureAllowed: false;
    releaseAllowed: false;
    retryAllowed: false;
    automaticReconciliationAllowed: false;
    execution: "not_attempted";
    reason: "provider_provenance_correlation_and_replay_not_independently_verified";
  }>;

/**
 * Compose the prerequisites without inspecting caller-controlled objects.
 *
 * A matching provider reference/amount/currency, a normalized webhook claim,
 * a purported #237 authorization decision, or caller-supplied replay flags do
 * not prove provider origin, exact response-to-refund binding, or durable
 * idempotency. Independent issuer verification and authoritative replay
 * storage are required before any future positive decision can be considered.
 *
 * This pure offline boundary performs no clock read, I/O, persistence, or
 * mutation and has no success path.
 */
export function decideRefundSubmissionManualReconciliationProviderResponseProvenanceReplay(
  _operatorResponseAuthorizationDecision: unknown,
  _providerResponseProvenance: unknown,
  _expectedRefundCorrelation: unknown,
  _providerResponseCorrelation: unknown,
  _replayAndIdempotencyEvidence: unknown,
): RefundSubmissionManualReconciliationProviderResponseProvenanceReplayDecision {
  return Object.freeze({
    decision: "provider_response_provenance_and_replay_pending",
    providerResponseTrust: "unverified",
    providerProvenance: "not_established",
    providerCorrelation: "not_independently_verified",
    replayStatus: "not_checked",
    idempotencyStatus: "not_established",
    providerResponseBound: false,
    providerResponseAccepted: false,
    operatorResponseAuthorizationAllowed: false,
    replayRejected: false,
    idempotencyClaimTrusted: false,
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
    reason: "provider_provenance_correlation_and_replay_not_independently_verified",
  });
}
