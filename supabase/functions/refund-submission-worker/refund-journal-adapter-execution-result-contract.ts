// FIN-03 offline journal-adapter execution-result classification boundary.
//
// This is a deny-only classifier. #218's invocation envelope is always
// not_attempted; any separately supplied adapter result is caller-controlled
// and cannot establish execution, journal reconciliation, or success.
// Result fields are deliberately never read, including status/success tags.
export type RefundJournalAdapterExecutionResultDecision = Readonly<{
  accepted: false;
  reconciled: false;
  executionResultTrust: "untrusted";
  reason:
    | "invalid_input"
    | "invocation_not_authorized"
    | "execution_result_missing"
    | "execution_result_malformed"
    | "execution_result_untrusted";
}>;

type RefundJournalAdapterExecutionResultInput = {
  invocation: unknown;
  executionResult: unknown;
};

/**
 * Classify a prospective adapter result without trusting or interpreting it.
 *
 * The only invocation state emitted by #218 is "not_attempted". A caller
 * cannot turn that envelope into an executed invocation by supplying a
 * success-shaped result. No result property is inspected and no positive
 * reconciliation/success outcome exists in this return type.
 *
 * Hostile getters, proxies and revoked proxies are converted to a fixed
 * structured denial; this function never intentionally throws.
 */
export function decideRefundJournalAdapterExecutionResult(
  input: unknown,
): RefundJournalAdapterExecutionResultDecision {
  const deny = (
    reason: RefundJournalAdapterExecutionResultDecision["reason"],
  ): RefundJournalAdapterExecutionResultDecision => ({
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason,
  });

  try {
    if (input === null || input === undefined || typeof input !== "object" ||
        Array.isArray(input)) {
      return deny("invalid_input");
    }

    const value = input as RefundJournalAdapterExecutionResultInput;
    const invocation = value.invocation;
    if (invocation === null || invocation === undefined ||
        typeof invocation !== "object" || Array.isArray(invocation)) {
      return deny("invocation_not_authorized");
    }

    // #218 deliberately reports not_attempted. Even a caller-forged
    // "executed" or "completed" value cannot authorize a result.
    if ((invocation as { execution?: unknown }).execution !== "not_attempted") {
      return deny("invocation_not_authorized");
    }

    const result = value.executionResult;
    if (result === null || result === undefined) {
      return deny("execution_result_missing");
    }
    if (typeof result !== "object") {
      return deny("execution_result_malformed");
    }

    // Do not inspect result.status, result.success, methods, or nested fields.
    // An object that claims success is still only untrusted caller input.
    return deny("execution_result_untrusted");
  } catch {
    return deny("invalid_input");
  }
}
