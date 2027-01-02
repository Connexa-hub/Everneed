// FIN-03 offline refund journal-reconciliation decision boundary.
//
// This is deliberately not a journal reader, writer, or accounting policy.
// The private finance journal tables have no trusted refund-journal evidence
// adapter in this worker. Therefore a shaped/caller-supplied journal object can
// never authorize reconciliation; this contract remains deny-all until a
// separately reviewed runtime-authenticated read adapter exists.
import {
  isTrustedRefundAllocationDecision,
} from "./refund-allocation-decision-contract.ts";

export type RefundJournalReconciliationDecision =
  | { reconciled: false; reason:
      | "invalid_input"
      | "journal_entries_missing"
      | "journal_entries_malformed"
      | "journal_entry_missing"
      | "journal_entry_duplicate"
      | "journal_entries_ambiguous"
      | "allocation_decision_untrusted"
      | "journal_evidence_untrusted";
    };

type RefundJournalReconciliationInput = {
  allocationDecision: unknown;
  journalCandidates: unknown;
};

/**
 * Readiness decision only. No persistence, posting, reversal, confirmation,
 * allocation, worker wiring, or provider interaction is performed.
 *
 * Candidate cardinality is classified for diagnostics, but even a single
 * well-shaped caller-supplied row is not trusted: there is no runtime-issued
 * journal evidence capability until a reviewed private-journal adapter exists.
 */
export function decideRefundJournalReconciliation(
  input: RefundJournalReconciliationInput | null | undefined | unknown,
): RefundJournalReconciliationDecision {
  try {
    if (input === null || typeof input !== "object" || Array.isArray(input)) {
      return { reconciled: false, reason: "invalid_input" };
    }
    const value = input as RefundJournalReconciliationInput;
    const candidates = value.journalCandidates;
    if (candidates === undefined || candidates === null) {
      return { reconciled: false, reason: "journal_entries_missing" };
    }
    if (!Array.isArray(candidates)) {
      return { reconciled: false, reason: "journal_entries_malformed" };
    }
    if (candidates.length === 0) {
      return { reconciled: false, reason: "journal_entry_missing" };
    }
    if (candidates.some((candidate) =>
      candidate === null || typeof candidate !== "object" || Array.isArray(candidate)
    )) {
      return { reconciled: false, reason: "journal_entries_malformed" };
    }
    if (candidates.length > 1) {
      const ids = candidates.map((candidate) =>
        (candidate as Record<string, unknown>).id
      );
      const allSameId = ids[0] !== undefined && ids.every((id) => id === ids[0]);
      return {
        reconciled: false,
        reason: allSameId ? "journal_entry_duplicate" : "journal_entries_ambiguous",
      };
    }
    if (!isTrustedRefundAllocationDecision(value.allocationDecision)) {
      return { reconciled: false, reason: "allocation_decision_untrusted" };
    }
    return { reconciled: false, reason: "journal_evidence_untrusted" };
  } catch {
    // Hostile getters, revoked proxies and proxy traps are malformed input.
    return { reconciled: false, reason: "invalid_input" };
  }
}
