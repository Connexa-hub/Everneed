import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompleteness as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-consistency-envelope-completeness-decision-contract.ts";
const caps = [
  "authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted",
  "evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed",
  "evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed",
  "replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed",
  "releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed",
];
const base: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryConsistencyDecision:
    "boundary_anchor_custody_digest_telemetry_consistency_manual_deny",
  priorCompletenessDecisionChecked: true, priorTelemetryConsistent: true,
  completenessClaimConsistent: true, evidenceDigestFormat: "unverified", execution: "not_attempted",
  reason: "custody_evidence_digest_format_completeness_not_verified",
};
for (const key of caps) base[key] = false;
function run(value: unknown = base) { return decide(value); }
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryConsistencyEnvelopeCompletenessDecision,
    "boundary_anchor_custody_digest_telemetry_consistency_envelope_completeness_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const [k,v] of Object.entries(x)) if (typeof v === "boolean" && k.endsWith("Allowed")) assertEquals(v, false, k);
}
Deno.test("complete prior consistency envelope remains manual-deny", () => {
  const x = run(); denied(x);
  assertEquals(x.priorConsistencyDecisionChecked, true);
  assertEquals(x.priorTelemetryEnvelopeConsistent, true);
  assertEquals(x.decisionEnvelopeCompletenessChecked, true);
});
Deno.test("well-formed prior fail-closed malformed-input outcome is still a complete envelope", () => {
  const x = run({...base, priorCompletenessDecisionChecked: false, priorTelemetryConsistent: false,
    completenessClaimConsistent: false, reason: "malformed_or_hostile_input"});
  denied(x); assertEquals(x.priorTelemetryEnvelopeConsistent, true);
});
Deno.test("contradictory prior summary flags and reasons fail closed", () => {
  for (const input of [
    {...base, priorTelemetryConsistent: false},
    {...base, completenessClaimConsistent: false},
    {...base, reason: "malformed_or_hostile_input"},
    {...base, priorCompletenessDecisionChecked: false},
    {...base, priorTelemetryConsistent: false, completenessClaimConsistent: false,
      reason: "custody_evidence_digest_format_telemetry_incomplete"},
  ]) assertEquals(run(input).reason, "malformed_or_hostile_input");
});
Deno.test("malformed prior outcome requires prior completeness decision unchecked", () => {
  const contradictory = {...base, priorCompletenessDecisionChecked: true,
    priorTelemetryConsistent: false, completenessClaimConsistent: false,
    reason: "malformed_or_hostile_input"};
  assertEquals(run(contradictory).reason, "malformed_or_hostile_input");
});
Deno.test("hostile envelope markers, capabilities, extra keys and wrong types fail closed", () => {
  for (const input of [
    {...base, dispatchAllowed: true}, {...base, settlementAllowed: true},
    {...base, evidenceDigestFormat: "verified"}, {...base, execution: "attempted"},
    {...base, extra: true}, {...base, priorTelemetryConsistent: "true"},
  ]) assertEquals(run(input).reason, "malformed_or_hostile_input");
});
Deno.test("accessors, proxies and symbol keys fail closed without invoking getters", () => {
  let reads = 0;
  const getter = Object.defineProperty({...base}, "reason", {
    get() { reads++; throw new Error("getter"); }, enumerable: true,
  });
  assertEquals(run(getter).reason, "malformed_or_hostile_input"); assertEquals(reads, 0);
  assertEquals(run(new Proxy(base, { ownKeys() { throw new Error("proxy"); } })).reason, "malformed_or_hostile_input");
  assertEquals(run({...base, [Symbol("extra")]: true}).reason, "malformed_or_hostile_input");
});
import "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-consistency-decision-contract_test.ts";
