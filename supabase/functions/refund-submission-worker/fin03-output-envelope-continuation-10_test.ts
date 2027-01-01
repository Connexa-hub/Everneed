import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation10,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_10,
  type Fin03OutputEnvelopeContinuation10Decision,
} from "./fin03-output-envelope-continuation-10.ts";
import { evaluateFin03OutputEnvelopeContinuation9 } from "./fin03-output-envelope-continuation-9.ts";
import { evaluateFin03OutputEnvelopeContinuation8 } from "./fin03-output-envelope-continuation-8.ts";
import { evaluateFin03OutputEnvelopeContinuation7 } from "./fin03-output-envelope-continuation-7.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelope as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract.ts";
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

function assertDeny(value: Fin03OutputEnvelopeContinuation10Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_10");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, [
    "continuation_10_frozen_deny_only",
    "continuation_9_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(value.denyFields, FIN03_OUTPUT_ENVELOPE_CONTINUATION_10.denyFields);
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

Deno.test("continuation-9 exact frozen deny envelope evaluates to the complete continuation-10 deny contract", () => {
  assertEquals(Object.isFrozen(valid9), true);
  const result = evaluateFin03OutputEnvelopeContinuation10(valid9);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation9Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation9Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation10Checked, true);
});

Deno.test("mutable, forged, contradictory and hostile continuation-9 envelopes remain fail-closed", () => {
  const invalid = [
    { ...valid9 },
    Object.freeze({ ...valid9, scope: "fin03_output_envelope_continuation_10" }),
    Object.freeze({ ...valid9, allowed: true }),
    Object.freeze({ ...valid9, priorOutputEnvelopeContinuation9Checked: false }),
    Object.freeze({ ...valid9, priorOutputEnvelopeContinuation9Valid: false }),
    Object.freeze({ ...valid9, decisionOutputEnvelopeContinuation10Checked: false }),
    Object.freeze({ ...valid9, extra: true }),
    Object.freeze({ ...valid9, [Symbol("extra")]: true }),
    Object.freeze({ ...valid9, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid9, denyFields: Object.freeze({ ...valid8.denyFields }) }),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation10(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation9Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation9Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid9 };
  Object.defineProperty(accessor, "scope", {
    get() { reads++; throw new Error("getter"); }, enumerable: true,
  });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation10(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation9Valid, false);
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid9);
  Object.freeze(altered);
  assertEquals(evaluateFin03OutputEnvelopeContinuation10(altered).priorOutputEnvelopeContinuation9Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation10(new Proxy(valid9, {
    ownKeys() { throw new Error("ownKeys"); },
  })).priorOutputEnvelopeContinuation9Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation10(new Proxy(valid9, {
    getOwnPropertyDescriptor() { throw new Error("descriptor"); },
  })).priorOutputEnvelopeContinuation9Valid, false);
});

Deno.test("the exported continuation-10 policy constant is itself deeply frozen", () => {
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_10), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_10.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_10.denyFields), true);
});
