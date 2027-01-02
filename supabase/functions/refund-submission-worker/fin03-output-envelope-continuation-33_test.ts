import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation33,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_33,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_33_REASONS,
  type Fin03OutputEnvelopeContinuation33Decision,
} from "./fin03-output-envelope-continuation-33.ts";
import { FIN03_OUTPUT_ENVELOPE_CONTINUATION_32 } from "./fin03-output-envelope-continuation-32.ts";

const valid32 = Object.freeze({
  scope: "fin03_output_envelope_continuation_32",
  allowed: false,
  reasons: FIN03_OUTPUT_ENVELOPE_CONTINUATION_32.reasons,
  denyFields: FIN03_OUTPUT_ENVELOPE_CONTINUATION_32.denyFields,
  priorOutputEnvelopeContinuation31Checked: true,
  priorOutputEnvelopeContinuation31Valid: true,
  decisionOutputEnvelopeContinuation32Checked: true,
});

function assertDeny(value: Fin03OutputEnvelopeContinuation33Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_33");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_33_REASONS);
  assertEquals(value.reasons, [
    "continuation_33_frozen_deny_only",
    "continuation_32_frozen_deny_only",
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

Deno.test("continuation-32 exact frozen deny envelope evaluates to complete continuation-33 deny contract", () => {
  const result = evaluateFin03OutputEnvelopeContinuation33(valid32);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation32Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation32Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation33Checked, true);
});

Deno.test("mutable, forged, contradictory and hostile continuation-32 envelopes fail closed", () => {
  const invalid = [
    { ...valid32 },
    Object.freeze({ ...valid32, scope: "forged" }),
    Object.freeze({ ...valid32, allowed: true }),
    Object.freeze({ ...valid32, priorOutputEnvelopeContinuation31Checked: false }),
    Object.freeze({ ...valid32, priorOutputEnvelopeContinuation31Valid: false }),
    Object.freeze({ ...valid32, decisionOutputEnvelopeContinuation32Checked: false }),
    Object.freeze({ ...valid32, extra: true }),
    Object.freeze({ ...valid32, [Symbol("extra")]: true }),
    Object.freeze({ ...valid32, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid32, denyFields: Object.freeze({ ...valid32.denyFields }) }),
    null, undefined, [], Object.create(null),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation33(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation32Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation32Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid32 };
  Object.defineProperty(accessor, "scope", {
    get() { reads++; throw new Error("getter"); },
    enumerable: true,
  });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation33(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation32Valid, false);
  assertEquals(reads, 0);
  const hostile = [
    new Proxy(valid32, { getPrototypeOf() { throw new Error("prototype"); } }),
    new Proxy(valid32, { ownKeys() { throw new Error("keys"); } }),
    new Proxy(valid32, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } }),
  ];
  for (const input of hostile) {
    const result = evaluateFin03OutputEnvelopeContinuation33(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation32Valid, false);
  }
  const revoked = Proxy.revocable(valid32, {});
  revoked.revoke();
  assertEquals(
    evaluateFin03OutputEnvelopeContinuation33(revoked.proxy).priorOutputEnvelopeContinuation32Valid,
    false,
  );
});

Deno.test("continuation-33 exported policy constant is frozen and deny-only", () => {
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_33.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_33_REASONS);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_33.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_33), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_33.denyFields), true);
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_33.allowed, false);
});
