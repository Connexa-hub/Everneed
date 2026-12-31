import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorIndependentAuthority as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-independent-authority-decision-contract.ts";

const expected = {
  boundaryAnchorIndependentAuthorityDecision: "boundary_anchor_independent_authority_manual_deny",
  priorCustodyProvenanceDecisionTrust: "unverified",
  rootCustodianIdentity: "unverified", terminalCustodianIdentity: "unverified",
  rootSignerIdentity: "unverified", terminalSignerIdentity: "unverified",
  rootAuthorityReference: "unverified", terminalAuthorityReference: "unverified",
  independentCustodianAuthority: "unverified", independentSignerAuthority: "unverified",
  delegationScope: "unverified", authorityFreshness: "unverified",
  authorityRevocationStatus: "unverified", authorityEvidenceIntegrity: "unverified",
  authorityEvidenceAccepted: false, independentCustodyAuthorityVerified: false,
  independentSignerAuthorityVerified: false, provenanceTrusted: false, custodyTrusted: false,
  evidenceAccepted: false, snapshotTrusted: false, settlementAuthorized: false,
  settlementAllowed: false, reconciliationClosureAllowed: false, closureAllowed: false,
  evidenceReadAllowed: false, evidenceDisclosureAllowed: false, evidencePersistenceAllowed: false,
  receiptIssueAllowed: false, receiptAcceptanceAllowed: false, replayConsumptionAllowed: false,
  queueingAllowed: false, notificationAllowed: false, dispatchAllowed: false,
  providerCallAllowed: false, settlementSubmissionAllowed: false, settlementReleaseAllowed: false,
  journalWriteAllowed: false, releaseAllowed: false, retryAllowed: false,
  automaticReconciliationAllowed: false, migrationAllowed: false, stagingWriteAllowed: false,
  productionWriteAllowed: false, execution: "not_attempted",
  reason: "independent_boundary_anchor_custody_authority_not_verified",
} as const;
function assertDeny(prior: unknown, evidence: unknown) {
  const result = decide(prior, evidence);
  assertEquals(result, expected);
  assertEquals(Object.isFrozen(result), true);
  for (const [key, value] of Object.entries(result)) {
    if (key.endsWith("Allowed") || key.endsWith("Verified") || key.endsWith("Accepted") ||
        key.endsWith("Trusted") || key === "settlementAuthorized") assertEquals(value, false, key);
  }
}
Deno.test("missing prior decision and authority evidence remain manual-deny", () => {
  assertDeny(null, null);
  assertDeny(undefined, undefined);
  assertDeny({ boundaryAnchorCustodyProvenanceDecision: "verified" }, undefined);
});
Deno.test("success-looking signer, custodian, delegation, and authority claims never grant trust", () => {
  const forged = { signerVerified: true, custodianAuthorized: true, independent: true,
    delegationValid: true, authorityAccepted: true, dispatchAllowed: true };
  assertDeny(forged, forged);
});
Deno.test("missing, mismatched, or cross-anchor authority claims remain unverified", () => {
  assertDeny({}, { rootSigner: "a", terminalSigner: "b" });
  assertDeny({ rootCustodian: "same", terminalCustodian: "same" },
    { rootAuthority: "scope-a", terminalAuthority: "scope-b" });
  assertDeny({ independent: true }, { root: null, terminal: null, delegationScope: [] });
});
Deno.test("expired, revoked, stale, or replayed authority claims never pass", () => {
  for (const evidence of [
    { expiresAt: 0, now: 1 }, { revoked: true, active: true },
    { replayed: true, unique: false }, { issuedAt: 20, validUntil: 19 },
  ]) assertDeny({ custody: "consistent" }, evidence);
});
Deno.test("malformed primitives, arrays, functions, and coercion-hostile inputs fail closed", () => {
  const values: unknown[] = [null, undefined, 0, -1, true, "", "verified", [], () => true, Symbol("authority"), 1n];
  for (const value of values) assertDeny(value, value);
});
Deno.test("throwing getters, Proxy traps, and revoked Proxies are never inspected", () => {
  let getterCalls = 0;
  let proxyCalls = 0;
  const getter = Object.defineProperty({}, "authority", { get() { getterCalls++; throw Error("getter"); } });
  const hostile = new Proxy({}, { get() { proxyCalls++; throw Error("get"); },
    ownKeys() { proxyCalls++; throw Error("ownKeys"); },
    getOwnPropertyDescriptor() { proxyCalls++; throw Error("descriptor"); } });
  const revoked = Proxy.revocable({}, {}); revoked.revoke();
  assertDeny(getter, hostile); assertDeny(hostile, revoked.proxy); assertDeny(revoked.proxy, getter);
  assertEquals(getterCalls, 0); assertEquals(proxyCalls, 0);
});
Deno.test("all evidence, settlement, provider, dispatch, and environment capabilities remain false", () => {
  const result = decide({ authorityAccepted: true, settlementAllowed: true },
    { signerVerified: true, providerCallAllowed: true, productionWriteAllowed: true });
  assertEquals(result.execution, "not_attempted");
  assertEquals(result.authorityEvidenceAccepted, false);
  assertEquals(result.providerCallAllowed, false);
  assertEquals(result.dispatchAllowed, false);
  assertEquals(result.migrationAllowed, false);
  assertEquals(result.stagingWriteAllowed, false);
  assertEquals(result.productionWriteAllowed, false);
});
