// FIN-03 offline journal-adapter invocation/result envelope boundary.
//
// This is a denial-only contract. It deliberately never invokes
// readCandidates(), even if a caller supplies an adapter-shaped object.
// #217's module-private registry remains empty and exposes no registration
// path. All caller-supplied values are explicitly untrusted.
import {
  decideRefundJournalAdapterReadiness,
} from "./refund-journal-adapter-capability-contract.ts";

export type RefundJournalAdapterInvocationEnvelope = Readonly<{
  inputTrust: "untrusted";
  execution: "not_attempted";
  resultTrust: "untrusted";
  result: null;
  reason:
    | "invalid_input"
    | "journal_reconciliation_not_approved"
    | "journal_adapter_unavailable"
    | "journal_adapter_untrusted";
}>;

/**
 * Return a stable, non-throwing denial envelope for a prospective journal
 * adapter invocation. This function does not read correlation, inspect
 * adapter methods, call the adapter, or expose raw caller data in the result.
 *
 * The private capability registry in #217 is empty, so this contract cannot
 * produce an executed result. A future invocation implementation requires a
 * separate reviewed change that supplies a genuine runtime-authenticated
 * capability and a trusted evidence/result issuer.
 */
export function decideRefundJournalAdapterInvocation(
  input: unknown,
): RefundJournalAdapterInvocationEnvelope {
  try {
    if (input === null || input === undefined || typeof input !== "object" ||
        Array.isArray(input)) {
      return {
        inputTrust: "untrusted",
        execution: "not_attempted",
        resultTrust: "untrusted",
        result: null,
        reason: "invalid_input",
      };
    }

    const value = input as {
      reconciliationDecision?: unknown;
      adapter?: unknown;
      correlation?: unknown;
    };
    const readiness = decideRefundJournalAdapterReadiness({
      reconciliationDecision: value.reconciliationDecision,
      adapter: value.adapter,
    });

    return {
      inputTrust: "untrusted",
      execution: "not_attempted",
      resultTrust: "untrusted",
      result: null,
      reason: readiness.reason,
    };
  } catch {
    // Includes hostile top-level/nested getters, revoked proxies and traps.
    return {
      inputTrust: "untrusted",
      execution: "not_attempted",
      resultTrust: "untrusted",
      result: null,
      reason: "invalid_input",
    };
  }
}
