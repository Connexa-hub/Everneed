import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistency as consistency } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-consistency-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrity as integrity } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrity as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-decision-contract.ts";
const capabilities = ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted",
  "custodyAttestationTrusted","evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed",
  "closureAllowed","evidenceReadAllowed","evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed",
  "receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed",
  "providerCallAllowed","releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed"];
const seed: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision:
    "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny",
  priorEnvelopeIntegrityChecked: true, priorEnvelopeIntegrityValid: true, decisionEnvelopeIntegrityChecked: true,
  evidenceDigestFormat: "unverified", execution: "not_attempted",
  reason: "custody_digest_telemetry_immutable_envelope_integrity_not_verified",
};
for (const key of capabilities) seed[key] = false;
const validPrior = integrity(consistency(Object.freeze({...seed})));
const malformedPrior = integrity(null);
const predecessorKeys = [
  "boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityDecision",
  "priorResultEnvelopeChecked", "priorResultEnvelopeValid", "decisionEnvelopeIntegrityChecked",
  "evidenceDigestFormat", "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
  "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted", "settlementAuthorized",
  "settlementAllowed", "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed",
  "evidencePersistenceAllowed", "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed",
  "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "releaseAllowed",
  "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityDecision,
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const key of capabilities) assertEquals((x as unknown as Record<string, unknown>)[key], false, key);
}
Deno.test("the exact frozen predecessor result envelope is output-checked but remains manual-deny", () => {
  assertEquals(Object.isFrozen(validPrior), true);
  assertEquals(Reflect.ownKeys(validPrior), [...predecessorKeys]);
  const x = decide(validPrior); denied(x);
  assertEquals(x.priorResultEnvelopeIntegrityOutputChecked, true);
  assertEquals(x.priorResultEnvelopeIntegrityOutputValid, true);
  assertEquals(x.decisionResultEnvelopeIntegrityOutputChecked, true);
  assertEquals(x.reason, "custody_digest_integrity_result_envelope_integrity_output_integrity_not_verified");
});
Deno.test("a producer-shaped malformed predecessor remains a deny-only envelope", () => {
  assertEquals(Object.isFrozen(malformedPrior), true);
  const x = decide(malformedPrior); denied(x);
  assertEquals(x.priorResultEnvelopeIntegrityOutputChecked, true);
  assertEquals(x.priorResultEnvelopeIntegrityOutputValid, true);
  assertEquals(x.decisionResultEnvelopeIntegrityOutputChecked, true);
});
Deno.test("mutable clones and contradictory predecessor reason/flags fail closed", () => {
  assertEquals(decide({...validPrior}).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({...validPrior, reason: "malformed_or_hostile_input"}),
    Object.freeze({...validPrior, priorResultEnvelopeChecked: false}),
    Object.freeze({...validPrior, priorResultEnvelopeValid: false}),
    Object.freeze({...validPrior, decisionEnvelopeIntegrityChecked: false}),
    Object.freeze({...validPrior, reason: "custody_digest_integrity_result_envelope_integrity_not_verified", dispatchAllowed: true}),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
});
Deno.test("extra string/symbol keys, accessors and altered prototypes fail closed without getter execution", () => {
  assertEquals(decide(Object.freeze({...validPrior, extra: true})).reason, "malformed_or_hostile_input");
  assertEquals(decide(Object.freeze({...validPrior, [Symbol("extra")]: true})).reason, "malformed_or_hostile_input");
  let reads = 0; const accessor = {...validPrior};
  Object.defineProperty(accessor, "reason", {get() { reads++; throw new Error("getter"); }, enumerable: true});
  assertEquals(decide(Object.freeze(accessor)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const altered = Object.create(null); Object.assign(altered, validPrior); Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
});
Deno.test("hostile proxy traps and forged capabilities fail closed", () => {
  assertEquals(decide(new Proxy(validPrior, {ownKeys() { throw new Error("ownKeys"); }})).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(validPrior, {getOwnPropertyDescriptor() { throw new Error("descriptor"); }})).reason,
    "malformed_or_hostile_input");
  assertEquals(decide(Object.freeze({...validPrior, settlementAuthorized: true})).reason, "malformed_or_hostile_input");
});
