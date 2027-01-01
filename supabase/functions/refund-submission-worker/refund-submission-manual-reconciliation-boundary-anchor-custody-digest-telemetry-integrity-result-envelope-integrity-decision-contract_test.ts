import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistency as consistency } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-consistency-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrity as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-decision-contract.ts";
const caps = ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed","evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed","releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed"];
const priorInput: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision: "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny",
  priorEnvelopeIntegrityChecked: true, priorEnvelopeIntegrityValid: true, decisionEnvelopeIntegrityChecked: true,
  evidenceDigestFormat: "unverified", execution: "not_attempted",
  reason: "custody_digest_telemetry_immutable_envelope_integrity_not_verified",
};
for (const key of caps) priorInput[key] = false;
const validPrior = consistency(Object.freeze({...priorInput}));
const malformedPrior = consistency(Object.freeze({...priorInput, reason: "unexpected"}));
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityDecision,
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified"); assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const key of caps) assertEquals((x as unknown as Record<string, unknown>)[key], false, key);
}
Deno.test("valid preceding result envelope is integrity-checked but remains manual-deny", () => {
  const x = decide(validPrior); denied(x);
  assertEquals(x.priorResultEnvelopeChecked, true); assertEquals(x.priorResultEnvelopeValid, true);
  assertEquals(x.decisionEnvelopeIntegrityChecked, true);
  assertEquals(x.reason, "custody_digest_integrity_result_envelope_integrity_not_verified");
});
Deno.test("well-formed preceding malformed-input result is accepted only as a deny envelope", () => {
  const x = decide(malformedPrior); denied(x);
  assertEquals(x.priorResultEnvelopeChecked, true); assertEquals(x.priorResultEnvelopeValid, true);
});
Deno.test("mutable clones and contradictory reason/flag states fail closed", () => {
  assertEquals(decide({...validPrior}).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({...validPrior, reason: "malformed_or_hostile_input"}),
    Object.freeze({...validPrior, priorIntegrityDecisionChecked: false}),
    Object.freeze({...validPrior, priorIntegrityDecisionEnvelopeValid: false}),
    Object.freeze({...validPrior, decisionEnvelopeConsistencyChecked: false}),
    Object.freeze({...validPrior, reason: "custody_digest_telemetry_integrity_result_envelope_consistency_not_verified", dispatchAllowed: true}),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
});
Deno.test("extra string/symbol keys, accessors and altered prototypes fail closed", () => {
  assertEquals(decide(Object.freeze({...validPrior, extra: true})).reason, "malformed_or_hostile_input");
  assertEquals(decide(Object.freeze({...validPrior, [Symbol("extra")]: true})).reason, "malformed_or_hostile_input");
  let reads = 0; const getter = {...validPrior};
  Object.defineProperty(getter, "reason", {get() { reads++; throw new Error("getter"); }, enumerable: true});
  assertEquals(decide(Object.freeze(getter)).reason, "malformed_or_hostile_input"); assertEquals(reads, 0);
  const altered = Object.create(null); Object.assign(altered, validPrior); Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
});
Deno.test("hostile proxy traps and forged capabilities fail closed", () => {
  assertEquals(decide(new Proxy(validPrior, {ownKeys() { throw new Error("ownKeys"); }})).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(validPrior, {getOwnPropertyDescriptor() { throw new Error("descriptor"); }})).reason, "malformed_or_hostile_input");
  assertEquals(decide(Object.freeze({...validPrior, settlementAuthorized: true})).reason, "malformed_or_hostile_input");
});
\nimport "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-decision-contract_test.ts";\n