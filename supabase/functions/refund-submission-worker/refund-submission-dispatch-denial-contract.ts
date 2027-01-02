// FIN-03 offline refund-submission dispatch-denial decision boundary.
//
// #226's authorization output remains opaque and untrusted. This worker has
// no independently authorized dispatch capability, so the only valid result
// in this slice is a frozen denial with execution explicitly not attempted.
export type RefundSubmissionDispatchDenialDecision = Readonly<{
  decision: "refund_submission_dispatch_denied";
  authorizationTrust: "untrusted";
  dispatchStatus: "not_dispatched";
  dispatchAllowed: false;
  providerCallAllowed: false;
  submissionAttempted: false;
  receiptPersisted: false;
  execution: "not_attempted";
  reason: "submission_authorization_not_established";
}>;

/**
 * Deny dispatch without inspecting #226's authorization result.
 *
 * The argument is deliberately opaque: caller-shaped authorization fields,
 * getters, Proxies, and forged capability-like objects cannot establish
 * permission. This is a pure decision envelope, not a persisted receipt and
 * not an invocation of a queue, worker, or provider.
 */
export function decideRefundSubmissionDispatchDenial(
  _submissionAuthorization: unknown,
): RefundSubmissionDispatchDenialDecision {
  return Object.freeze({
    decision: "refund_submission_dispatch_denied",
    authorizationTrust: "untrusted",
    dispatchStatus: "not_dispatched",
    dispatchAllowed: false,
    providerCallAllowed: false,
    submissionAttempted: false,
    receiptPersisted: false,
    execution: "not_attempted",
    reason: "submission_authorization_not_established",
  });
}
