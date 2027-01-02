// FIN-03 offline journal-adapter reconciliation-decision envelope.
//
// This downstream boundary consumes only the #219 classification as opaque,
// untrusted input. It deliberately does not inspect the classification,
// invocation, execution result, or any nested caller-controlled property.
// #219's "not_attempted" marker is a forgeable shape, not a capability.
// Therefore this contract has no positive/accepted/reconciled outcome.
export type RefundJournalAdapterReconciliationDecision = Readonly<{
  accepted: false;
  reconciled: false;
  decision: "manual_reconciliation_required";
  classificationTrust: "untrusted";
  reason: "journal_adapter_result_not_authoritative";
}>;

/**
 * Produce a fixed denial decision from an opaque #219 classification.
 *
 * The argument is intentionally not structurally validated: shape checks
 * cannot authenticate a caller-created object, and property access could
 * execute hostile getters or Proxy traps. No input property is read. The
 * result is always a fixed denial; no execution, journal access, persistence,
 * provider interaction, or money movement occurs.
 */
export function decideRefundJournalAdapterReconciliation(
  _classification: unknown,
): RefundJournalAdapterReconciliationDecision {
  return Object.freeze({
    accepted: false,
    reconciled: false,
    decision: "manual_reconciliation_required",
    classificationTrust: "untrusted",
    reason: "journal_adapter_result_not_authoritative",
  });
}
