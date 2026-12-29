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

