import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundJournalAdapterInvocation,
} from "./refund-journal-adapter-invocation-contract.ts";

const denial = (reason: string) => ({
  inputTrust: "untrusted" as const,
  execution: "not_attempted" as const,
  resultTrust: "untrusted" as const,
  result: null,
  reason,
});

Deno.test("journal adapter invocation is deny-only and returns an untrusted result envelope", () => {
  let calls = 0;
  const callerAdapter = {
    kind: "runtime_authenticated_refund_journal_reader",
    readCandidates: async () => {
      calls += 1;
      return [{ id: "caller-forged-journal-row" }];
    },
  };
  assertEquals(decideRefundJournalAdapterInvocation({
    reconciliationDecision: { reconciled: true },
    adapter: callerAdapter,
    correlation: { refundId: "refund-123" },
  }), denial("journal_adapter_untrusted"));
  assertEquals(calls, 0);
});

Deno.test("invocation denies when the #216 reconciliation decision is not approved", () => {
  assertEquals(decideRefundJournalAdapterInvocation({
    reconciliationDecision: { reconciled: false, reason: "journal_evidence_untrusted" },
    adapter: {},
    correlation: {},
  }), denial("journal_reconciliation_not_approved"));
});

Deno.test("null, undefined and wrong-type invocation inputs fail closed without throwing", () => {
  for (const input of [null, undefined, 0, "invoke", true, [], Symbol("bad")]) {
    assertEquals(decideRefundJournalAdapterInvocation(input), denial("invalid_input"));
  }
});

Deno.test("throwing top-level and nested getters become a structured denial", () => {
  const throwing = () => { throw new Error("hostile getter"); };
  const topLevelGetter = Object.defineProperty({}, "reconciliationDecision", {
    get: throwing,
  });
  assertEquals(decideRefundJournalAdapterInvocation(topLevelGetter), denial("invalid_input"));

  const adapterGetter = Object.defineProperties({}, {
    reconciliationDecision: { value: { reconciled: true } },
    adapter: { get: throwing },
  });
  assertEquals(decideRefundJournalAdapterInvocation(adapterGetter), denial("invalid_input"));

  const correlationGetter = Object.defineProperties({}, {
    reconciliationDecision: { value: { reconciled: true } },
    adapter: { value: {} },
    correlation: { get: throwing },
  });
  // Correlation is deliberately never inspected; no caller-controlled
  // correlation value is required to produce the deny-only envelope.
  assertEquals(decideRefundJournalAdapterInvocation(correlationGetter), denial("journal_adapter_untrusted"));
});

Deno.test("hostile proxies and revoked proxies cannot escape the denial envelope", () => {
  const throwing = () => { throw new Error("hostile proxy trap"); };
  const topLevelProxy = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundJournalAdapterInvocation(topLevelProxy), denial("invalid_input"));

  const nestedProxy = new Proxy({ reconciled: true }, { get: throwing });
  assertEquals(decideRefundJournalAdapterInvocation({
    reconciliationDecision: nestedProxy,
    adapter: {},
  }), denial("invalid_input"));

  const adapterProxy = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundJournalAdapterInvocation({
    reconciliationDecision: { reconciled: true },
    adapter: adapterProxy,
  }), denial("journal_adapter_untrusted"));

  const revocable = Proxy.revocable({}, {});
  revocable.revoke();
  assertEquals(decideRefundJournalAdapterInvocation(revocable.proxy), denial("invalid_input"));
});

Deno.test("adapter method getters are not inspected or invoked while capability is deny-all", () => {
  let getterCalls = 0;
  let methodCalls = 0;
  const adapter = Object.defineProperty({}, "readCandidates", {
    get() {
      getterCalls += 1;
      return async () => {
        methodCalls += 1;
        return [];
      };
    },
  });
  assertEquals(decideRefundJournalAdapterInvocation({
    reconciliationDecision: { reconciled: true },
    adapter,
  }), denial("journal_adapter_untrusted"));
  assertEquals(getterCalls, 0);
  assertEquals(methodCalls, 0);
});
