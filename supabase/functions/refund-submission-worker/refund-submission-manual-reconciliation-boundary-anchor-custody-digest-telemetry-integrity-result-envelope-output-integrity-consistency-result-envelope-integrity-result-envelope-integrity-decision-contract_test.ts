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
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyResultEnvelopeIntegrity as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-result-envelope-integrity-result-envelope-integrity-decision-contract.ts";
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
const consistencyResult = consistency(Object.freeze({...seed}));
const integrityResult = integrity(consistencyResult);
const outputIntegrityResult = outputIntegrity(integrityResult);
const outputConsistencyResult = outputConsistency(outputIntegrityResult);
const priorValid = envelopeIntegrity(outputConsistencyResult);
const priorMalformed = envelopeIntegrity(outputConsistency({hostile: true}));
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeOutputIntegrityConsistencyResultEnvelopeIntegrityDecision,
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_output_integrity_consistency_result_envelope_integrity_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const key of caps) assertEquals((x as unknown as Record<string, unknown>)[key], false, key);
}
Deno.test("valid predecessor envelope is checked but remains manual-deny", () => {
  const x = decide(priorValid); denied(x);
  assertEquals(x.priorOutputIntegrityConsistencyEnvelopeIntegrityDecisionChecked, true);
  assertEquals(x.priorOutputIntegrityConsistencyEnvelopeIntegrityDecisionEnvelopeValid, true);
  assertEquals(x.decisionOutputIntegrityConsistencyResultEnvelopeIntegrityChecked, true);
  assertEquals(x.reason, "custody_digest_integrity_result_envelope_output_integrity_consistency_result_envelope_integrity_not_verified");
});
Deno.test("producer-shaped malformed-input denial is accepted only as a deny envelope", () => {
  const x = decide(priorMalformed); denied(x);
  assertEquals(x.priorOutputIntegrityConsistencyEnvelopeIntegrityDecisionChecked, true);
  assertEquals(x.priorOutputIntegrityConsistencyEnvelopeIntegrityDecisionEnvelopeValid, true);
});
Deno.test("mutable, contradictory, extra-key, symbol-key and capability-forged inputs fail closed", () => {
  assertEquals(decide({...priorValid}).reason, "malformed_or_hostile_input");
  for (const input of [
    Object.freeze({...priorValid, reason: "malformed_or_hostile_input"}),
    Object.freeze({...priorValid, priorOutputIntegrityConsistencyDecisionChecked: false}),
    Object.freeze({...priorValid, priorOutputIntegrityConsistencyDecisionEnvelopeValid: false}),
    Object.freeze({...priorValid, decisionOutputIntegrityConsistencyEnvelopeIntegrityChecked: false}),
    Object.freeze({...priorValid, dispatchAllowed: true}),
    Object.freeze({...priorValid, extra: true}),
    Object.freeze({...priorValid, [Symbol("extra")]: true}),
  ]) assertEquals(decide(input).reason, "malformed_or_hostile_input");
});
Deno.test("accessors are not invoked; altered prototypes and hostile proxies fail closed", () => {
  let reads = 0; const accessor = {...priorValid};
  Object.defineProperty(accessor, "reason", {get() { reads++; throw new Error("getter"); }, enumerable: true});
  assertEquals(decide(Object.freeze(accessor)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const altered = Object.create(null); Object.assign(altered, priorValid); Object.freeze(altered);
  assertEquals(decide(altered).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(priorValid, {ownKeys() { throw new Error("ownKeys"); }})).reason, "malformed_or_hostile_input");
  assertEquals(decide(new Proxy(priorValid, {getOwnPropertyDescriptor() { throw new Error("descriptor"); }})).reason,
    "malformed_or_hostile_input");
});
Deno.test("hostile rejection never reflects attacker-controlled exception text", () => {
  const marker = "hostile-marker-must-not-escape";
  const rejection = decide(new Proxy(priorValid, {ownKeys() { throw new Error(marker); }}));
  assertEquals(rejection.reason, "malformed_or_hostile_input");
  assertEquals(JSON.stringify(rejection).includes(marker), false);
});
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-output-integrity-consistency-result-envelope-integrity-result-envelope-integrity-result-envelope-integrity-decision-contract_test.ts";
