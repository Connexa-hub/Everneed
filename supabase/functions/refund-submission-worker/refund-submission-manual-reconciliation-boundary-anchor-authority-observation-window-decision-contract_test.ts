import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorAuthorityObservationWindow as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-authority-observation-window-decision-contract.ts";

const prior = {
  boundaryAnchorAuthorityTemporalContainmentDecision: "boundary_anchor_authority_temporal_containment_manual_deny",
  priorAuthorityEvidenceConsistencyChecked: true, rootAuthorityEvidenceShapeChecked: true,
  terminalAuthorityEvidenceShapeChecked: true, rootIssuancePrecedesTerminalIssuanceCompared: true,
  terminalValidityContainedByRootCompared: true, authorityTemporalContainment: "unverified",
  authorityVerified: false, delegationVerified: false, authorityFreshnessVerified: false,
  authorityEvidenceAccepted: false, provenanceTrusted: false, custodyTrusted: false, evidenceAccepted: false,
  settlementAuthorized: false, settlementAllowed: false, closureAllowed: false, evidencePersistenceAllowed: false,
  receiptIssueAllowed: false, replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false,
  dispatchAllowed: false, providerCallAllowed: false, releaseAllowed: false, retryAllowed: false,
  migrationAllowed: false, stagingWriteAllowed: false, productionWriteAllowed: false,
  execution: "not_attempted", reason: "authority_evidence_temporal_containment_not_verified",
};
function evidence(anchorKind: "root" | "terminal", suffix: string, overrides: Record<string, unknown> = {}) {
  return {
    anchorKind, authorityEvidenceIdentity: suffix + "-evidence", custodianIdentity: suffix + "-custodian",
    signerIdentity: suffix + "-signer", authorityReference: "authority-policy-v1",
    delegationScope: "refund-manual-reconciliation", evidenceDigest: suffix + "-digest",
    issuedAt: anchorKind === "root" ? "2026-01-01T00:00:00.100Z" : "2026-01-02T00:00:00.100Z",
    validFrom: anchorKind === "root" ? "2026-01-01T00:00:00.000Z" : "2026-01-02T00:00:00.000Z",
    validUntil: anchorKind === "root" ? "2026-01-10T00:00:00.000Z" : "2026-01-05T00:00:00.000Z",
    revokedAt: null, authorityState: "active", ...overrides,
  };
}
function assertDenied(result: ReturnType<typeof decide>) {
  assertEquals(Object.isFrozen(result), true);
  for (const key of ["trustedObservationTime", "authorityFreshnessVerified", "authorityVerified",
    "delegationVerified", "authorityEvidenceAccepted", "provenanceTrusted", "custodyTrusted", "evidenceAccepted",
    "settlementAuthorized", "settlementAllowed", "closureAllowed", "evidencePersistenceAllowed", "receiptIssueAllowed",
    "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed", "dispatchAllowed", "providerCallAllowed",
    "releaseAllowed", "retryAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"]) {
    assertEquals(result[key as keyof typeof result], false, key);
  }
  assertEquals(result.execution, "not_attempted");
}
Deno.test("observation inside both supplied authority windows remains unverified and denied", () => {
  const result = decide(prior, evidence("root", "r"), evidence("terminal", "t"), "2026-01-03T00:00:00.000Z");
  assertEquals(result.reason, "authority_observation_window_not_verified");
  assertEquals(result.observationInstantParsed, true);
  assertEquals(result.observationWithinRootWindowCompared, true);
  assertEquals(result.observationWithinTerminalWindowCompared, true);
  assertDenied(result);
});
Deno.test("observation before issuance or outside either evidence window is denied", () => {
  for (const observed of ["2026-01-01T00:00:00.000Z", "2026-01-06T00:00:00.000Z",
    "2026-01-11T00:00:00.000Z"]) {
    const result = decide(prior, evidence("root", "r"), evidence("terminal", "t"), observed);
    assertEquals(result.reason, "authority_observation_outside_evidence_window");
    assertDenied(result);
  }
});
Deno.test("malformed prior, timestamp, and authority records fail closed", () => {
  assertEquals(decide(null, evidence("root", "r"), evidence("terminal", "t"), "2026-01-03T00:00:00.000Z").reason,
    "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("root", "r"), evidence("terminal", "t"), "2026-01-03").reason,
    "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("root", "r", { authorityState: "revoked" }), evidence("terminal", "t"),
    "2026-01-03T00:00:00.000Z").reason, "malformed_or_hostile_input");
});
Deno.test("prior exact shape rejects extra keys, accessors, and proxies without invoking getters", () => {
  let reads = 0;
  const extra = { ...prior, extra: true };
  const accessor = Object.defineProperty({ ...prior }, "reason", {
    get() { reads++; throw new Error("getter must not run"); }, enumerable: true,
  });
  const proxy = new Proxy({ ...prior }, {
    ownKeys(target) { return Reflect.ownKeys(target); },
    getOwnPropertyDescriptor(target, key) { return Reflect.getOwnPropertyDescriptor(target, key); },
  });
  const root = evidence("root", "r"), terminal = evidence("terminal", "t");
  for (const candidate of [extra, accessor, proxy]) {
    assertEquals(decide(candidate, root, terminal, "2026-01-03T00:00:00.000Z").reason, "malformed_or_hostile_input");
  }
  assertEquals(reads, 0);
});
Deno.test("evidence getters and proxies fail closed", () => {
  let reads = 0;
  const getter = Object.defineProperty(evidence("root", "r"), "signerIdentity", {
    get() { reads++; throw new Error("getter must not run"); }, enumerable: true,
  });
  const proxy = new Proxy(evidence("terminal", "t"), { ownKeys() { throw new Error("hostile proxy"); } });
  assertEquals(decide(prior, getter, evidence("terminal", "t"), "2026-01-03T00:00:00.000Z").reason,
    "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("root", "r"), proxy, "2026-01-03T00:00:00.000Z").reason,
    "malformed_or_hostile_input");
  assertEquals(reads, 0);
});
