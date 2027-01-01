import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorAuthorityEvidenceConsistency as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-authority-evidence-consistency-decision-contract.ts";

const prior = {
  boundaryAnchorIndependentAuthorityDecision: "boundary_anchor_independent_authority_manual_deny",
  execution: "not_attempted",
  reason: "independent_boundary_anchor_custody_authority_not_verified",
};
function evidence(anchorKind: "root" | "terminal", suffix: string) {
  return {
    anchorKind, authorityEvidenceIdentity: suffix + "-authority-evidence",
    custodianIdentity: suffix + "-custodian", signerIdentity: suffix + "-signer",
    authorityReference: "authority-policy-v1", delegationScope: "refund-manual-reconciliation",
    evidenceDigest: suffix + "-digest", issuedAt: "1970-01-01T00:00:00.100Z",
    validFrom: "1970-01-01T00:00:00.080Z", validUntil: "1970-01-01T00:00:00.200Z",
    revokedAt: null, authorityState: "active",
  };
}
function assertAllDenied(result: ReturnType<typeof decide>) {
  assertEquals(Object.isFrozen(result), true);
  for (const key of ["independentCustodyAuthorityVerified", "independentSignerAuthorityVerified",
    "delegationAuthorityVerified", "authorityFreshnessVerified", "authorityRevocationStatusVerified",
    "authorityEvidenceAccepted", "provenanceTrusted", "custodyTrusted", "evidenceAccepted",
    "snapshotTrusted", "settlementAuthorized", "settlementAllowed", "reconciliationClosureAllowed",
    "closureAllowed", "evidenceReadAllowed", "evidenceDisclosureAllowed", "evidencePersistenceAllowed",
    "receiptIssueAllowed", "receiptAcceptanceAllowed", "replayConsumptionAllowed", "queueingAllowed",
    "notificationAllowed", "dispatchAllowed", "providerCallAllowed", "settlementSubmissionAllowed",
    "settlementReleaseAllowed", "journalWriteAllowed", "releaseAllowed", "retryAllowed",
    "automaticReconciliationAllowed", "migrationAllowed", "stagingWriteAllowed", "productionWriteAllowed"]) {
    assertEquals(result[key as keyof typeof result], false, key);
  }
  assertEquals(result.execution, "not_attempted");
}
Deno.test("well-shaped, distinct root and terminal authority evidence is compared but never trusted", () => {
  const result = decide(prior, evidence("root", "r"), evidence("terminal", "t"));
  assertEquals(result.reason, "authority_evidence_consistency_not_verified");
  assertEquals(result.priorIndependentAuthorityDecisionChecked, true);
  assertEquals(result.rootAuthorityEvidenceShapeChecked, true);
  assertEquals(result.terminalAuthorityEvidenceShapeChecked, true);
  assertEquals(result.authorityEvidenceBindingCompared, true);
  assertEquals(result.authorityLifecycleChronologyCompared, true);
  assertEquals(result.crossAnchorCustodianDistinctnessCompared, true);
  assertEquals(result.crossAnchorSignerDistinctnessCompared, true);
  assertAllDenied(result);
});
Deno.test("missing, malformed, wrong-anchor, or prior-decision forgery fails closed", () => {
  assertEquals(decide(null, evidence("root", "r"), evidence("terminal", "t")).reason, "malformed_or_hostile_input");
  assertEquals(decide({}, evidence("root", "r"), evidence("terminal", "t")).reason, "malformed_or_hostile_input");
  assertEquals(decide(prior, null, evidence("terminal", "t")).reason, "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("terminal", "r"), evidence("terminal", "t")).reason, "malformed_or_hostile_input");
});
Deno.test("prior decision rejects exact-value lookalikes with unexpected own keys", () => {
  const forged = { ...prior, extraAuthorityClaim: "forged" };
  const result = decide(forged, evidence("root", "r"), evidence("terminal", "t"));
  assertEquals(result.reason, "malformed_or_hostile_input");
  assertEquals(result.priorIndependentAuthorityDecisionChecked, false);
  assertAllDenied(result);
});
Deno.test("prior decision rejects a proxy fabricating all three expected own descriptors", () => {
  const values = {
    boundaryAnchorIndependentAuthorityDecision: "boundary_anchor_independent_authority_manual_deny",
    execution: "not_attempted",
    reason: "independent_boundary_anchor_custody_authority_not_verified",
  };
  const keys = Reflect.ownKeys(values);
  const fabricated = new Proxy({}, {
    ownKeys: () => keys,
    getOwnPropertyDescriptor: (_target, key) => {
      if (typeof key !== "string" || !Object.prototype.hasOwnProperty.call(values, key)) return undefined;
      return { configurable: true, enumerable: true, writable: false, value: values[key as keyof typeof values] };
    },
  });
  const result = decide(fabricated, evidence("root", "r"), evidence("terminal", "t"));
  assertEquals(result.reason, "malformed_or_hostile_input");
  assertEquals(result.priorIndependentAuthorityDecisionChecked, false);
  assertAllDenied(result);
});
Deno.test("shared evidence, digest, custodian, signer, authority reference, or scope is inconsistent", () => {
  const root = evidence("root", "r");
  const terminal = evidence("terminal", "t");
  for (const mutate of [
    (x: ReturnType<typeof evidence>) => ({ ...x, authorityEvidenceIdentity: root.authorityEvidenceIdentity }),
    (x: ReturnType<typeof evidence>) => ({ ...x, evidenceDigest: root.evidenceDigest }),
    (x: ReturnType<typeof evidence>) => ({ ...x, custodianIdentity: root.custodianIdentity }),
    (x: ReturnType<typeof evidence>) => ({ ...x, signerIdentity: root.signerIdentity }),
    (x: ReturnType<typeof evidence>) => ({ ...x, authorityReference: "other-policy" }),
    (x: ReturnType<typeof evidence>) => ({ ...x, delegationScope: "other-scope" }),
  ]) {
    const result = decide(prior, root, mutate(terminal));
    assertEquals(result.reason, "authority_evidence_binding_inconsistent");
    assertAllDenied(result);
  }
});
Deno.test("revoked, inactive, malformed, or chronologically inverted authority evidence is denied", () => {
  const root = evidence("root", "r");
  const terminal = evidence("terminal", "t");
  assertEquals(decide(prior, root, { ...terminal, revokedAt: "1970-01-01T00:00:00.150Z" }).reason,
    "authority_evidence_lifecycle_inconsistent");
  assertEquals(decide(prior, root, { ...terminal, authorityState: "revoked" }).reason,
    "authority_evidence_lifecycle_inconsistent");
  assertEquals(decide(prior, root, { ...terminal, issuedAt: "1970-01-01T00:00:00.070Z" }).reason,
    "authority_evidence_lifecycle_inconsistent");
  assertEquals(decide(prior, root, { ...terminal, validUntil: "1970-01-01T00:00:00.050Z" }).reason,
    "authority_evidence_lifecycle_inconsistent");
  assertEquals(decide(prior, root, { ...terminal, issuedAt: "2026-01-01T00:00:00Z" }).reason,
    "authority_evidence_lifecycle_inconsistent");
});
Deno.test("getters, proxies, and revoked proxies are not accepted as authority evidence", () => {
  let gets = 0;
  const getter = Object.defineProperty(evidence("root", "r"), "signerIdentity", {
    get() { gets++; throw new Error("unexpected getter"); },
  });
  const proxy = new Proxy(evidence("terminal", "t"), {
    ownKeys() { throw new Error("unexpected ownKeys"); },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assertEquals(decide(prior, getter, evidence("terminal", "t")).reason, "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("root", "r"), proxy).reason, "malformed_or_hostile_input");
  assertEquals(decide(prior, evidence("root", "r"), revoked.proxy).reason, "malformed_or_hostile_input");
  assertEquals(gets, 0);
});
