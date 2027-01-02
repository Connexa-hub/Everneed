import { assertEquals } from "jsr:@std/assert@1";
import "./webhook-verifier_test.ts";
import "./webhook-replay-guard_test.ts";
import "./webhook-handler-composition_test.ts";
import "./provider-provenance-contract_test.ts";
import "./paystack-webhook-event-mapping_test.ts";
import "./trusted-evidence-replay-contract_test.ts";
import "./refund-allocation-decision-contract_test.ts";
import "./refund-journal-reconciliation-contract_test.ts";
import "./refund-journal-adapter-capability-contract_test.ts";
import "./refund-journal-adapter-invocation-contract_test.ts";
import "./refund-journal-adapter-execution-result-contract_test.ts";
import "./refund-journal-adapter-reconciliation-decision-contract_test.ts";
import "./refund-manual-operator-review-decision-contract_test.ts";
import "./refund-operator-review-evidence-packet-contract_test.ts";
import "./refund-operator-attestation-request-contract_test.ts";
import "./refund-operator-attestation-receipt-verification-contract_test.ts";
import "./refund-operator-attestation-acceptance-contract_test.ts";
import "./refund-submission-authorization-contract_test.ts";
import "./refund-submission-dispatch-denial-contract_test.ts";
import "./refund-submission-dispatch-denial-receipt-verification-contract_test.ts";
import "./refund-submission-dispatch-denial-receipt-acceptance-contract_test.ts";
import "./refund-submission-dispatch-denial-manual-reconciliation-contract_test.ts";
import "./refund-submission-dispatch-denial-manual-reconciliation-evidence-packet-contract_test.ts";
import "./refund-submission-manual-reconciliation-review-disposition-contract_test.ts";
import "./refund-submission-manual-reconciliation-operator-response-verification-contract_test.ts";
import "./refund-submission-manual-reconciliation-operator-response-receipt-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-operator-response-auth-assignment-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-operator-response-case-binding-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-operator-response-authorization-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-provider-response-provenance-replay-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-operator-response-receipt-acceptance-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-replay-consumption-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-evidence-persistence-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-evidence-custody-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-evidence-review-readiness-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-disposition-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-outcome-attestation-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-closure-eligibility-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-closure-authorization-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-closure-execution-readiness-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-closure-execution-evidence-provenance-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-settlement-instruction-binding-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-settlement-instruction-immutable-refund-binding-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-refund-snapshot-provenance-version-lineage-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-refund-snapshot-evidence-binding-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-refund-snapshot-evidence-custody-replay-nonreuse-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-refund-snapshot-custody-attestation-replay-ledger-binding-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-custody-attestation-replay-ledger-temporal-consistency-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-provenance-lifecycle-consistency-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-provenance-chain-continuity-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-provenance-chain-boundary-anchor-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-provenance-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-independent-authority-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-authority-evidence-consistency-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-authority-temporal-containment-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-authority-observation-window-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-provenance-custody-attestation-consistency-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-authority-reference-continuity-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-authority-evidence-binding-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-authority-lifecycle-binding-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-attestation-nonreuse-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-attestation-chronology-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-attestation-custodian-distinctness-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-decision-contract_test.ts";
import { classifyRefundRecovery, normalizeProviderRefundResult, refundWorkerResponse } from "./index.ts";

Deno.test("refund recovery never resubmits uncertain provider states", () => {
  assertEquals(classifyRefundRecovery("submitting"), "reconcile_provider_state");
  assertEquals(classifyRefundRecovery("pending_provider"), "reconcile_provider_state");
  assertEquals(classifyRefundRecovery("reconciliation_required"), "manual_reconciliation");
  assertEquals(classifyRefundRecovery("failed"), "manual_reconciliation");
  assertEquals(classifyRefundRecovery("succeeded"), "terminal_success");
  assertEquals(classifyRefundRecovery("unexpected"), "manual_reconciliation");
});

Deno.test("worker rejects non-POST methods before doing any work", async () => {
  const response = refundWorkerResponse(new Request("https://local.test/worker", { method: "GET" }), "secret");
  assertEquals(response.status, 405);
  assertEquals((await response.json()).error, "method_not_allowed");
});

Deno.test("worker fails closed when service credential is absent", async () => {
  const request = new Request("https://local.test/worker", {
    method: "POST",
    headers: { Authorization: "Bearer secret" },
  });
  const response = refundWorkerResponse(request, "");
  assertEquals(response.status, 503);
  assertEquals((await response.json()).error, "worker_not_configured");
});

Deno.test("worker rejects missing or non-exact service-role authorization", async () => {
  // Headers normalization strips surrounding whitespace, so use an internal
  // doubled space to exercise a distinct value that survives normalization.
  for (const authorization of [null, "Bearer wrong", "bearer secret", "Bearer  secret"]) {
    const headers = new Headers();
    if (authorization !== null) headers.set("Authorization", authorization);
    const response = refundWorkerResponse(
      new Request("https://local.test/worker", { method: "POST", headers }),
      "secret",
    );
    assertEquals(response.status, 401);
    assertEquals((await response.json()).error, "unauthorized");
  }
});

Deno.test("even authenticated calls cannot activate an unimplemented provider adapter", async () => {
  const request = new Request("https://local.test/worker", {
    method: "POST",
    headers: { Authorization: "Bearer secret" },
  });
  const response = refundWorkerResponse(request, "secret");
  assertEquals(response.status, 503);
  assertEquals((await response.json()).error, "provider_adapter_not_authorized");
});


Deno.test("provider result normalization never upgrades arbitrary success-like input to trusted confirmation", () => {
  const arbitrarySuccessLikeInput = {
    provider_reference: "rf_123", amount_minor: 12500, currency: "NGN", status: "succeeded",
  };
  const normalized = normalizeProviderRefundResult(arbitrarySuccessLikeInput);
  assertEquals(normalized, {
    trust: "untrusted",
    provider_reference: "rf_123",
    amount_minor: 12500,
    currency: "NGN",
    provider_reported_status: "succeeded",
  });
  // The caller-supplied status remains data; no trusted status or confirmation
  // marker is emitted, even when every field looks success-like.
  assertEquals(normalized?.trust, "untrusted");
  assertEquals("status" in (normalized ?? {}), false);
  assertEquals("trusted_confirmation" in (normalized ?? {}), false);
  assertEquals(normalized?.provider_reported_status, "succeeded");
});

Deno.test("provider result normalization preserves unknown status as untrusted data", () => {
  const normalized = normalizeProviderRefundResult({
    provider_reference: "rf_123", amount_minor: 12500, currency: "NGN", status: "processing",
  });
  assertEquals(normalized?.trust, "untrusted");
  assertEquals(normalized?.provider_reported_status, "processing");
});

Deno.test("provider result normalization rejects malformed envelopes", () => {
  assertEquals(normalizeProviderRefundResult(null), null);
  assertEquals(normalizeProviderRefundResult([]), null);
  assertEquals(normalizeProviderRefundResult({ provider_reference: " ", amount_minor: 1, currency: "NGN", status: "succeeded" }), null);
  assertEquals(normalizeProviderRefundResult({ provider_reference: "rf_123", amount_minor: 1.5, currency: "NGN", status: "succeeded" }), null);
  assertEquals(normalizeProviderRefundResult({ provider_reference: "rf_123", amount_minor: 0, currency: "NGN", status: "succeeded" }), null);
  assertEquals(normalizeProviderRefundResult({ provider_reference: "rf_123", amount_minor: 1, currency: "ngn", status: "succeeded" }), null);
});


import {
  compareProviderRefundCorrelation,
  resolveProviderRefundConfirmation,
} from "./index.ts";

const expectedRefund = {
  provider_reference: "rf_expected",
  amount_minor: 12500,
  currency: "NGN",
};

Deno.test("raw success-like provider object cannot become a confirmed refund", () => {
  const raw = {
    provider_reference: "rf_expected",
    amount_minor: 12500,
    currency: "NGN",
    status: "succeeded",
  };
  assertEquals(resolveProviderRefundConfirmation(expectedRefund, raw), {
    disposition: "reconciliation_required",
    reason: "untrusted_evidence",
  });
});

Deno.test("normalized untrusted provider output cannot become confirmed success", () => {
  const normalized = normalizeProviderRefundResult({
    ...expectedRefund,
    status: "succeeded",
  });
  assertEquals(normalized?.trust, "untrusted");
  assertEquals(resolveProviderRefundConfirmation(expectedRefund, normalized), {
    disposition: "reconciliation_required",
    reason: "untrusted_evidence",
  });
});

Deno.test("caller-forged brand-like properties cannot establish runtime trust", () => {
  const forged = {
    ...expectedRefund,
    status: "succeeded",
    trust: "trusted",
    trustedProviderRefundConfirmationBrand: true,
  };
  assertEquals(resolveProviderRefundConfirmation(expectedRefund, forged), {
    disposition: "reconciliation_required",
    reason: "untrusted_evidence",
  });
});

Deno.test("provider correlation rejects a mismatched reference", () => {
  assertEquals(compareProviderRefundCorrelation(expectedRefund, {
    ...expectedRefund, provider_reference: "rf_other", status: "succeeded",
  }), { matched: false, reason: "provider_reference_mismatch" });
});

Deno.test("provider correlation rejects a mismatched amount_minor", () => {
  assertEquals(compareProviderRefundCorrelation(expectedRefund, {
    ...expectedRefund, amount_minor: 12501, status: "succeeded",
  }), { matched: false, reason: "amount_minor_mismatch" });
});

Deno.test("provider correlation rejects a mismatched currency", () => {
  assertEquals(compareProviderRefundCorrelation(expectedRefund, {
    ...expectedRefund, currency: "USD", status: "succeeded",
  }), { matched: false, reason: "currency_mismatch" });
});

Deno.test("matching fields alone do not establish provider trust", () => {
  const shapeOnly = { ...expectedRefund, status: "succeeded" };
  assertEquals(compareProviderRefundCorrelation(expectedRefund, shapeOnly), { matched: true });
  assertEquals(resolveProviderRefundConfirmation(expectedRefund, shapeOnly), {
    disposition: "reconciliation_required",
    reason: "untrusted_evidence",
  });
});

Deno.test("provider correlation rejects non-success status", () => {
  assertEquals(compareProviderRefundCorrelation(expectedRefund, {
    ...expectedRefund, status: "processing",
  }), { matched: false, reason: "status_not_succeeded" });
});
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-identity-digest-distinctness-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-distinctness-completeness-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-digest-format-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-digest-format-completeness-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-consistency-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-consistency-envelope-completeness-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-immutable-envelope-integrity-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-envelope-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract-output-envelope-decision-contract_test.ts";
import "./refund-submission-manual-reconciliation-output-envelope-integrity-continuation_test.ts";
import "./fin03-output-envelope-continuation-2_test.ts";
import "./fin03-output-envelope-continuation-7_test.ts";
import "./fin03-output-envelope-continuation-8_test.ts";
import "./fin03-output-envelope-continuation-9_test.ts";
import "./fin03-output-envelope-continuation-10_test.ts";
import "./fin03-output-envelope-continuation-11_test.ts";
import "./fin03-output-envelope-continuation-12_test.ts";

import "./fin03-output-envelope-continuation-13_test.ts";
import "./fin03-output-envelope-continuation-14_test.ts";

import "./fin03-output-envelope-continuation-15_test.ts";
import "./fin03-output-envelope-continuation-16_test.ts";
import "./fin03-output-envelope-continuation-17_test.ts";
import "./fin03-output-envelope-continuation-18_test.ts";

import "./fin03-output-envelope-continuation-19_test.ts";

import "./fin03-output-envelope-continuation-20_test.ts";
import "./fin03-output-envelope-continuation-21_test.ts";
import "./fin03-output-envelope-continuation-22_test.ts";
import "./fin03-output-envelope-continuation-23_test.ts";
import "./fin03-output-envelope-continuation-24_test.ts";
import "./fin03-output-envelope-continuation-25_test.ts";
import "./fin03-output-envelope-continuation-26_test.ts";
import "./fin03-output-envelope-continuation-27_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-28 Deno.test cases.
import "./fin03-output-envelope-continuation-28_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-29 Deno.test cases.
import "./fin03-output-envelope-continuation-29_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-30 Deno.test cases.
import "./fin03-output-envelope-continuation-30_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-31 Deno.test cases.
import "./fin03-output-envelope-continuation-31_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-32 Deno.test cases.
import "./fin03-output-envelope-continuation-32_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-33 Deno.test cases.
import "./fin03-output-envelope-continuation-33_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-34 Deno.test cases.
import "./fin03-output-envelope-continuation-34_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-35 Deno.test cases.
import "./fin03-output-envelope-continuation-35_test.ts";

// Explicit aggregate-suite registration: executes all three continuation-36 Deno.test cases.
import "./fin03-output-envelope-continuation-36_test.ts";
