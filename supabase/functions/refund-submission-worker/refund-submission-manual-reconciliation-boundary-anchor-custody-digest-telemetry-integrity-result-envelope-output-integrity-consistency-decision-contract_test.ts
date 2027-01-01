import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistency as consistency } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-consistency-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrity as integrity } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrity as outputIntegrity } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistency as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-decision-contract.ts";
const caps = ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted",
  "evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed",
  "evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed",
  "replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed",
  "releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed"];
const seed: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision:
    "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny",
  priorEnvelopeIntegrityChecked: true, priorEnvelopeIntegrityValid: true, decisionEnvelopeIntegrityChecked: true,
  evidenceDigestFormat: "unverified", execution: "not_attempted",
  reason: "custody_digest_telemetry_immutable_envelope_integrity_not_verified",
};
for (const key of caps) seed[key] = false;
const consistent = consistency(Object.freeze({...seed}));
const integrityResult = integrity(consistent);
const validOutput = outputIntegrity(integrityResult);
const malformedOutput = outputIntegrity({hostile: true});
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyDecision,
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_output_integrity_consistency_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified"); assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const key of caps) assertEquals((x as unknown as Record<string, unknown>)[key], false, key);
}
Deno.test("valid output-integrity decision envelope is consistency-checked but remains manual-deny", () => {
  const x = decide(validOutput); denied(x);
  assertEquals(x.priorOutputIntegrityDecisionChecked, true);
  assertEquals(x.priorOutputIntegrityDecisionEnvelopeValid, true);
  assertEquals(x.decisionOutputIntegrityConsistencyChecked, true);
  assertEquals(x.reason, "custody_digest_integrity_result_envelope_output_integrity_not_verified");
});
Deno.test("well-formed malformed-input output is accepted only as a deny envelope", () => {
  const x = decide(malformedOutput); denied(x);
  assertEquals(x.priorOutputIntegrityDecisionChecked, true);
  assertEquals(x.priorOutputIntegrityDecisionEnvelopeValid, true);
});
Deno.test("mutable clones, contradictory flags/reasons and forged capabilities fail closed", () => {
  assertEquals(decide({...validOutput}).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({...validOutput, reason: "malformed_or_hostile_input"}),
    Object.freeze({...validOutput, priorOutputEnvelopeChecked: false}),
    Object.freeze({...validOutput, priorOutputEnvelopeValid: false}),
    Object.freeze({...validOutput, decisionOutputEnvelopeIntegrityChecked: false}),
    Object.freeze({...validOutput, dispatchAllowed: true}),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
});
Deno.test("extra string/symbol keys, accessors, altered prototypes and hostile proxies fail closed", () => {
  assertEquals(decide(Object.freeze({...validOutput, extra: true})).reason, "malformed_or_hostile_input");
  assertEquals(decide(Object.freeze({...validOutput, [Symbol("extra")]: true})).reason, "malformed_or_hostile_input");
  let reads = 0; const getter = {...validOutput};
  Object.defineProperty(getter, "reason", {get() { reads++; throw new Error("getter"); }, enumerable: true});
  assertEquals(decide(Object.freeze(getter)).reason, "malformed_or_hostile_input"); assertEquals(reads, 0);
  const altered = Object.create(null); Object.assign(altered, validOutput); Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(validOutput, {ownKeys() { throw new Error("ownKeys"); }})).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(validOutput, {getOwnPropertyDescriptor() { throw new Error("descriptor"); }})).reason,
    "malformed_or_hostile_input");
});
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-result-envelope-integrity-decision-contract_test.ts";
