import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityOutputEnvelope as priorIntegrity } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract-output-envelope-decision-contract.ts";
import { decideFin03OutputEnvelopeContinuation2 as decide } from "./fin03-output-envelope-continuation-2.ts";
const caps = ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed","evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed","releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed"];
const priorSeed: Record<string, unknown> = {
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
const prior = priorIntegrity(Object.freeze(priorSeed));
const expectedKeys = [
  "boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityDecision",
  "priorOutputEnvelopeIntegrityChecked","priorOutputEnvelopeIntegrityValid","decisionOutputEnvelopeIntegrityChecked",
  "evidenceDigestFormat","authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted",
  "custodyAttestationTrusted","evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed",
  "closureAllowed","evidenceReadAllowed","evidenceDisclosureAllowed","evidencePersistenceAllowed",
  "receiptIssueAllowed","receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed",
  "notificationAllowed","dispatchAllowed","providerCallAllowed","releaseAllowed","retryAllowed",
  "migrationAllowed","stagingWriteAllowed","productionWriteAllowed","execution","reason",
] as const;
function assertDeny(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrityContinuationDecision,
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_output_envelope_integrity_continuation_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const key of caps) assertEquals((x as unknown as Record<string, unknown>)[key], false, key);
}
Deno.test("#303 exact frozen output envelope is checked and remains manual-deny", () => {
  assertEquals(Object.isFrozen(prior), true);
  assertEquals(Reflect.ownKeys(prior), [...expectedKeys]);
  const result = decide(prior);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeIntegrityContinuationChecked, true);
  assertEquals(result.priorOutputEnvelopeIntegrityContinuationValid, true);
  assertEquals(result.decisionOutputEnvelopeIntegrityContinuationChecked, true);
  assertEquals(result.reason, "prior_output_envelope_integrity_continuation_not_verified");
});
Deno.test("mutable, contradictory and hostile #303 envelopes fail closed", () => {
  assertEquals(decide({ ...prior }).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({ ...prior, reason: "malformed_or_hostile_input" }),
    Object.freeze({ ...prior, priorOutputEnvelopeIntegrityChecked: false }),
    Object.freeze({ ...prior, priorOutputEnvelopeIntegrityValid: false }),
    Object.freeze({ ...prior, decisionOutputEnvelopeIntegrityChecked: false }),
    Object.freeze({ ...prior, evidenceDigestFormat: "verified" }),
    Object.freeze({ ...prior, execution: "completed" }),
    Object.freeze({ ...prior, dispatchAllowed: true }),
    Object.freeze({ ...prior, extra: true }),
    Object.freeze({ ...prior, [Symbol("extra")]: true }),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
  let reads = 0;
  const accessor = { ...prior };
  Object.defineProperty(accessor, "reason", { get() { reads++; throw new Error("getter"); }, enumerable: true });
  assertEquals(decide(Object.freeze(accessor)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, prior);
  Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(prior, { ownKeys() { throw new Error("ownKeys"); } })).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(prior, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } })).reason, "malformed_or_hostile_input");
});
