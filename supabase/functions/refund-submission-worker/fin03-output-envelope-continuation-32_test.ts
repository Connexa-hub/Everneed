import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation32,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_32,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_32_REASONS,
  type Fin03OutputEnvelopeContinuation32Decision,
} from "./fin03-output-envelope-continuation-32.ts";
import { FIN03_OUTPUT_ENVELOPE_CONTINUATION_31 } from "./fin03-output-envelope-continuation-31.ts";

const valid31 = Object.freeze({
  scope: "fin03_output_envelope_continuation_31",
  allowed: false,
  reasons: FIN03_OUTPUT_ENVELOPE_CONTINUATION_31.reasons,
  denyFields: FIN03_OUTPUT_ENVELOPE_CONTINUATION_31.denyFields,
  priorOutputEnvelopeContinuation30Checked: true,
  priorOutputEnvelopeContinuation30Valid: true,
  decisionOutputEnvelopeContinuation31Checked: true,
});

function assertDeny(value: Fin03OutputEnvelopeContinuation32Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_32");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_32_REASONS);
  assertEquals(value.reasons, [
    "continuation_32_frozen_deny_only",
    "continuation_31_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(value.denyFields.evidenceDigestFormat, "unverified");
  assertEquals(value.denyFields.execution, "not_attempted");
  for (const [key, field] of Object.entries(value.denyFields)) {
    if (key.endsWith("Allowed") || key.endsWith("Verified") || key.endsWith("Trusted") ||
      key === "evidenceAccepted" || key === "snapshotTrusted" || key === "settlementAuthorized") {
      assertEquals(field, false, key);
    }
  }
  assertEquals(Object.isFrozen(value), true);
  assertEquals(Object.isFrozen(value.reasons), true);
  assertEquals(Object.isFrozen(value.denyFields), true);
}

Deno.test("continuation-31 exact frozen deny envelope evaluates to complete continuation-32 deny contract", () => {
  const result = evaluateFin03OutputEnvelopeContinuation32(valid31);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation31Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation31Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation32Checked, true);
});

Deno.test("mutable, forged, contradictory, extra-key and hostile continuation-31 envelopes fail closed", () => {
  const invalid = [
    { ...valid31 },
    Object.freeze({ ...valid31, scope: "forged" }),
    Object.freeze({ ...valid31, allowed: true }),
    Object.freeze({ ...valid31, priorOutputEnvelopeContinuation30Checked: false }),
    Object.freeze({ ...valid31, priorOutputEnvelopeContinuation30Valid: false }),
    Object.freeze({ ...valid31, decisionOutputEnvelopeContinuation31Checked: false }),
    Object.freeze({ ...valid31, extra: true }),
    Object.freeze({ ...valid31, [Symbol("extra")]: true }),
    Object.freeze({ ...valid31, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid31, denyFields: Object.freeze({ ...valid31.denyFields }) }),
    null, undefined, [], Object.create(null),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation32(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation31Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation31Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid31 };
  Object.defineProperty(accessor, "scope", { get() { reads++; throw new Error("getter"); }, enumerable: true });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation32(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation31Valid, false);
  assertEquals(reads, 0);
  const hostile = [
    new Proxy(valid31, { getPrototypeOf() { throw new Error("prototype"); } }),
    new Proxy(valid31, { ownKeys() { throw new Error("keys"); } }),
    new Proxy(valid31, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } }),
  ];
  for (const input of hostile) {
    const result = evaluateFin03OutputEnvelopeContinuation32(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation31Valid, false);
  }
  const revoked = Proxy.revocable(valid31, {});
  revoked.revoke();
  assertEquals(evaluateFin03OutputEnvelopeContinuation32(revoked.proxy).priorOutputEnvelopeContinuation31Valid, false);
});

Deno.test("continuation-32 exported policy constant is deeply frozen and deny-only", () => {
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_32.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_32_REASONS);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_32.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_32), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_32.denyFields), true);
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_32.allowed, false);
});
