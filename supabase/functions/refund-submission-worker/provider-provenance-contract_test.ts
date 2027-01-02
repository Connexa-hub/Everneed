import { assertEquals } from "jsr:@std/assert@1";
import { normalizeUntrustedProviderProvenanceClaims } from "./provider-provenance-contract.ts";

const validClaims = {
  provider_id: "paystack",
  event_id: "evt_offline_001",
  event_type: "refund.processed",
  timestamp_seconds: 1_798_675_200,
  provider_reference: "rf_offline_001",
  amount_minor: 12_500,
  currency: "NGN",
  status: "succeeded",
};

Deno.test("provider identity and success-like claims remain explicitly untrusted", () => {
  const result = normalizeUntrustedProviderProvenanceClaims(validClaims);
  assertEquals(result, {
    trust: "untrusted",
    provenance: "caller_asserted",
    asserted_provider_id: "paystack",
    claims: {
      event_id: "evt_offline_001",
      event_type: "refund.processed",
      timestamp_seconds: 1_798_675_200,
      provider_reference: "rf_offline_001",
      amount_minor: 12_500,
      currency: "NGN",
      provider_reported_status: "succeeded",
    },
    limitation: "trusted_provider_issuer_unavailable",
  });
});

Deno.test("forged trust and confirmation properties are discarded", () => {
  const result = normalizeUntrustedProviderProvenanceClaims({
    ...validClaims,
    trust: "trusted",
    provenance: "authenticated_provider",
    confirmed: true,
    refund_confirmed: true,
    processed: true,
    allocated: true,
    journalled: true,
    trusted_evidence_issuer: "forged",
  });
  assertEquals(result?.trust, "untrusted");
  assertEquals(result?.provenance, "caller_asserted");
  assertEquals(result?.limitation, "trusted_provider_issuer_unavailable");
  assertEquals("confirmed" in (result ?? {}), false);
  assertEquals("refund_confirmed" in (result ?? {}), false);
  assertEquals("processed" in (result ?? {}), false);
  assertEquals("allocated" in (result ?? {}), false);
  assertEquals("journalled" in (result ?? {}), false);
  assertEquals("trusted_evidence_issuer" in (result ?? {}), false);
});

Deno.test("provider-reported succeeded status is retained only as an untrusted claim", () => {
  const result = normalizeUntrustedProviderProvenanceClaims(validClaims);
  assertEquals(result?.claims.provider_reported_status, "succeeded");
  assertEquals("status" in (result?.claims ?? {}), false);
  assertEquals(result?.trust, "untrusted");
});

Deno.test("malformed, missing, array, and null inputs fail closed", () => {
  assertEquals(normalizeUntrustedProviderProvenanceClaims(null), null);
  assertEquals(normalizeUntrustedProviderProvenanceClaims([]), null);
  assertEquals(normalizeUntrustedProviderProvenanceClaims("paystack"), null);
  assertEquals(normalizeUntrustedProviderProvenanceClaims({}), null);
});

Deno.test("malformed provider identity and event claims fail closed", () => {
  for (const patch of [
    { provider_id: " paystack" },
    { provider_id: "paystack/forged" },
    { provider_id: "x".repeat(65) },
    { event_id: "" },
    { event_type: "refund.processed\nforged" },
    { timestamp_seconds: Number.MAX_SAFE_INTEGER + 1 },
    { timestamp_seconds: -1 },
  ]) {
    assertEquals(normalizeUntrustedProviderProvenanceClaims({ ...validClaims, ...patch }), null);
  }
});

Deno.test("malformed refund correlation claims fail closed", () => {
  for (const patch of [
    { provider_reference: " " },
    { amount_minor: 0 },
    { amount_minor: 1.25 },
    { currency: "ngn" },
    { currency: "NGNN" },
    { status: "" },
  ]) {
    assertEquals(normalizeUntrustedProviderProvenanceClaims({ ...validClaims, ...patch }), null);
  }
});

Deno.test("caller-supplied trust metadata cannot alter the normalized output", () => {
  const first = normalizeUntrustedProviderProvenanceClaims(validClaims);
  const second = normalizeUntrustedProviderProvenanceClaims({
    ...validClaims,
    trust: "authenticated",
    provider_verified: true,
    signature_valid: true,
  });
  assertEquals(second, first);
});
