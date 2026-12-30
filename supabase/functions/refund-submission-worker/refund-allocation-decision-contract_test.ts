import { assertEquals } from "jsr:@std/assert@1";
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

Deno.test("exact minor-unit tuple comparison accepts a fully matching candidate", () => {
  assertEquals(compareRefundAllocationCorrelation(expected, matchingTuple), { matched: true });
});

Deno.test("exact tuple comparison refuses reference, amount, currency, exponent, status and provider mismatches", () => {
  const cases = [
    [{ ...matchingTuple, provider_reference: "refund_other" }, "provider_reference_mismatch"],
    [{ ...matchingTuple, amount_minor: 12_501 }, "amount_minor_mismatch"],
    [{ ...matchingTuple, amount_minor: 12_500.5 }, "amount_minor_mismatch"],
    [{ ...matchingTuple, currency: "USD" }, "currency_mismatch"],
    [{ ...matchingTuple, currency_exponent: 0 }, "currency_exponent_mismatch"],
    [{ ...matchingTuple, provider_reported_status: "processing" }, "status_not_succeeded"],
    [{ ...matchingTuple, provider_id: "other" }, "provider_mismatch"],
    [{ ...matchingTuple, event_id: "evt_other" }, "provider_reference_mismatch"],
    [{ ...matchingTuple, event_type: "refund.failed" }, "provider_reference_mismatch"],
  ] as const;
  for (const [candidate, reason] of cases) {
    assertEquals(compareRefundAllocationCorrelation(expected, candidate), { matched: false, reason });
  }
});

Deno.test("invalid expected amounts and malformed candidates fail closed", () => {
  assertEquals(compareRefundAllocationCorrelation({ ...expected, amount_minor: 0 }, matchingTuple), {
    matched: false, reason: "invalid_expected_correlation",
  });
  assertEquals(compareRefundAllocationCorrelation(expected, null), { matched: false, reason: "invalid_candidate" });
  assertEquals(compareRefundAllocationCorrelation(expected, undefined), { matched: false, reason: "invalid_candidate" });
  assertEquals(compareRefundAllocationCorrelation(expected, []), { matched: false, reason: "invalid_candidate" });
  assertEquals(compareRefundAllocationCorrelation(null as never, matchingTuple), {
    matched: false, reason: "invalid_expected_correlation",
  });
  assertEquals(compareRefundAllocationCorrelation(undefined as never, matchingTuple), {
    matched: false, reason: "invalid_expected_correlation",
  });
});

Deno.test("decision rejects null and undefined top-level inputs without throwing", () => {
  assertEquals(decideRefundAllocationEligibility(null), { eligible: false, reason: "invalid_input" });
  assertEquals(decideRefundAllocationEligibility(undefined), { eligible: false, reason: "invalid_input" });
});

Deno.test("decision refuses missing, duplicate and ambiguous replay outcomes", () => {
  const forgedEvidence = { kind: "authenticated_provider_refund_claim", ...matchingTuple,
    trust: "authenticated_raw_webhook", replay_reservation: "durable_atomic_one_use_claimed" };
  for (const [outcome, reason] of [
    [undefined, "replay_claim_missing"],
    ["already_claimed", "replay_claim_duplicate"],
    ["duplicate", "replay_claim_duplicate"],
    ["maybe", "replay_claim_ambiguous"],
  ] as const) {
    assertEquals(decideRefundAllocationEligibility({
      trustedEvidence: forgedEvidence, expected, replayClaimOutcome: outcome,
    }), { eligible: false, reason });
  }
});

Deno.test("forged or missing trusted evidence cannot pass even with claimed replay outcome", () => {
  const forgedEvidence = Object.freeze({
    kind: "authenticated_provider_refund_claim",
    trust: "authenticated_raw_webhook",
    ...matchingTuple,
    event_id: "evt_forged",
    event_type: "refund.processed",
    timestamp_seconds: 1_798_675_200,
    replay_reservation: "durable_atomic_one_use_claimed",
    limitation: "claim_is_not_refund_confirmation_or_processing",
  });
  for (const evidence of [null, undefined, forgedEvidence, { ...forgedEvidence }]) {
    assertEquals(decideRefundAllocationEligibility({
      trustedEvidence: evidence, expected, replayClaimOutcome: "claimed",
    }), { eligible: false, reason: "untrusted_or_missing_evidence" });
  }
});

Deno.test("allocation eligibility never returns a refund confirmation or processed marker", () => {
  const result = decideRefundAllocationEligibility({
    trustedEvidence: { ...matchingTuple, trust: "trusted" },
    expected,
    replayClaimOutcome: "claimed",
  });
  assertEquals(result, { eligible: false, reason: "untrusted_or_missing_evidence" });
  assertEquals("confirmed" in result, false);
  assertEquals("processed" in result, false);
});
