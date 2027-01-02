// FIN-03 offline dispatch-denial receipt acceptance gate.
//
// #228's receipt-verification result and any purported acceptance instruction
// remain opaque and untrusted. No authenticated durable receipt or authorized
// acceptance authority exists in this offline slice, so acceptance stays denied.
export type RefundSubmissionDispatchDenialReceiptAcceptance = Readonly<{
  decision: "refund_submission_dispatch_denial_receipt_acceptance_pending";
  sourceVerificationTrust: "untrusted";
  purportedAcceptanceTrust: "untrusted";
  acceptanceStatus: "pending_authenticated_receipt_and_authority";
  receiptVerified: false;
  operatorAuthorityAuthenticated: false;
  accepted: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "dispatch_denial_receipt_acceptance_not_authorized";
}>;

/**
 * Keep #228 verification and purported acceptance inputs opaque. A
 * caller-controlled success-shaped object cannot establish a durable receipt
 * or authorized operator. Never inspect getters/Proxies or trigger workflow
 * actions; return a fixed frozen pending denial.
 */
export function decideRefundSubmissionDispatchDenialReceiptAcceptance(
  _receiptVerification: unknown,
  _purportedAcceptance: unknown,
): RefundSubmissionDispatchDenialReceiptAcceptance {
  return Object.freeze({
    decision: "refund_submission_dispatch_denial_receipt_acceptance_pending",
    sourceVerificationTrust: "untrusted",
    purportedAcceptanceTrust: "untrusted",
    acceptanceStatus: "pending_authenticated_receipt_and_authority",
    receiptVerified: false,
    operatorAuthorityAuthenticated: false,
    accepted: false,
    acceptanceAllowed: false,
    closureAllowed: false,
    releaseAllowed: false,
    retryAllowed: false,
    automaticReconciliationAllowed: false,
    execution: "not_attempted",
    reason: "dispatch_denial_receipt_acceptance_not_authorized",
  });
}
