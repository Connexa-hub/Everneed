import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelope as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract-output-envelope-decision-contract.ts";
import { decideFin03OutputEnvelopeContinuation2 as produce304 } from "./fin03-output-envelope-continuation-2.ts";
import { decideFin03OutputEnvelopeContinuation3 as produce306 } from "./fin03-output-envelope-continuation-3.ts";
import { decideFin03OutputEnvelopeContinuation4 as decide } from "./fin03-output-envelope-continuation-4.ts";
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
const malformed306 = produce306({});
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
Deno.test("#306 exact frozen continuation-3 output is checked and remains manual-deny", () => {
  assertEquals(Object.isFrozen(valid306), true);
  const result = decide(valid306);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation4Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation4Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation4Checked, true);
  assertEquals(result.reason, "prior_output_envelope_continuation_3_integrity_not_verified");
});
Deno.test("#306 frozen malformed-input output is checked and remains manual-deny", () => {
  assertEquals(malformed306.reason, "malformed_or_hostile_input");
  const result = decide(malformed306);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation4Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation4Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation4Checked, true);
});
Deno.test("mutable, contradictory, forged and hostile #306 envelopes fail closed", () => {
  assertEquals(decide({ ...valid306 }).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({ ...valid306, reason: "malformed_or_hostile_input" }),
    Object.freeze({ ...valid306, priorOutputEnvelopeContinuation3Checked: false }),
    Object.freeze({ ...valid306, priorOutputEnvelopeContinuation3Valid: false }),
    Object.freeze({ ...valid306, decisionOutputEnvelopeContinuation3Checked: false }),
    Object.freeze({ ...valid306, evidenceDigestFormat: "verified" }),
    Object.freeze({ ...valid306, execution: "completed" }),
    Object.freeze({ ...valid306, dispatchAllowed: true }),
    Object.freeze({ ...valid306, extra: true }),
    Object.freeze({ ...valid306, [Symbol("extra")]: true }),
    Object.freeze({ ...malformed306, priorOutputEnvelopeContinuation3Checked: true }),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
  let reads = 0;
  const accessor = { ...valid306 };
  Object.defineProperty(accessor, "reason", { get() { reads++; throw new Error("getter"); }, enumerable: true });
  assertEquals(decide(Object.freeze(accessor)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid306);
  Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(valid306, { ownKeys() { throw new Error("ownKeys"); } })).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(valid306, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } })).reason, "malformed_or_hostile_input");
});
