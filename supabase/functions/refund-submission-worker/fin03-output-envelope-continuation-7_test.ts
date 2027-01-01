import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation7,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_7,
  type Fin03OutputEnvelopeContinuation7Decision,
} from "./fin03-output-envelope-continuation-7.ts";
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

function assertDeny(value: Fin03OutputEnvelopeContinuation7Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_7");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, [
    "continuation_7_frozen_deny_only",
    "continuation_6_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(value.denyFields, FIN03_OUTPUT_ENVELOPE_CONTINUATION_7.denyFields);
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
Deno.test("#310 exact frozen continuation-6 output evaluates to the complete continuation-7 deny contract", () => {
  assertEquals(Object.isFrozen(valid310), true);
  const result = evaluateFin03OutputEnvelopeContinuation7(valid310);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation6Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation6Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation7Checked, true);
});
Deno.test("mutable, contradictory, forged and hostile #310 envelopes remain fail-closed", () => {
  const invalid = [
    { ...valid310 },
    Object.freeze({ ...valid310, reason: "malformed_or_hostile_input" }),
    Object.freeze({ ...valid310, priorOutputEnvelopeContinuation6Checked: false }),
    Object.freeze({ ...valid310, priorOutputEnvelopeContinuation6Valid: false }),
    Object.freeze({ ...valid310, decisionOutputEnvelopeContinuation6Checked: false }),
    Object.freeze({ ...valid310, evidenceDigestFormat: "verified" }),
    Object.freeze({ ...valid310, execution: "completed" }),
    Object.freeze({ ...valid310, dispatchAllowed: true }),
    Object.freeze({ ...valid310, extra: true }),
    Object.freeze({ ...valid310, [Symbol("extra")]: true }),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation7(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation6Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation6Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid310 };
  Object.defineProperty(accessor, "reason", { get() { reads++; throw new Error("getter"); }, enumerable: true });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation7(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation6Valid, false);
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid310);
  Object.freeze(altered);
  assertEquals(evaluateFin03OutputEnvelopeContinuation7(altered).priorOutputEnvelopeContinuation6Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation7(new Proxy(valid310, {
    ownKeys() { throw new Error("ownKeys"); },
  })).priorOutputEnvelopeContinuation6Valid, false);
  assertEquals(evaluateFin03OutputEnvelopeContinuation7(new Proxy(valid310, {
    getOwnPropertyDescriptor() { throw new Error("descriptor"); },
  })).priorOutputEnvelopeContinuation6Valid, false);
});
Deno.test("the exported continuation-7 policy constant is itself deeply frozen", () => {
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_7), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_7.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_7.denyFields), true);
});
