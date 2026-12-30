import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundJournalAdapterExecutionResult,
} from "./refund-journal-adapter-execution-result-contract.ts";

const deniedInvocation = Object.freeze({
  inputTrust: "untrusted",
  execution: "not_attempted",
  resultTrust: "untrusted",
  result: null,
  reason: "journal_adapter_unavailable",
});

Deno.test("journal adapter execution result can never claim success", () => {
  const successShaped = Object.freeze({
    status: "succeeded",
    success: true,
    reconciled: true,
    journalled: true,
    trusted: true,
  });
  assertEquals(decideRefundJournalAdapterExecutionResult({
    invocation: deniedInvocation,
    executionResult: successShaped,
  }), {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "execution_result_untrusted",
  });
});

Deno.test("journal adapter result classifier rejects missing and malformed results", () => {
  for (const executionResult of [null, undefined]) {
    assertEquals(decideRefundJournalAdapterExecutionResult({
      invocation: deniedInvocation,
      executionResult,
    }), {
      accepted: false,
      reconciled: false,
      executionResultTrust: "untrusted",
      reason: "execution_result_missing",
    });
  }
  for (const executionResult of [0, 1, true, false, "succeeded", Symbol("result"), 1n]) {
    assertEquals(decideRefundJournalAdapterExecutionResult({
      invocation: deniedInvocation,
      executionResult,
    }), {
      accepted: false,
      reconciled: false,
      executionResultTrust: "untrusted",
      reason: "execution_result_malformed",
    });
  }
});

Deno.test("journal adapter result classifier requires the #218 not-attempted invocation state", () => {
  for (const invocation of [null, undefined, 1, "invocation", [], { execution: "completed" }, { execution: "succeeded" }]) {
    assertEquals(decideRefundJournalAdapterExecutionResult({
      invocation,
      executionResult: { status: "succeeded" },
    }), {
      accepted: false,
      reconciled: false,
      executionResultTrust: "untrusted",
      reason: "invocation_not_authorized",
    });
  }
});

Deno.test("journal adapter result classifier rejects null, undefined and wrong-type top-level inputs", () => {
  for (const input of [null, undefined, 1, "input", true, [], Symbol("input")]) {
    assertEquals(decideRefundJournalAdapterExecutionResult(input), {
      accepted: false,
      reconciled: false,
      executionResultTrust: "untrusted",
      reason: "invalid_input",
    });
  }
});

Deno.test("journal adapter result classifier never reads result properties", () => {
  const throwing = () => { throw new Error("result property must not be read"); };
  const hostileResult = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundJournalAdapterExecutionResult({
    invocation: deniedInvocation,
    executionResult: hostileResult,
  }), {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "execution_result_untrusted",
  });

  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertEquals(decideRefundJournalAdapterExecutionResult({
    invocation: deniedInvocation,
    executionResult: revoked.proxy,
  }), {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "execution_result_untrusted",
  });
});

Deno.test("journal adapter result classifier converts hostile getters and proxies to structured denials", () => {
  const throwing = () => { throw new Error("hostile input"); };
  const invocationGetter = Object.defineProperty({}, "invocation", { get: throwing });
  assertEquals(decideRefundJournalAdapterExecutionResult(invocationGetter), {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "invalid_input",
  });

  const resultGetter = Object.defineProperties({}, {
    invocation: { value: deniedInvocation },
    executionResult: { get: throwing },
  });
  assertEquals(decideRefundJournalAdapterExecutionResult(resultGetter), {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "invalid_input",
  });

  const hostileInvocation = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundJournalAdapterExecutionResult({
    invocation: hostileInvocation,
    executionResult: { status: "succeeded" },
  }), {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "invalid_input",
  });

  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertEquals(decideRefundJournalAdapterExecutionResult(revoked.proxy), {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "invalid_input",
  });
});
