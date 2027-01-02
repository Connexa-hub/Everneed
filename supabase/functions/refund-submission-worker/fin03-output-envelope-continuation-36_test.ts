import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation36,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_36,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_36_REASONS,
  type Fin03OutputEnvelopeContinuation36Decision,
} from "./fin03-output-envelope-continuation-36.ts";
import { FIN03_OUTPUT_ENVELOPE_CONTINUATION_35 } from "./fin03-output-envelope-continuation-35.ts";

const valid35 = Object.freeze({
  scope: "fin03_output_envelope_continuation_35",
  allowed: false,
  reasons: FIN03_OUTPUT_ENVELOPE_CONTINUATION_35.reasons,
  denyFields: FIN03_OUTPUT_ENVELOPE_CONTINUATION_35.denyFields,
  priorOutputEnvelopeContinuation34Checked: true,
  priorOutputEnvelopeContinuation34Valid: true,
  decisionOutputEnvelopeContinuation35Checked: true,
});

function assertDeny(value: Fin03OutputEnvelopeContinuation36Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_36");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_36_REASONS);
  assertEquals(value.reasons, [
    "continuation_36_frozen_deny_only",
    "continuation_35_frozen_deny_only",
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

Deno.test("continuation-35 exact frozen deny envelope evaluates to complete continuation-36 deny contract", () => {
  const result = evaluateFin03OutputEnvelopeContinuation36(valid35);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation35Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation35Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation36Checked, true);
});

Deno.test("mutable, forged, contradictory and hostile continuation-35 envelopes fail closed", () => {
  const invalid = [
    { ...valid35 },
    Object.freeze({ ...valid35, scope: "forged" }),
    Object.freeze({ ...valid35, allowed: true }),
    Object.freeze({ ...valid35, priorOutputEnvelopeContinuation34Checked: false }),
    Object.freeze({ ...valid35, priorOutputEnvelopeContinuation34Valid: false }),
    Object.freeze({ ...valid35, decisionOutputEnvelopeContinuation35Checked: false }),
    Object.freeze({ ...valid35, extra: true }),
    Object.freeze({ ...valid35, [Symbol("extra")]: true }),
    Object.freeze({ ...valid35, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid35, denyFields: Object.freeze({ ...valid35.denyFields }) }),
    null, undefined, [], Object.create(null),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation36(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation35Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation35Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid35 };
  Object.defineProperty(accessor, "scope", {
    get() { reads++; throw new Error("getter"); },
    enumerable: true,
  });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation36(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation35Valid, false);
  assertEquals(reads, 0);
  const hostile = [
    new Proxy(valid35, { getPrototypeOf() { throw new Error("prototype"); } }),
    new Proxy(valid35, { ownKeys() { throw new Error("keys"); } }),
    new Proxy(valid35, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } }),
  ];
  for (const input of hostile) {
    const result = evaluateFin03OutputEnvelopeContinuation36(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation35Valid, false);
  }
  const revoked = Proxy.revocable(valid35, {});
  revoked.revoke();
  assertEquals(
    evaluateFin03OutputEnvelopeContinuation36(revoked.proxy).priorOutputEnvelopeContinuation35Valid,
    false,
  );
});

Deno.test("continuation-36 exported policy constant is frozen and deny-only", () => {
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_36.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_36_REASONS);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_36.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_36), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_36.denyFields), true);
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_36.allowed, false);
});
