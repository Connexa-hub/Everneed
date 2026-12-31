import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorAuthorityTemporalContainment as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-authority-temporal-containment-decision-contract.ts";

const prior = {
  boundaryAnchorAuthorityEvidenceConsistencyDecision: "boundary_anchor_authority_evidence_consistency_manual_deny",
  execution: "not_attempted",
  reason: "authority_evidence_consistency_not_verified",
  authorityEvidenceIntegrity: "unverified",
  authorityEvidenceAccepted: false,
  stagingWriteAllowed: false,
  productionWriteAllowed: false,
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
  for (const key of ["authorityVerified", "delegationVerified", "authorityFreshnessVerified",
    "authorityEvidenceAccepted", "provenanceTrusted", "custodyTrusted", "evidenceAccepted",
    "settlementAuthorized", "settlementAllowed", "closureAllowed", "evidencePersistenceAllowed",
    "receiptIssueAllowed", "replayConsumptionAllowed", "queueingAllowed", "notificationAllowed",
    "dispatchAllowed", "providerCallAllowed", "releaseAllowed", "retryAllowed", "migrationAllowed",
    "stagingWriteAllowed", "productionWriteAllowed"]) {
    assertEquals(result[key as keyof typeof result], false, key);
  }
  assertEquals(result.execution, "not_attempted");
}
Deno.test("root window contains terminal authority interval but remains unverified and denied", () => {
  const result = decide(prior, evidence("root", "r"), evidence("terminal", "t"));
  assertEquals(result.reason, "authority_evidence_temporal_containment_not_verified");
  assertEquals(result.rootIssuancePrecedesTerminalIssuanceCompared, true);
  assertEquals(result.terminalValidityContainedByRootCompared, true);
  assertDenied(result);
});
Deno.test("terminal interval outside root window or issued before root is denied", () => {
  for (const terminal of [
    evidence("terminal", "t", { validFrom: "2025-12-31T00:00:00.000Z" }),
    evidence("terminal", "t", { validUntil: "2026-01-11T00:00:00.000Z" }),
    evidence("terminal", "t", { issuedAt: "2025-12-31T00:00:00.100Z", validFrom: "2025-12-31T00:00:00.000Z" }),
  ]) {
    const result = decide(prior, evidence("root", "r"), terminal);
    assertEquals(result.reason, "authority_evidence_temporal_scope_inconsistent");
    assertDenied(result);
  }
});
Deno.test("malformed prior decisions and malformed authority evidence fail closed", () => {
  assertEquals(decide(null, evidence("root", "r"), evidence("terminal", "t")).reason, "malformed_or_hostile_input");
  assertEquals(decide({ ...prior, stagingWriteAllowed: true }, evidence("root", "r"), evidence("terminal", "t")).reason,
    "malformed_or_hostile_input");
  assertEquals(decide(prior, null, evidence("terminal", "t")).reason, "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("root", "r", { validUntil: "bad" }), evidence("terminal", "t")).reason,
    "malformed_or_hostile_input");
});
Deno.test("getters and proxies are rejected without invoking evidence getters", () => {
  let reads = 0;
  const getter = Object.defineProperty(evidence("root", "r"), "signerIdentity", {
    get() { reads++; throw new Error("unexpected getter"); },
  });
  const proxy = new Proxy(evidence("terminal", "t"), { ownKeys() { throw new Error("hostile proxy"); } });
  assertEquals(decide(prior, getter, evidence("terminal", "t")).reason, "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("root", "r"), proxy).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
});

Deno.test("prior authority decision rejects unexpected string and symbol own keys", () => {
  const extraString = { ...prior, unexpected: false };
  const extraSymbol = { ...prior, [Symbol("unexpected")]: false };
  assertEquals(decide(extraString, evidence("root", "r"), evidence("terminal", "t")).reason,
    "malformed_or_hostile_input");
  assertEquals(decide(extraSymbol, evidence("root", "r"), evidence("terminal", "t")).reason,
    "malformed_or_hostile_input");
});
Deno.test("prior authority decision rejects accessor and proxy objects", () => {
  let reads = 0;
  const accessor = Object.defineProperty({ ...prior }, "reason", {
    get() { reads++; throw new Error("prior getter must not run"); },
    enumerable: true,
  });
  const proxy = new Proxy({ ...prior }, {
    ownKeys(target) { return Reflect.ownKeys(target); },
    getOwnPropertyDescriptor(target, key) { return Reflect.getOwnPropertyDescriptor(target, key); },
  });
  const root = evidence("root", "r"), terminal = evidence("terminal", "t");
  assertEquals(decide(accessor, root, terminal).reason, "malformed_or_hostile_input");
  assertEquals(decide(proxy, root, terminal).reason, "malformed_or_hostile_input");
  assertEquals(reads, 0);
});
