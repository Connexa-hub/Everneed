import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelope as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract-output-envelope-decision-contract.ts";
import { decideFin03OutputEnvelopeContinuation2 as produce304 } from "./fin03-output-envelope-continuation-2.ts";
import { decideFin03OutputEnvelopeContinuation3 as produce306 } from "./fin03-output-envelope-continuation-3.ts";
import { decideFin03OutputEnvelopeContinuation4 as produce308 } from "./fin03-output-envelope-continuation-4.ts";
import { decideFin03OutputEnvelopeContinuation5 as produce309 } from "./fin03-output-envelope-continuation-5.ts";
import { decideFin03OutputEnvelopeContinuation6 as produce310 } from "./fin03-output-envelope-continuation-6.ts";
import { decideFin03OutputEnvelopeContinuation7 as decide } from "./fin03-output-envelope-continuation-7.ts";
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
const valid310 = produce309(valid308);
const valid310 = produce310(valid310);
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
Deno.test("#310 exact frozen continuation-5 output is checked and remains manual-deny", () => {
  assertEquals(Object.isFrozen(valid310), true);
  const result = decide(valid310);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation7Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation7Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation7Checked, true);
  assertEquals(result.reason, "prior_output_envelope_continuation_6_integrity_not_verified");
});
Deno.test("mutable, contradictory, forged and hostile #310 envelopes fail closed", () => {
  assertEquals(decide({ ...valid310 }).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({ ...valid310, reason: "malformed_or_hostile_input" }),
    Object.freeze({ ...valid310, priorOutputEnvelopeContinuation5Checked: false }),
    Object.freeze({ ...valid310, priorOutputEnvelopeContinuation5Valid: false }),
    Object.freeze({ ...valid310, decisionOutputEnvelopeContinuation5Checked: false }),
    Object.freeze({ ...valid310, evidenceDigestFormat: "verified" }),
    Object.freeze({ ...valid310, execution: "completed" }),
    Object.freeze({ ...valid310, dispatchAllowed: true }),
    Object.freeze({ ...valid310, extra: true }),
    Object.freeze({ ...valid310, [Symbol("extra")]: true }),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
  let reads = 0;
  const accessor = { ...valid310 };
  Object.defineProperty(accessor, "reason", { get() { reads++; throw new Error("getter"); }, enumerable: true });
  assertEquals(decide(Object.freeze(accessor)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid310);
  Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(valid310, { ownKeys() { throw new Error("ownKeys"); } })).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(valid310, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } })).reason, "malformed_or_hostile_input");
});
