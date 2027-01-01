import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation9,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_9,
  type Fin03OutputEnvelopeContinuation9Decision,
} from "./fin03-output-envelope-continuation-9.ts";
import { evaluateFin03OutputEnvelopeContinuation8 } from "./fin03-output-envelope-continuation-8.ts";
import { evaluateFin03OutputEnvelopeContinuation7 } from "./fin03-output-envelope-continuation-7.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelope as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract-output-envelope-decision-contract.ts";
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

function assertDeny(value: Fin03OutputEnvelopeContinuation9Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_9");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, [
    "continuation_9_frozen_deny_only",
    "continuation_8_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(value.denyFields, FIN03_OUTPUT_ENVELOPE_CONTINUATION_9.denyFields);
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
Deno.test("#8 exact frozen deny envelope evaluates to the complete continuation-9 deny contract", () => {
  assertEquals(Object.isFrozen(valid8), true);
  const result = evaluateFin03OutputEnvelopeContinuation9(valid8);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation8Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation8Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation9Checked, true);
});
Deno.test("mutable, forged, contradictory and hostile #8 envelopes remain fail-closed", () => {
  const invalid = [
    { ...valid8 },
    Object.freeze({ ...valid8, scope: "fin03_output_envelope_continuation_9" }),
    Object.freeze({ ...valid8, allowed: true }),
    Object.freeze({ ...valid8, priorOutputEnvelopeContinuation8Checked: false }),
    Object.freeze({ ...valid8, priorOutputEnvelopeContinuation8Valid: false }),
    Object.freeze({ ...valid8, decisionOutputEnvelopeContinuation9Checked: false }),
    Object.freeze({ ...valid8, extra: true }),
    Object.freeze({ ...valid8, [Symbol("extra")]: true }),
    Object.freeze({ ...valid8, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid8, denyFields: Object.freeze({ ...valid7.denyFields }) }),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation9(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation8Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation8Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid8 };
  Object.defineProperty(accessor, "scope", {
    get() { reads++; throw new Error("getter"); }, enumerable: true,
  });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation9(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation8Valid, false);
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid8);
  Object.freeze(altered);
  assertEquals(evaluateFin03OutputEnvelopeContinuation9(altered).priorOutputEnvelopeContinuation8Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation9(new Proxy(valid8, {
    ownKeys() { throw new Error("ownKeys"); },
  })).priorOutputEnvelopeContinuation8Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation9(new Proxy(valid8, {
    getOwnPropertyDescriptor() { throw new Error("descriptor"); },
  })).priorOutputEnvelopeContinuation8Valid, false);
});
Deno.test("the exported continuation-9 policy constant is itself deeply frozen", () => {
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_9), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_9.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_9.denyFields), true);
});
