// FIN-03 offline operator-attestation acceptance gate.
//
// #224's receipt-verification output and any purported acceptance instruction
// remain opaque, untrusted inputs. No authenticated operator or attestation
// authority is available, so this boundary can only remain pending and deny.
export type RefundOperatorAttestationAcceptanceDecision = Readonly<{
  decision: "refund_operator_attestation_acceptance_pending";
  sourceReceiptTrust: "untrusted";
  purportedAcceptanceTrust: "untrusted";
  acceptanceStatus: "pending_authenticated_operator_authority";
  operatorIdentity: "not_authenticated";
  attestation: "not_established";
  accepted: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "operator_attestation_acceptance_not_authorized";
}>;

/**
 * Return a fixed frozen denial. Neither the #224 receipt nor a purported
 * acceptance instruction is inspected, enumerated, coerced, or property-read:
 * caller-controlled shapes cannot authenticate authority and hostile getters
 * or Proxy traps must remain inert. No acceptance or workflow action occurs.
 */
export function decideRefundOperatorAttestationAcceptance(
  _receiptVerification: unknown,
  _purportedAcceptance: unknown,
): RefundOperatorAttestationAcceptanceDecision {
  return Object.freeze({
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
  });
}
