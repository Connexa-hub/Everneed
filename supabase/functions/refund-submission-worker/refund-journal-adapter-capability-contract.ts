// FIN-03 offline trusted refund-journal adapter capability boundary.
//
// This module defines the runtime-identity gate for a future private-journal
// read adapter. It does not implement a reader, query journal rows, or expose
// a registration/issuer API. The registry is intentionally empty in this
// change; only reviewed code added inside this module may register a concrete
// runtime-authenticated adapter in a later change.
//
// A caller-supplied object, even one with the expected methods and tags, is
// never a capability. No evidence object or registration token is exported.
import type {
  RefundJournalReconciliationDecision,
} from "./refund-journal-reconciliation-contract.ts";

export type RefundJournalReadAdapterCapability = Readonly<{
  kind: "runtime_authenticated_refund_journal_reader";
  readCandidates: (correlation: unknown) => Promise<unknown>;
}>;

export type RefundJournalAdapterReadinessDecision =
  | {
      available: false;
      reason:
        | "invalid_input"
        | "journal_reconciliation_not_approved"
        | "journal_adapter_unavailable"
        | "journal_adapter_untrusted";
    };

type RefundJournalAdapterReadinessInput = {
  reconciliationDecision: unknown;
  adapter: unknown;
};

// Private runtime-identity registry. There is deliberately no exported mint,
// register, or evidence-construction function. It remains empty until a
// separately reviewed implementation is added within this module.
const registeredRefundJournalAdapters = new WeakSet<object>();

/** Read-only identity check; structural lookalikes can never pass. */
export function isRegisteredRefundJournalReadAdapter(
  value: unknown,
): value is RefundJournalReadAdapterCapability {
  try {
    return value !== null && typeof value === "object" &&
      registeredRefundJournalAdapters.has(value as object);
  } catch {
    return false;
  }
}

/**
 * Offline readiness gate consuming #216's reconciliation decision.
 *
 * This does not invoke the adapter or read journal data. #216 currently
 * returns reconciled:false for every candidate set, and this registry has no
 * registered adapter, so this contract is deny-all by construction.
 */
export function decideRefundJournalAdapterReadiness(
  input: RefundJournalAdapterReadinessInput | null | undefined | unknown,
): RefundJournalAdapterReadinessDecision {
  try {
    if (input === null || typeof input !== "object" || Array.isArray(input)) {
      return { available: false, reason: "invalid_input" };
    }

    const value = input as RefundJournalAdapterReadinessInput;
    const reconciliation = value.reconciliationDecision as
      | RefundJournalReconciliationDecision
      | { reconciled?: unknown }
      | null
      | undefined;

    if (reconciliation === null || reconciliation === undefined ||
        typeof reconciliation !== "object" ||
        reconciliation.reconciled !== true) {
      return {
        available: false,
        reason: "journal_reconciliation_not_approved",
      };
    }

    const adapter = value.adapter;
    if (adapter === null || adapter === undefined) {
      return { available: false, reason: "journal_adapter_unavailable" };
    }
    if (typeof adapter !== "object" || Array.isArray(adapter)) {
      return { available: false, reason: "invalid_input" };
    }
    if (!isRegisteredRefundJournalReadAdapter(adapter)) {
      return { available: false, reason: "journal_adapter_untrusted" };
    }

    // No adapter is registered in this contract-only slice. Keep the
    // impossible-positive branch fail-closed if future code changes the
    // registry without also implementing an audited read path.
    return { available: false, reason: "journal_adapter_unavailable" };
  } catch {
    // Throwing getters, revoked proxies, and proxy traps are malformed input.
    return { available: false, reason: "invalid_input" };
  }
}
