// FIN-03 offline boundary: intentionally no database client and no provider adapter.
// This endpoint is a fail-closed deployment placeholder until provider credentials,
// written provider approval, and the trusted response/webhook adapter are authorized.
export type RefundRecoveryDisposition =
  | "terminal_success"
  | "reconcile_provider_state"
  | "manual_reconciliation";

export function classifyRefundRecovery(status: unknown): RefundRecoveryDisposition {
  switch (String(status || "")) {
    case "succeeded":
      return "terminal_success";
    case "pending_provider":
    case "submitting":
      // A submission may already have crossed the one-shot boundary. Never POST
      // again from recovery; first reconcile the same persisted idempotency key.
      return "reconcile_provider_state";
    case "failed":
    case "reconciliation_required":
    default:
      return "manual_reconciliation";
  }
}



// This is deliberately an UNTRUSTED representation of caller-supplied data.
// Shape validation is not provider authentication, provenance, or correlation.
export type UntrustedProviderRefundResult = {
  trust: "untrusted";
  provider_reference: string;
  amount_minor: number;
  currency: string;
  provider_reported_status: unknown;
};

// A trusted confirmation is intentionally opaque. The unique-symbol brand is
// module-private, and this offline slice exposes no constructor for it.
// A future adapter may create one only after authenticating provider provenance
// AND matching the expected provider reference, amount_minor, and currency.
// No consumer in this worker accepts UntrustedProviderRefundResult as success.
declare const trustedProviderRefundConfirmationBrand: unique symbol;
export type TrustedProviderRefundConfirmation = {
  readonly [trustedProviderRefundConfirmationBrand]: true;
  readonly provider_reference: string;
  readonly amount_minor: number;
  readonly currency: string;
  readonly status: "succeeded";
};

export function normalizeProviderRefundResult(value: unknown): UntrustedProviderRefundResult | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  const reference = candidate.provider_reference;
  const amount = candidate.amount_minor;
  const currency = candidate.currency;
  if (typeof reference !== "string" || reference.length < 1 || reference.length > 200 || reference.trim() !== reference) return null;
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) return null;
  if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) return null;

  // Preserve provider-reported status as data only. Even "succeeded" remains
  // untrusted and cannot be used as a trusted refund confirmation.
  return {
    trust: "untrusted",
    provider_reference: reference,
    amount_minor: amount,
    currency,
    provider_reported_status: candidate.status,
  };
}


// The brand above is compile-time opacity only. Runtime trust is represented by
// this module-private WeakSet, which cannot be populated by caller-supplied
// properties, symbols, proxies, or normalized provider payloads. No issuer is
// implemented in this offline slice; a future authenticated adapter must be
// added in this module and register evidence only after provenance verification.
const trustedProviderRefundConfirmations = new WeakSet<object>();

export type ExpectedProviderRefund = {
  provider_reference: string;
  amount_minor: number;
  currency: string;
};

export type ProviderRefundCorrelationResult =
  | { matched: true }
  | {
      matched: false;
      reason: "invalid_evidence" | "provider_reference_mismatch" |
        "amount_minor_mismatch" | "currency_mismatch" | "status_not_succeeded";
    };

// Field correlation is deliberately separate from trust. A match proves only
// equality with the expected refund tuple; it does not authenticate the source.
export function compareProviderRefundCorrelation(
  expected: ExpectedProviderRefund,
  candidate: unknown,
): ProviderRefundCorrelationResult {
  if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) {
    return { matched: false, reason: "invalid_evidence" };
  }
  const value = candidate as Record<string, unknown>;
  if (value.provider_reference !== expected.provider_reference) {
    return { matched: false, reason: "provider_reference_mismatch" };
  }
  if (value.amount_minor !== expected.amount_minor) {
    return { matched: false, reason: "amount_minor_mismatch" };
  }
  if (value.currency !== expected.currency) {
    return { matched: false, reason: "currency_mismatch" };
  }
  if (value.status !== "succeeded") {
    return { matched: false, reason: "status_not_succeeded" };
  }
  return { matched: true };
}

export type ProviderRefundConfirmationDecision =
  | { disposition: "confirmed"; confirmation: TrustedProviderRefundConfirmation }
  | {
      disposition: "reconciliation_required";
      reason: ProviderRefundCorrelationResult extends infer _T
        ? "untrusted_evidence" | "invalid_evidence" |
          "provider_reference_mismatch" | "amount_minor_mismatch" |
          "currency_mismatch" | "status_not_succeeded"
        : never;
    };

// Raw values, normalized untrusted results, and forged brand-shaped objects
// are rejected before their fields are considered. This slice intentionally
// has no trusted-evidence issuer, so no caller can produce a confirmed result.
export function resolveProviderRefundConfirmation(
  expected: ExpectedProviderRefund,
  evidence: unknown,
): ProviderRefundConfirmationDecision {
  if (evidence === null || typeof evidence !== "object" ||
      !trustedProviderRefundConfirmations.has(evidence)) {
    return { disposition: "reconciliation_required", reason: "untrusted_evidence" };
  }
  const correlation = compareProviderRefundCorrelation(expected, evidence);
  if (!correlation.matched) {
    return { disposition: "reconciliation_required", reason: correlation.reason };
  }
  return {
    disposition: "confirmed",
    confirmation: evidence as TrustedProviderRefundConfirmation,
  };
}

export function refundWorkerResponse(
  request: Request,
  serviceRoleKey: string,
): Response {
  const json = (body: unknown, status: number) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });

  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }
  if (!serviceRoleKey) {
    return json({ error: "worker_not_configured" }, 503);
  }
  if (request.headers.get("Authorization") !== `Bearer ${serviceRoleKey}`) {
    return json({ error: "unauthorized" }, 401);
  }

  // Deliberately return unavailable even with valid service-role auth. This
  // release has no provider adapter, no DB queue consumer and no live secrets.
  // It must not claim rows, call start_provider_refund_submission, or POST Paystack.
  return json({
    error: "provider_adapter_not_authorized",
    disposition: "manual_reconciliation_required",
  }, 503);
}

if (import.meta.main) {
  Deno.serve((request) =>
    refundWorkerResponse(request, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "")
  );
}

