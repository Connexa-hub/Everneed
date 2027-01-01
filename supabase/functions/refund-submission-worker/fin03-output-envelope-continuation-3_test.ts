import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelope as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract-output-envelope-decision-contract.ts";
import { decideFin03OutputEnvelopeContinuation2 as produce304 } from "./fin03-output-envelope-continuation-2.ts";
import { decideFin03OutputEnvelopeContinuation3 as decide } from "./fin03-output-envelope-continuation-3.ts";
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
const from303 = produce303(Object.freeze(seed));
const valid304 = produce304(from303);
const malformed304 = produce304({});
const caps = [
  "authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted",
  "evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed",
  "evidenceReadAllowed","evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed",
  "receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed",
  "providerCallAllowed","releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed",
];
function assertDeny(value: ReturnType<typeof decide>) {
  assertEquals(value.evidenceDigestFormat, "unverified");
  assertEquals(value.execution, "not_attempted");
  assertEquals(Object.isFrozen(value), true);
  for (const key of caps) assertEquals((value as unknown as Record<string, unknown>)[key], false, key);
}
Deno.test("#304 exact frozen continuation output is checked and remains manual-deny", () => {
  assertEquals(Object.isFrozen(valid304), true);
  const result = decide(valid304);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation3Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation3Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation3Checked, true);
  assertEquals(result.reason, "prior_output_envelope_continuation_integrity_not_verified");
});
Deno.test("#304 frozen malformed-input output is integrity-checked but remains manual-deny", () => {
  assertEquals(malformed304.reason, "malformed_or_hostile_input");
  const result = decide(malformed304);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation3Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation3Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation3Checked, true);
});
Deno.test("mutable, contradictory, forged and hostile #304 envelopes fail closed", () => {
  assertEquals(decide({ ...valid304 }).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({ ...valid304, reason: "malformed_or_hostile_input" }),
    Object.freeze({ ...valid304, priorOutputEnvelopeIntegrityContinuationChecked: false }),
    Object.freeze({ ...valid304, priorOutputEnvelopeIntegrityContinuationValid: false }),
    Object.freeze({ ...valid304, decisionOutputEnvelopeIntegrityContinuationChecked: false }),
    Object.freeze({ ...valid304, evidenceDigestFormat: "verified" }),
    Object.freeze({ ...valid304, execution: "completed" }),
    Object.freeze({ ...valid304, dispatchAllowed: true }),
    Object.freeze({ ...valid304, extra: true }),
    Object.freeze({ ...valid304, [Symbol("extra")]: true }),
    Object.freeze({ ...malformed304, priorOutputEnvelopeIntegrityContinuationChecked: true }),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
  let reads = 0;
  const accessor = { ...valid304 };
  Object.defineProperty(accessor, "reason", { get() { reads++; throw new Error("getter"); }, enumerable: true });
  assertEquals(decide(Object.freeze(accessor)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid304);
  Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(valid304, { ownKeys() { throw new Error("ownKeys"); } })).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(valid304, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } })).reason, "malformed_or_hostile_input");
});
