import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation35,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_35,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_35_REASONS,
  type Fin03OutputEnvelopeContinuation35Decision,
} from "./fin03-output-envelope-continuation-35.ts";
import { FIN03_OUTPUT_ENVELOPE_CONTINUATION_34 } from "./fin03-output-envelope-continuation-34.ts";

const valid33 = Object.freeze({
  scope: "fin03_output_envelope_continuation_34",
  allowed: false,
  reasons: FIN03_OUTPUT_ENVELOPE_CONTINUATION_34.reasons,
  denyFields: FIN03_OUTPUT_ENVELOPE_CONTINUATION_34.denyFields,
  priorOutputEnvelopeContinuation32Checked: true,
  priorOutputEnvelopeContinuation32Valid: true,
  decisionOutputEnvelopeContinuation34Checked: true,
});

function assertDeny(value: Fin03OutputEnvelopeContinuation35Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_35");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_35_REASONS);
  assertEquals(value.reasons, [
    "continuation_35_frozen_deny_only",
    "continuation_34_frozen_deny_only",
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

Deno.test("continuation-34 exact frozen deny envelope evaluates to complete continuation-35 deny contract", () => {
  const result = evaluateFin03OutputEnvelopeContinuation35(valid33);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation34Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation34Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation35Checked, true);
});

Deno.test("mutable, forged, contradictory and hostile continuation-34 envelopes fail closed", () => {
  const invalid = [
    { ...valid33 },
    Object.freeze({ ...valid33, scope: "forged" }),
    Object.freeze({ ...valid33, allowed: true }),
    Object.freeze({ ...valid33, priorOutputEnvelopeContinuation32Checked: false }),
    Object.freeze({ ...valid33, priorOutputEnvelopeContinuation32Valid: false }),
    Object.freeze({ ...valid33, decisionOutputEnvelopeContinuation34Checked: false }),
    Object.freeze({ ...valid33, extra: true }),
    Object.freeze({ ...valid33, [Symbol("extra")]: true }),
    Object.freeze({ ...valid33, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid33, denyFields: Object.freeze({ ...valid33.denyFields }) }),
    null, undefined, [], Object.create(null),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation35(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation34Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation34Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid33 };
  Object.defineProperty(accessor, "scope", {
    get() { reads++; throw new Error("getter"); },
    enumerable: true,
  });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation35(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation34Valid, false);
  assertEquals(reads, 0);
  const hostile = [
    new Proxy(valid33, { getPrototypeOf() { throw new Error("prototype"); } }),
    new Proxy(valid33, { ownKeys() { throw new Error("keys"); } }),
    new Proxy(valid33, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } }),
  ];
  for (const input of hostile) {
    const result = evaluateFin03OutputEnvelopeContinuation35(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation34Valid, false);
  }
  const revoked = Proxy.revocable(valid33, {});
  revoked.revoke();
  assertEquals(
    evaluateFin03OutputEnvelopeContinuation35(revoked.proxy).priorOutputEnvelopeContinuation34Valid,
    false,
  );
});

Deno.test("continuation-35 exported policy constant is frozen and deny-only", () => {
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_35.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_35_REASONS);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_35.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_35), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_35.denyFields), true);
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_35.allowed, false);
});
