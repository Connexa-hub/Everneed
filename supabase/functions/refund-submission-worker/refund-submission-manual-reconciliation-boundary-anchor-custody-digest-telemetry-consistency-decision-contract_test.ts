import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyDigestTelemetryConsistency as decide } from
  "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-consistency-decision-contract.ts";
const caps = ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted",
  "evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed",
  "evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed","replayConsumptionAllowed",
  "queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed","releaseAllowed","retryAllowed",
  "migrationAllowed","stagingWriteAllowed","productionWriteAllowed"];
const base: Record<string, unknown> = {
  boundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision:
    "boundary_anchor_custody_evidence_digest_format_completeness_manual_deny",
  priorEvidenceDigestFormatDecisionChecked: true, rootAttestationShapeChecked: true,
  terminalAttestationShapeChecked: true, rootEvidenceDigestShapeChecked: true,
  terminalEvidenceDigestShapeChecked: true, crossAnchorEvidenceDigestFormatChecked: true,
  allEvidenceDigestFormatChecksComplete: true, evidenceDigestFormat: "unverified",
  execution: "not_attempted", reason: "custody_evidence_digest_format_completeness_not_verified",
};
for (const key of caps) base[key] = false;
function run(value: unknown = base) { return decide(value); }
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyDigestTelemetryConsistencyDecision,
    "boundary_anchor_custody_digest_telemetry_consistency_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const [k,v] of Object.entries(x)) if (typeof v === "boolean" && k.endsWith("Allowed")) assertEquals(v, false, k);
}
Deno.test("complete prior telemetry is internally consistent but remains manual-deny", () => {
  const x = run(); denied(x);
  assertEquals(x.reason, "custody_evidence_digest_format_completeness_not_verified");
  assertEquals(x.priorCompletenessDecisionChecked, true);
  assertEquals(x.priorTelemetryConsistent, true);
  assertEquals(x.completenessClaimConsistent, true);
});
Deno.test("each individually missing check requires an incomplete reason and false aggregate", () => {
  for (const key of ["rootAttestationShapeChecked","terminalAttestationShapeChecked","rootEvidenceDigestShapeChecked",
    "terminalEvidenceDigestShapeChecked","crossAnchorEvidenceDigestFormatChecked"]) {
    const input = {...base, [key]: false, allEvidenceDigestFormatChecksComplete: false,
      reason: "custody_evidence_digest_format_telemetry_incomplete"};
    const x = run(input); denied(x);
    assertEquals(x.reason, "custody_evidence_digest_format_telemetry_incomplete");
    assertEquals(x.priorTelemetryConsistent, true);
  }
});
Deno.test("contradictory aggregate, reason, and telemetry types fail closed", () => {
  for (const input of [
    {...base, allEvidenceDigestFormatChecksComplete: false},
    {...base, reason: "custody_evidence_digest_format_telemetry_incomplete"},
    {...base, rootAttestationShapeChecked: false},
    {...base, rootAttestationShapeChecked: false, allEvidenceDigestFormatChecksComplete: false},
    {...base, rootAttestationShapeChecked: false, allEvidenceDigestFormatChecksComplete: false,
      reason: "custody_evidence_digest_format_completeness_not_verified"},
    {...base, terminalEvidenceDigestShapeChecked: "true"},
  ]) assertEquals(run(input).reason, "malformed_or_hostile_input");
});
Deno.test("forged capabilities, extra keys, and altered envelope markers fail closed", () => {
  for (const input of [{...base, dispatchAllowed: true}, {...base, settlementAllowed: true},
    {...base, extra: true}, {...base, execution: "attempted"},
    {...base, evidenceDigestFormat: "verified"},
    {...base, boundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision: "approved"}]) {
    assertEquals(run(input).reason, "malformed_or_hostile_input");
  }
});
Deno.test("accessors, proxy traps, and symbol keys fail closed without getter execution", () => {
  let reads = 0;
  const getter = Object.defineProperty({...base}, "reason", {
    get() { reads++; throw new Error("getter"); }, enumerable: true,
  });
  assertEquals(run(getter).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const proxy = new Proxy(base, { ownKeys() { throw new Error("proxy"); } });
  assertEquals(run(proxy).reason, "malformed_or_hostile_input");
  assertEquals(run({...base, [Symbol("extra")]: true}).reason, "malformed_or_hostile_input");
});
