// FIN-03 offline operator-attestation request envelope.
//
// The #222 evidence packet is opaque and untrusted. Its shape cannot prove
// identity, authority, provenance, or evidence completeness. Until an
// authenticated attestation workflow exists, this envelope stays pending.
export type RefundOperatorAttestationRequest = Readonly<{
  request: "refund_operator_attestation_request_pending";
  sourceEvidencePacketTrust: "untrusted";
  attestationStatus: "pending_authorized_human_operator";
  attestor: "authorized_human_operator";
  evidenceCompleteness: "not_established";
  verified: false;
  attestationAllowed: false;
  assignmentAllowed: false;
  acceptanceAllowed: false;
  closureAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "operator_attestation_not_authorized";
}>;

/**
 * Return a fixed pending request regardless of the supplied #222 packet.
 * The packet is intentionally never inspected: property access, enumeration,
 * or prototype checks could invoke hostile getters/Proxy traps and cannot
 * authenticate its origin. No attestation or workflow action is performed.
 */
export function createRefundOperatorAttestationRequest(
  _evidencePacket: unknown,
): RefundOperatorAttestationRequest {
  return Object.freeze({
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
  });
}
