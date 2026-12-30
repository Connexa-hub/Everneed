// FIN-03 offline refund-submission dispatch-denial receipt verification gate.
//
// #227's denial decision and any purported receipt remain opaque and
// untrusted. There is no authenticated durable receipt source in this slice,
// so the absence of a dispatch cannot be independently verified.
export type RefundSubmissionDispatchDenialReceiptVerification = Readonly<{
  receipt: "refund_submission_dispatch_denial_receipt_pending";
  sourceDenialTrust: "untrusted";
  purportedReceiptTrust: "untrusted";
  verificationStatus: "pending_authenticated_receipt";
  denialVerified: false;
  dispatchDenialVerified: false;
  submissionOccurrenceEstablished: false;
  dispatchAllowed: false;
  providerCallAllowed: false;
  receiptPersisted: false;
  retryAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "dispatch_denial_receipt_not_authenticated";
}>;

/**
 * Keep purported denial and receipt evidence opaque. Inspecting caller-owned
 * values could execute hostile getters/Proxy traps and cannot prove a durable
 * receipt or the absence of a provider dispatch. Always return a frozen,
 * pending denial; do not persist, reconcile, retry, close, or dispatch.
 */
export function verifyRefundSubmissionDispatchDenialReceipt(
  _dispatchDenial: unknown,
  _purportedReceipt: unknown,
): RefundSubmissionDispatchDenialReceiptVerification {
  return Object.freeze({
    receipt: "refund_submission_dispatch_denial_receipt_pending",
    sourceDenialTrust: "untrusted",
    purportedReceiptTrust: "untrusted",
    verificationStatus: "pending_authenticated_receipt",
    denialVerified: false,
    dispatchDenialVerified: false,
    submissionOccurrenceEstablished: false,
    dispatchAllowed: false,
    providerCallAllowed: false,
    receiptPersisted: false,
    retryAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "dispatch_denial_receipt_not_authenticated",
  });
}
