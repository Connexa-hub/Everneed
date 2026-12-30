import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundJournalAdapterReadiness,
  isRegisteredRefundJournalReadAdapter,
} from "./refund-journal-adapter-capability-contract.ts";
import {
  decideRefundJournalReconciliation,
} from "./refund-journal-reconciliation-contract.ts";

const noJournalEvidenceDecision = decideRefundJournalReconciliation({
  allocationDecision: null,
  journalCandidates: [{ id: "caller-shaped-row" }],
});

Deno.test("journal adapter capability is deny-all by default", () => {
  const shapedAdapter = Object.freeze({
    kind: "runtime_authenticated_refund_journal_reader",
    readCandidates: async () => [],
  });
  assertEquals(isRegisteredRefundJournalReadAdapter(shapedAdapter), false);
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: { reconciled: true },
    adapter: shapedAdapter,
  }), { available: false, reason: "journal_adapter_untrusted" });
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: { reconciled: true },
    adapter: null,
  }), { available: false, reason: "journal_adapter_unavailable" });
});

Deno.test("adapter readiness consumes the #216 reconciliation denial", () => {
  assertEquals(noJournalEvidenceDecision, {
    reconciled: false,
    reason: "allocation_decision_untrusted",
  });
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: noJournalEvidenceDecision,
    adapter: {
      kind: "runtime_authenticated_refund_journal_reader",
      readCandidates: async () => [],
    },
  }), {
    available: false,
    reason: "journal_reconciliation_not_approved",
  });
});

Deno.test("adapter readiness rejects null, undefined and wrong-type inputs without throwing", () => {
  for (const input of [null, undefined, 0, "adapter", true, []]) {
    assertEquals(decideRefundJournalAdapterReadiness(input), {
      available: false,
      reason: "invalid_input",
    });
  }
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: { reconciled: true },
    adapter: "not-an-adapter",
  }), { available: false, reason: "invalid_input" });
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: null,
    adapter: null,
  }), {
    available: false,
    reason: "journal_reconciliation_not_approved",
  });
});

Deno.test("adapter readiness converts throwing getters and hostile proxies to structured denial", () => {
  const throwing = () => { throw new Error("hostile input"); };
  const reconciliationGetter = Object.defineProperty({}, "reconciliationDecision", {
    get: throwing,
  });
  assertEquals(decideRefundJournalAdapterReadiness(reconciliationGetter), {
    available: false,
    reason: "invalid_input",
  });

  const adapterGetter = Object.defineProperties({}, {
    reconciliationDecision: { value: { reconciled: true } },
    adapter: { get: throwing },
  });
  assertEquals(decideRefundJournalAdapterReadiness(adapterGetter), {
    available: false,
    reason: "invalid_input",
  });

  const topLevelProxy = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundJournalAdapterReadiness(topLevelProxy), {
    available: false,
    reason: "invalid_input",
  });

  const reconciliationProxy = new Proxy({ reconciled: true }, { get: throwing });
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: reconciliationProxy,
    adapter: {},
  }), { available: false, reason: "invalid_input" });

  const adapterProxy = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: { reconciled: true },
    adapter: adapterProxy,
  }), { available: false, reason: "journal_adapter_untrusted" });
});

Deno.test("caller-forged registration tags and predicates cannot mint adapter trust", () => {
  const forged = Object.freeze({
    kind: "runtime_authenticated_refund_journal_reader",
    trusted: true,
    registered: true,
    readCandidates: async () => [{ id: "forged" }],
  });
  assertEquals(isRegisteredRefundJournalReadAdapter(forged), false);
  assertEquals(decideRefundJournalAdapterReadiness({
    reconciliationDecision: { reconciled: true },
    adapter: forged,
  }), { available: false, reason: "journal_adapter_untrusted" });
});
