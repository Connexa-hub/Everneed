import { assertEquals } from "jsr:@std/assert@1";
import { classifyRefundRecovery, refundWorkerResponse } from "./index.ts";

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
