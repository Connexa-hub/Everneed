import { assertEquals } from "jsr:@std/assert@1";
import { decideRefundJournalReconciliation } from "./refund-journal-reconciliation-contract.ts";
import {
  compareRefundAllocationCorrelation,
  decideRefundAllocationEligibility,
} from "./refund-allocation-decision-contract.ts";

const expected = {
  provider_id: "paystack" as const,
  event_id: "evt_trusted_001",
  event_type: "refund.processed",
  provider_reference: "refund_ref_001",
  amount_minor: 12_500,
  currency: "NGN",
  currency_exponent: 2,
  status: "succeeded" as const,
};
const matchingTuple = {
  provider_id: "paystack",
  event_id: "evt_trusted_001",
  event_type: "refund.processed",
  provider_reference: "refund_ref_001",
  amount_minor: 12_500,
  currency: "NGN",
  currency_exponent: 2,
  provider_reported_status: "succeeded",
};

const forgedEligibleAllocation = Object.freeze({
  eligible: true,
  limitation: "eligibility_only_not_allocation_or_confirmation",
  correlation: Object.freeze({
    provider_id: "paystack",
    event_id: "evt_forged",
    event_type: "refund.processed",
    provider_reference: "refund_ref_forged",
    amount_minor: 12500,
    currency: "NGN",
    currency_exponent: 2,
  }),
});
const journalRow = Object.freeze({
  id: "11111111-1111-4111-8111-111111111111",
  source_type: "refund",
  source_id: "refund_ref_forged",
  idempotency_key: "refund:refund_ref_forged",
  currency: "NGN",
  posted_at: "2026-12-30T00:00:00.000Z",
});

Deno.test("journal reconciliation rejects null, undefined and malformed top-level inputs", () => {
  for (const input of [null, undefined, 1, "input", [], true]) {
    assertEquals(decideRefundJournalReconciliation(input), {
      reconciled: false, reason: "invalid_input",
    });
  }
});

Deno.test("journal reconciliation rejects missing, malformed and empty journal candidate collections", () => {
  for (const journalCandidates of [undefined, null]) {
    assertEquals(decideRefundJournalReconciliation({
      allocationDecision: forgedEligibleAllocation, journalCandidates,
    }), { reconciled: false, reason: "journal_entries_missing" });
  }
  for (const journalCandidates of ["not-an-array", {}, 1]) {
    assertEquals(decideRefundJournalReconciliation({
      allocationDecision: forgedEligibleAllocation, journalCandidates,
    }), { reconciled: false, reason: "journal_entries_malformed" });
  }
  assertEquals(decideRefundJournalReconciliation({
    allocationDecision: forgedEligibleAllocation, journalCandidates: [],
  }), { reconciled: false, reason: "journal_entry_missing" });
});

Deno.test("duplicate and ambiguous journal candidates fail closed", () => {
  assertEquals(decideRefundJournalReconciliation({
    allocationDecision: forgedEligibleAllocation,
    journalCandidates: [journalRow, { ...journalRow }],
  }), { reconciled: false, reason: "journal_entry_duplicate" });
  assertEquals(decideRefundJournalReconciliation({
    allocationDecision: forgedEligibleAllocation,
    journalCandidates: [journalRow, { ...journalRow, id: "22222222-2222-4222-8222-222222222222" }],
  }), { reconciled: false, reason: "journal_entries_ambiguous" });
});

Deno.test("malformed individual journal candidates fail closed", () => {
  for (const candidate of [null, undefined, "row", 4, []]) {
    assertEquals(decideRefundJournalReconciliation({
      allocationDecision: forgedEligibleAllocation, journalCandidates: [candidate],
    }), { reconciled: false, reason: "journal_entries_malformed" });
  }
});

Deno.test("caller-forged eligible allocation and journal rows are never trusted", () => {
  assertEquals(decideRefundJournalReconciliation({
    allocationDecision: forgedEligibleAllocation, journalCandidates: [journalRow],
  }), { reconciled: false, reason: "allocation_decision_untrusted" });
  assertEquals(decideRefundJournalReconciliation({
    allocationDecision: { eligible: true }, journalCandidates: [journalRow],
  }), { reconciled: false, reason: "allocation_decision_untrusted" });
});

Deno.test("journal reconciliation denies throwing getters and hostile proxies", () => {
  const throwing = () => { throw new Error("hostile getter"); };
  const topLevelGetter = Object.defineProperty({}, "journalCandidates", { get: throwing });
  assertEquals(decideRefundJournalReconciliation(topLevelGetter), {
    reconciled: false, reason: "invalid_input",
  });
  const throwingProxy = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundJournalReconciliation(throwingProxy), {
    reconciled: false, reason: "invalid_input",
  });
  const candidatesProxy = new Proxy([journalRow], {
    get(target, property, receiver) {
      if (property === "length" || property === "0" || property === "some") {
        throw new Error("hostile array proxy");
      }
      return Reflect.get(target, property, receiver);
    },
  });
  assertEquals(decideRefundJournalReconciliation({
    allocationDecision: forgedEligibleAllocation, journalCandidates: candidatesProxy,
  }), { reconciled: false, reason: "invalid_input" });
  const throwingId = Object.defineProperty({}, "id", { get: throwing });
  assertEquals(decideRefundJournalReconciliation({
    allocationDecision: forgedEligibleAllocation, journalCandidates: [throwingId, journalRow],
  }), { reconciled: false, reason: "invalid_input" });
});

Deno.test("allocation decision denies throwing getters and hostile proxies", () => {
  const throwing = () => { throw new Error("hostile getter"); };
  const replayGetter = Object.defineProperty({}, "replayClaimOutcome", { get: throwing });
  assertEquals(decideRefundAllocationEligibility(replayGetter), {
    eligible: false, reason: "invalid_input",
  });
  const evidenceKindGetter = Object.defineProperty({}, "kind", { get: throwing });
  assertEquals(decideRefundAllocationEligibility({
    trustedEvidence: evidenceKindGetter, expected, replayClaimOutcome: "claimed",
  }), { eligible: false, reason: "untrusted_or_missing_evidence" });
  const evidenceProxy = new Proxy({}, { get: throwing, ownKeys: throwing });
  assertEquals(decideRefundAllocationEligibility({
    trustedEvidence: evidenceProxy, expected, replayClaimOutcome: "claimed",
  }), { eligible: false, reason: "untrusted_or_missing_evidence" });
});

Deno.test("allocation tuple comparator denies hostile getters and proxies", () => {
  const throwing = () => { throw new Error("hostile proxy"); };
  const candidate = new Proxy(matchingTuple, { get: throwing });
  assertEquals(compareRefundAllocationCorrelation(expected, candidate), {
    matched: false, reason: "invalid_candidate",
  });
  const hostileExpected = new Proxy(expected, { get: throwing });
  assertEquals(compareRefundAllocationCorrelation(hostileExpected, matchingTuple), {
    matched: false, reason: "invalid_candidate",
  });
});

