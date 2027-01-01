import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation14,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_14,
  type Fin03OutputEnvelopeContinuation14Decision,
} from "./fin03-output-envelope-continuation-14.ts";
import { evaluateFin03OutputEnvelopeContinuation9 } from "./fin03-output-envelope-continuation-9.ts";
import { evaluateFin03OutputEnvelopeContinuation10 } from "./fin03-output-envelope-continuation-10.ts";
import { evaluateFin03OutputEnvelopeContinuation11 } from "./fin03-output-envelope-continuation-11.ts";
import { evaluateFin03OutputEnvelopeContinuation12 } from "./fin03-output-envelope-continuation-12.ts";
import { evaluateFin03OutputEnvelopeContinuation13 } from "./fin03-output-envelope-continuation-13.ts";
import { evaluateFin03OutputEnvelopeContinuation8 } from "./fin03-output-envelope-continuation-8.ts";
import { evaluateFin03OutputEnvelopeContinuation7 } from "./fin03-output-envelope-continuation-7.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrity as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract.ts";
import { decideFin03OutputEnvelopeContinuation2 as produce304 } from "./fin03-output-envelope-continuation-2.ts";
import { decideFin03OutputEnvelopeContinuation3 as produce306 } from "./fin03-output-envelope-continuation-3.ts";
import { decideFin03OutputEnvelopeContinuation4 as produce308 } from "./fin03-output-envelope-continuation-4.ts";
import { decideFin03OutputEnvelopeContinuation5 as produce309 } from "./fin03-output-envelope-continuation-5.ts";
import { decideFin03OutputEnvelopeContinuation6 as produce310 } from "./fin03-output-envelope-continuation-6.ts";

const seed: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeDecision:
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_output_envelope_integrity_manual_deny",
  priorOutputEnvelopeIntegrityChecked: true, priorOutputEnvelopeIntegrityValid: true,
  decisionOutputEnvelopeIntegrityChecked: true, evidenceDigestFormat: "unverified",
  authorityVerified: false, delegationVerified: false, provenanceTrusted: false, custodyTrusted: false,
  custodyAttestationTrusted: false, evidenceAccepted: false, snapshotTrusted: false, settlementAuthorized: false,
  settlementAllowed: false, closureAllowed: false, evidenceReadAllowed: false, evidenceDisclosureAllowed: false,
  evidencePersistenceAllowed: false, receiptIssueAllowed: false, receiptAcceptanceAllowed: false,
  replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false, dispatchAllowed: false,
  providerCallAllowed: false, releaseAllowed: false, retryAllowed: false, migrationAllowed: false,
  stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted",
  reason: "custody_digest_integrity_result_envelope_integrity_output_integrity_output_envelope_not_verified",
};
const valid303 = produce303(Object.freeze(seed));
const valid304 = produce304(valid303);
const valid306 = produce306(valid304);
const valid308 = produce308(valid306);
const valid309 = produce309(valid308);
const valid310 = produce310(valid309);
const valid7 = evaluateFin03OutputEnvelopeContinuation7(valid310);
const valid8 = evaluateFin03OutputEnvelopeContinuation8(valid7);
const valid9 = evaluateFin03OutputEnvelopeContinuation9(valid8);
const valid10 = evaluateFin03OutputEnvelopeContinuation10(valid9);
const valid11 = evaluateFin03OutputEnvelopeContinuation11(valid10);
const valid12 = evaluateFin03OutputEnvelopeContinuation12(valid11);
const valid13 = evaluateFin03OutputEnvelopeContinuation13(valid12);

function assertDeny(value: Fin03OutputEnvelopeContinuation14Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_14");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, [
    "continuation_14_frozen_deny_only",
    "continuation_13_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(value.denyFields, FIN03_OUTPUT_ENVELOPE_CONTINUATION_14.denyFields);
  assertEquals(Object.isFrozen(value), true);
  assertEquals(Object.isFrozen(value.reasons), true);
  assertEquals(Object.isFrozen(value.denyFields), true);
  assertEquals(value.denyFields.evidenceDigestFormat, "unverified");
  assertEquals(value.denyFields.execution, "not_attempted");
  for (const key of Object.keys(value.denyFields)) {
    if (key.endsWith("Allowed") || key.endsWith("Verified") || key.endsWith("Trusted") ||
      key === "evidenceAccepted" || key === "snapshotTrusted" || key === "settlementAuthorized") {
      assertEquals((value.denyFields as unknown as Record<string, unknown>)[key], false, key);
    }
  }
}

Deno.test("continuation-13 exact frozen deny envelope evaluates to the complete continuation-14 deny contract", () => {
  assertEquals(Object.isFrozen(valid13), true);
  const result = evaluateFin03OutputEnvelopeContinuation14(valid13);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation13Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation13Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation14Checked, true);
});

Deno.test("mutable, forged, contradictory and hostile continuation-13 envelopes remain fail-closed", () => {
  const invalid = [
    { ...valid13 },
    Object.freeze({ ...valid13, scope: "forged_fin03_output_envelope_continuation_13" }),
    Object.freeze({ ...valid13, allowed: true }),
    Object.freeze({ ...valid13, priorOutputEnvelopeContinuation13Checked: false }),
    Object.freeze({ ...valid13, priorOutputEnvelopeContinuation13Valid: false }),
    Object.freeze({ ...valid13, decisionOutputEnvelopeContinuation13Checked: false }),
    Object.freeze({ ...valid13, extra: true }),
    Object.freeze({ ...valid13, [Symbol("extra")]: true }),
    Object.freeze({ ...valid13, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid13, denyFields: Object.freeze({ ...valid10.denyFields }) }),
  ];
  const contradictoryPriorDecision = evaluateFin03OutputEnvelopeContinuation14(
    Object.freeze({ ...valid13, decisionOutputEnvelopeContinuation13Checked: false }),
  );
  assertDeny(contradictoryPriorDecision);
  assertEquals(contradictoryPriorDecision.priorOutputEnvelopeContinuation13Checked, false);
  assertEquals(contradictoryPriorDecision.priorOutputEnvelopeContinuation13Valid, false);
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation14(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation13Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation13Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid13 };
  Object.defineProperty(accessor, "scope", {
    get() { reads++; throw new Error("getter"); }, enumerable: true,
  });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation14(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation13Valid, false);
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid13);
  Object.freeze(altered);
  assertEquals(evaluateFin03OutputEnvelopeContinuation14(altered).priorOutputEnvelopeContinuation13Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation14(new Proxy(valid13, {
    ownKeys() { throw new Error("ownKeys"); },
  })).priorOutputEnvelopeContinuation13Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation14(new Proxy(valid13, {
    getOwnPropertyDescriptor() { throw new Error("descriptor"); },
  })).priorOutputEnvelopeContinuation13Valid, false);
});

Deno.test("the exported continuation-14 policy constant is itself deeply frozen", () => {
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_14), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_14.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_14.denyFields), true);
});

Deno.test("continuation-14 rejects proxies that throw during prototype, frozen-state, or extensibility inspection", () => {
  const hostile = [
    new Proxy(valid13, { getPrototypeOf() { throw new Error("prototype"); } }),
    new Proxy(valid13, { isExtensible() { throw new Error("extensible"); } }),
    new Proxy(valid13, { ownKeys() { throw new Error("keys"); } }),
    new Proxy(valid13, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } }),
  ];
  for (const input of hostile) {
    const result = evaluateFin03OutputEnvelopeContinuation14(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation13Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation13Valid, false);
  }
  const revoked = Proxy.revocable(valid13, {});
  revoked.revoke();
  const revokedResult = evaluateFin03OutputEnvelopeContinuation14(revoked.proxy);
  assertDeny(revokedResult);
  assertEquals(revokedResult.priorOutputEnvelopeContinuation13Valid, false);
});
