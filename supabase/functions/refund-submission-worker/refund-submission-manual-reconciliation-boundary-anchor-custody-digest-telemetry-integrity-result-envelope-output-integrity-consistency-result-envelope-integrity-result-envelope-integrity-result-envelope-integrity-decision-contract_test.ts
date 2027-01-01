import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistency as consistency } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-consistency-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrity as integrity } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrity as outputIntegrity } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistency as outputConsistency } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyEnvelopeIntegrity as envelopeIntegrity } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-result-envelope-integrity-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyResultEnvelopeIntegrity as priorDecision } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-result-envelope-integrity-result-envelope-integrity-decision-contract.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyResultEnvelopeIntegrityResultEnvelopeIntegrity as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-result-envelope-integrity-result-envelope-integrity-result-envelope-integrity-decision-contract.ts";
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
const p1 = consistency(Object.freeze({...seed}));
const p2 = integrity(p1);
const p3 = outputIntegrity(p2);
const p4 = outputConsistency(p3);
const p5 = envelopeIntegrity(p4);
const validPrior = p5;
const malformedPrior = envelopeIntegrity(outputConsistency({hostile: true}));
const predecessorKeys = [
  "boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyEnvelopeIntegrityDecision",
  "priorOutputIntegrityConsistencyDecisionChecked", "priorOutputIntegrityConsistencyDecisionEnvelopeValid",
  "decisionOutputIntegrityConsistencyEnvelopeIntegrityChecked", "evidenceDigestFormat",
  "authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted",
  "evidenceAccepted", "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "closureAllowed",
  "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
  "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
  "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
  "stagingWriteAllowed", "productionWriteAllowed", "execution", "reason",
] as const;
Deno.test("predecessor producer emits the exact frozen own-key contract consumed here", () => {
  assertEquals(Object.isFrozen(validPrior), true);
  assertEquals(Reflect.ownKeys(validPrior), [...predecessorKeys]);
});
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyResultEnvelopeIntegrityResultEnvelopeIntegrityDecision,
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_output_integrity_consistency_result_envelope_integrity_result_envelope_integrity_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const key of caps) assertEquals((x as unknown as Record<string, unknown>)[key], false, key);
}
Deno.test("valid predecessor result envelope is checked but remains manual-deny", () => {
  const x = decide(validPrior); denied(x);
  assertEquals(x.priorResultEnvelopeIntegrityDecisionChecked, true);
  assertEquals(x.priorResultEnvelopeIntegrityDecisionEnvelopeValid, true);
  assertEquals(x.decisionResultEnvelopeIntegrityBoundaryChecked, true);
  assertEquals(x.reason, "custody_digest_integrity_result_envelope_output_integrity_consistency_result_envelope_integrity_not_verified");
});
Deno.test("producer-shaped malformed-input result is accepted only as a deny envelope", () => {
  const x = decide(malformedPrior); denied(x);
  assertEquals(x.priorResultEnvelopeIntegrityDecisionChecked, true);
  assertEquals(x.priorResultEnvelopeIntegrityDecisionEnvelopeValid, true);
});
Deno.test("mutable, contradictory, extra string/symbol keys and forged capability fail closed", () => {
  assertEquals(decide({...validPrior}).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({...validPrior, reason: "malformed_or_hostile_input"}),
    Object.freeze({...validPrior, priorOutputIntegrityConsistencyDecisionChecked: false}),
    Object.freeze({...validPrior, priorOutputIntegrityConsistencyDecisionEnvelopeValid: false}),
    Object.freeze({...validPrior, decisionOutputIntegrityConsistencyEnvelopeIntegrityChecked: false}),
    Object.freeze({...validPrior, dispatchAllowed: true}),
    Object.freeze({...validPrior, extra: true}),
    Object.freeze({...validPrior, [Symbol("extra")]: true}),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
});
Deno.test("accessors, altered prototypes and hostile proxy traps fail closed without getter execution", () => {
  let reads = 0; const accessor = {...validPrior};
  Object.defineProperty(accessor, "reason", {get() { reads++; throw new Error("getter"); }, enumerable: true});
  assertEquals(decide(Object.freeze(accessor)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const altered = Object.create(null); Object.assign(altered, validPrior); Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(validPrior, {ownKeys() { throw new Error("ownKeys"); }})).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(validPrior, {getOwnPropertyDescriptor() { throw new Error("descriptor"); }})).reason,
    "malformed_or_hostile_input");
});
Deno.test("hostile exception text is not reflected", () => {
  const marker = "hostile-marker-must-not-escape";
  const rejection = decide(new Proxy(validPrior, {ownKeys() { throw new Error(marker); }}));
  assertEquals(rejection.reason, "malformed_or_hostile_input");
  assertEquals(JSON.stringify(rejection).includes(marker), false);
});
