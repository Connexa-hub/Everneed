// FIN-03 offline operator-attestation receipt verification gate.
//
// The #223 request and any purported human response are opaque, untrusted
// values. This boundary has no authenticated operator identity or evidence
// verifier, so it cannot accept or verify an attestation.
export type RefundOperatorAttestationReceiptVerification = Readonly<{
  receipt: "refund_operator_attestation_receipt_pending";
  sourceRequestTrust: "untrusted";
  purportedResponseTrust: "untrusted";
  verificationStatus: "pending_authenticated_verification";
  operatorIdentity: "not_authenticated";
  attestation: "not_established";
  evidenceCompleteness: "not_established";
  verified: false;
  attested: false;
  attestationAllowed: false;
  assignmentAllowed: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "operator_attestation_receipt_not_authenticated";
}>;

/**
 * Return a fixed pending verification result. Neither argument is inspected:
 * property reads, enumeration, prototype checks, or coercion could execute
 * hostile getters/Proxy traps and cannot authenticate a human operator.
 * No attestation is accepted or verified and no workflow action is performed.
 */
export function verifyRefundOperatorAttestationReceipt(
  _attestationRequest: unknown,
  _purportedOperatorResponse: unknown,
): RefundOperatorAttestationReceiptVerification {
  return Object.freeze({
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
  });
}
