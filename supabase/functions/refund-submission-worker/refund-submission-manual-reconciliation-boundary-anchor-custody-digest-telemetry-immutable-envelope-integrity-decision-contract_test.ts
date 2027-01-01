import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrity as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-immutable-envelope-integrity-decision-contract.ts";
const caps = ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted",
  "evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed",
  "evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed","replayConsumptionAllowed",
  "queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed","releaseAllowed","retryAllowed",
  "migrationAllowed","stagingWriteAllowed","productionWriteAllowed"];
const base: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision:
    "boundary_anchor_custody_digest_telemetry_consistency_envelope_completeness_manual_deny",
  priorConsistencyDecisionChecked: true, priorTelemetryEnvelopeConsistent: true,
  decisionEnvelopeCompletenessChecked: true, evidenceDigestFormat: "unverified", execution: "not_attempted",
  reason: "custody_digest_telemetry_consistency_envelope_completeness_not_verified",
};
for (const key of caps) base[key] = false;
const frozen = Object.freeze({...base});
function run(value: unknown = frozen) { return decide(value); }
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryImmutableEnvelopeIntegrityDecision,
    "boundary_anchor_custody_digest_telemetry_immutable_envelope_integrity_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified"); assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const [k,v] of Object.entries(x)) if (typeof v === "boolean" && k.endsWith("Allowed")) assertEquals(v, false, k);
}
Deno.test("frozen producer-shaped completeness envelope remains manual-deny", () => {
  const x = run(); denied(x);
  assertEquals(x.priorEnvelopeIntegrityChecked, true);
  assertEquals(x.priorEnvelopeIntegrityValid, true);
  assertEquals(x.decisionEnvelopeIntegrityChecked, true);
});
Deno.test("frozen producer-shaped malformed envelope is structurally accepted but remains deny-only", () => {
  const x = run(Object.freeze({...base, priorConsistencyDecisionChecked: false,
    priorTelemetryEnvelopeConsistent: false, decisionEnvelopeCompletenessChecked: false,
    reason: "malformed_or_hostile_input"}));
  denied(x); assertEquals(x.priorEnvelopeIntegrityValid, true);
});
Deno.test("mutable and descriptor-forged clones fail closed", () => {
  assertEquals(run({...base}).reason, "malformed_or_hostile_input");
  const writable = {...base}; Object.freeze(writable);
  Object.defineProperty(writable, "reason", {value: base.reason, enumerable: true, writable: true, configurable: false});
  assertEquals(run(writable).reason, "malformed_or_hostile_input");
});
Deno.test("contradictory reason and integrity flags fail closed", () => {
  for (const x of [
    {...base, reason: "malformed_or_hostile_input"},
    {...base, priorTelemetryEnvelopeConsistent: false},
    {...base, decisionEnvelopeCompletenessChecked: false},
    {...base, priorConsistencyDecisionChecked: false, priorTelemetryEnvelopeConsistent: false,
      decisionEnvelopeCompletenessChecked: false, reason: "custody_digest_telemetry_consistency_envelope_completeness_not_verified"},
  ]) assertEquals(run(Object.freeze(x)).reason, "malformed_or_hostile_input");
});
Deno.test("accessor, extra string/symbol key, and altered prototype fail closed", () => {
  let reads = 0;
  const getter = {...base}; Object.defineProperty(getter, "reason", {get() { reads++; throw new Error("getter"); }, enumerable: true});
  assertEquals(run(Object.freeze(getter)).reason, "malformed_or_hostile_input"); assertEquals(reads, 0);
  assertEquals(run(Object.freeze({...base, extra: true})).reason, "malformed_or_hostile_input");
  assertEquals(run(Object.freeze({...base, [Symbol("extra")]: true})).reason, "malformed_or_hostile_input");
  const altered = Object.create(null); Object.assign(altered, base); Object.freeze(altered);
  assertEquals(run(altered).reason, "malformed_or_hostile_input");
});
Deno.test("proxy ownKeys and descriptor traps fail closed", () => {
  const ownKeys = new Proxy(frozen, {ownKeys() { throw new Error("ownKeys"); }});
  assertEquals(run(ownKeys).reason, "malformed_or_hostile_input");
  const descriptor = new Proxy(frozen, {getOwnPropertyDescriptor() { throw new Error("descriptor"); }});
  assertEquals(run(descriptor).reason, "malformed_or_hostile_input");
});
