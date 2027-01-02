import { assertEquals } from "jsr:@std/assert@1";
import {
  decideBoundaryAnchorCustodyEvidenceDigestFormatCompleteness as decide,
} from "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-digest-format-completeness-decision-contract.ts";
const prior = {
  boundaryAnchorCustodyEvidenceDigestFormatDecision: "boundary_anchor_custody_evidence_digest_format_manual_deny",
  priorEvidenceDistinctnessCompletenessDecisionChecked: true,
  rootAttestationShapeChecked: true, terminalAttestationShapeChecked: true,
  rootEvidenceDigestShapeChecked: true, terminalEvidenceDigestShapeChecked: true,
  crossAnchorEvidenceDigestFormatChecked: true, evidenceDigestFormat: "unverified",
  authorityVerified: false, delegationVerified: false, provenanceTrusted: false, custodyTrusted: false,
  custodyAttestationTrusted: false, evidenceAccepted: false, snapshotTrusted: false,
  settlementAuthorized: false, settlementAllowed: false, closureAllowed: false, evidenceReadAllowed: false,
  evidenceDisclosureAllowed: false, evidencePersistenceAllowed: false, receiptIssueAllowed: false,
  receiptAcceptanceAllowed: false, replayConsumptionAllowed: false, queueingAllowed: false,
  notificationAllowed: false, dispatchAllowed: false, providerCallAllowed: false, releaseAllowed: false,
  retryAllowed: false, migrationAllowed: false, stagingWriteAllowed: false, productionWriteAllowed: false,
  execution: "not_attempted", reason: "boundary_anchor_custody_evidence_digest_format_not_verified",
};
function run(input: unknown = prior) { return decide(input); }
function denied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyEvidenceDigestFormatCompletenessDecision,
    "boundary_anchor_custody_evidence_digest_format_completeness_manual_deny");
  assertEquals(x.evidenceDigestFormat, "unverified");
  assertEquals(x.execution, "not_attempted");
  assertEquals(Object.isFrozen(x), true);
  for (const [key, value] of Object.entries(x)) {
    if (typeof value === "boolean" && key.endsWith("Allowed")) assertEquals(value, false, key);
  }
  for (const key of ["authorityVerified", "delegationVerified", "provenanceTrusted", "custodyTrusted",
    "custodyAttestationTrusted", "evidenceAccepted", "snapshotTrusted"]) {
    assertEquals(x[key as keyof typeof x], false, key);
  }
}
Deno.test("complete digest-format telemetry remains unverified and manual-deny", () => {
  const x = run(); denied(x);
  assertEquals(x.reason, "custody_evidence_digest_format_completeness_not_verified");
  assertEquals(x.priorEvidenceDigestFormatDecisionChecked, true);
  assertEquals(x.allEvidenceDigestFormatChecksComplete, true);
});
Deno.test("each missing digest-format telemetry check fails closed", () => {
  const keys = ["priorEvidenceDistinctnessCompletenessDecisionChecked", "rootAttestationShapeChecked",
    "terminalAttestationShapeChecked", "rootEvidenceDigestShapeChecked", "terminalEvidenceDigestShapeChecked",
    "crossAnchorEvidenceDigestFormatChecked"] as const;
  for (const key of keys) {
    const x = run({ ...prior, [key]: false }); denied(x);
    assertEquals(x.reason, "custody_evidence_digest_format_telemetry_incomplete");
    assertEquals(x.priorEvidenceDigestFormatDecisionChecked, true);
    assertEquals(x.allEvidenceDigestFormatChecksComplete, false);
  }
});
Deno.test("forged outcome, capability, execution, reason, and extra keys are rejected", () => {
  for (const patch of [
    { dispatchAllowed: true }, { settlementAllowed: true }, { evidenceDigestFormat: "verified" },
    { execution: "attempted" }, { reason: "forged" }, { extra: true },
  ]) {
    assertEquals(run({ ...prior, ...patch }).reason, "malformed_or_hostile_input");
  }
});
Deno.test("accessors, proxies, symbol keys, and nested values fail closed without getter execution", () => {
  let reads = 0;
  const getter = Object.defineProperty({ ...prior }, "reason", {
    get() { reads++; throw new Error("getter executed"); }, enumerable: true,
  });
  assertEquals(run(getter).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
  const proxy = new Proxy(prior, { ownKeys() { throw new Error("proxy trap"); } });
  assertEquals(run(proxy).reason, "malformed_or_hostile_input");
  const symbol = { ...prior, [Symbol("extra")]: true };
  assertEquals(run(symbol).reason, "malformed_or_hostile_input");
  assertEquals(run({ ...prior, evidenceDigestFormat: { nested: true } }).reason, "malformed_or_hostile_input");
});
