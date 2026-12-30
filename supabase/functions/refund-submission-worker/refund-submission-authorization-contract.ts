// FIN-03 offline refund-submission authorization gate.
//
// #225's operator-attestation acceptance decision and any allocation
// eligibility result remain opaque/untrusted inputs. This repository has no
// verified authority to authorize provider submission, so this boundary can
// only return a frozen pending denial.
export type RefundSubmissionAuthorizationDecision = Readonly<{
  decision: "refund_submission_authorization_pending";
  attestationAcceptanceTrust: "untrusted";
  allocationEligibilityTrust: "untrusted";
  authorizationStatus: "pending_independent_authority";
  authorized: false;
  submissionAllowed: false;
  providerCallAllowed: false;
  releaseAllowed: false;
  retryAllowed: false;
  closureAllowed: false;
  automaticReconciliationAllowed: false;
  execution: "not_attempted";
  reason: "refund_submission_authority_not_established";
}>;

/**
 * Always deny submission authorization. Neither the #225 acceptance output
 * nor allocation eligibility is inspected, enumerated, coerced, or property
 * read: caller-controlled shapes cannot establish authority, and property
 * access can invoke hostile getters or Proxy traps. No provider or worker
 * action occurs.
 */
export function decideRefundSubmissionAuthorization(
  _operatorAttestationAcceptance: unknown,
  _allocationEligibility: unknown,
): RefundSubmissionAuthorizationDecision {
  return Object.freeze({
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
  });
}
