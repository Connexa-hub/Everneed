import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistency as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-consistency-decision-contract.ts";
const caps = [
  "authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted",
  "evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed",
  "evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed",
  "replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed",
  "releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed",
];
const base: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision:
    "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny",
  priorEnvelopeIntegrityChecked: true, priorEnvelopeIntegrityValid: true, decisionEnvelopeIntegrityChecked: true,
  evidenceDigestFormat: "unverified", execution: "not_attempted",
  reason: "custody_digest_telemetry_immutable_envelope_integrity_not_verified",
};
for (const key of caps) base[key] = false;
const valid = Object.freeze({...base});
function run(value: unknown = valid) { return decide(value); }
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeConsistencyDecision,
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_consistency_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const [key, value] of Object.entries(x)) {
    if (typeof value === "boolean" && (key.endsWith("Allowed") || caps.includes(key))) assertEquals(value, false, key);
  }
}
Deno.test("frozen valid integrity result envelope remains manual-deny", () => {
  const x = run(); denied(x);
  assertEquals(x.priorIntegrityDecisionChecked, true);
  assertEquals(x.priorIntegrityDecisionEnvelopeValid, true);
  assertEquals(x.decisionEnvelopeConsistencyChecked, true);
});
Deno.test("both well-formed malformed-input outcomes remain manual-deny", () => {
  const structurallyMalformed = Object.freeze({...base, priorEnvelopeIntegrityChecked: false,
    priorEnvelopeIntegrityValid: false, decisionEnvelopeIntegrityChecked: false, reason: "malformed_or_hostile_input"});
  const logicallyMalformed = Object.freeze({...base, priorEnvelopeIntegrityValid: false,
    decisionEnvelopeIntegrityChecked: false, reason: "malformed_or_hostile_input"});
  for (const input of [structurallyMalformed, logicallyMalformed]) {
    const x = run(input); denied(x);
    assertEquals(x.priorIntegrityDecisionEnvelopeValid, true);
  }
});
Deno.test("mutable clones and contradictory reason/flag combinations fail closed", () => {
  assertEquals(run({...base}).reason, "malformed_or_hostile_input");
  for (const input of [
    {...base, reason: "malformed_or_hostile_input"},
    {...base, priorEnvelopeIntegrityChecked: false},
    {...base, priorEnvelopeIntegrityValid: false},
    {...base, decisionEnvelopeIntegrityChecked: false},
    {...base, priorEnvelopeIntegrityChecked: false, priorEnvelopeIntegrityValid: false,
      decisionEnvelopeIntegrityChecked: false},
    {...base, reason: "custody_digest_telemetry_immutable_envelope_integrity_not_verified",
      priorEnvelopeIntegrityValid: false},
  ]) assertEquals(run(Object.freeze(input)).reason, "malformed_or_hostile_input");
});
Deno.test("accessors, extra keys, symbol keys and altered prototypes fail closed", () => {
  let reads = 0;
  const getter = {...base};
  Object.defineProperty(getter, "reason", {get() { reads++; throw new Error("getter"); }, enumerable: true});
  assertEquals(run(Object.freeze(getter)).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  assertEquals(run(Object.freeze({...base, extra: true})).reason, "malformed_or_hostile_input");
  assertEquals(run(Object.freeze({...base, [Symbol("extra")]: true})).reason, "malformed_or_hostile_input");
  const altered = Object.create(null); Object.assign(altered, base); Object.freeze(altered);
  assertEquals(run(altered).reason, "malformed_or_hostile_input");
});
Deno.test("hostile proxy traps and capability forgery fail closed", () => {
  const ownKeys = new Proxy(valid, {ownKeys() { throw new Error("ownKeys"); }});
  assertEquals(run(ownKeys).reason, "malformed_or_hostile_input");
  const descriptor = new Proxy(valid, {getOwnPropertyDescriptor() { throw new Error("descriptor"); }});
  assertEquals(run(descriptor).reason, "malformed_or_hostile_input");
  assertEquals(run(Object.freeze({...base, dispatchAllowed: true})).reason, "malformed_or_hostile_input");
  assertEquals(run(Object.freeze({...base, settlementAuthorized: true})).reason, "malformed_or_hostile_input");
});
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-decision-contract_test.ts";
