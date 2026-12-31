import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyAuthorityReferenceContinuity as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-authority-reference-continuity-decision-contract.ts";
const prior = {
  boundaryAnchorProvenanceCustodyAttestationConsistencyDecision: "boundary_anchor_provenance_custody_attestation_consistency_manual_deny",
  priorObservationWindowDecisionChecked: true, rootProvenanceShapeChecked: true, terminalProvenanceShapeChecked: true,
  rootCustodyAttestationShapeChecked: true, terminalCustodyAttestationShapeChecked: true,
  rootProvenanceCustodyBindingCompared: true, terminalProvenanceCustodyBindingCompared: true,
  rootCustodyAttestationLifecycleCompared: true, terminalCustodyAttestationLifecycleCompared: true,
  rootCustodyAttestationChronologyCompared: true, terminalCustodyAttestationChronologyCompared: true,
  crossAnchorIdentityDistinctnessCompared: true, custodyAttestationConsistencyChecked: true,
  provenanceCustodyConsistency: "unverified", provenanceTrusted: false, custodyTrusted: false,
  custodyAttestationTrusted: false, observationTimeTrusted: false, authorityVerified: false, evidenceAccepted: false,
  snapshotTrusted: false, settlementAuthorized: false, settlementAllowed: false, closureAllowed: false,
  evidenceReadAllowed: false, evidenceDisclosureAllowed: false, evidencePersistenceAllowed: false,
  receiptIssueAllowed: false, receiptAcceptanceAllowed: false, replayConsumptionAllowed: false, queueingAllowed: false,
  notificationAllowed: false, dispatchAllowed: false, providerCallAllowed: false, releaseAllowed: false,
  retryAllowed: false, migrationAllowed: false, stagingWriteAllowed: false, productionWriteAllowed: false,
  execution: "not_attempted", reason: "boundary_anchor_provenance_custody_consistency_not_verified",
};
function authority(kind: "root" | "terminal", suffix: string, patch: Record<string, unknown> = {}) {
  return { anchorKind: kind, authorityEvidenceIdentity: suffix+"-authority", custodianIdentity: suffix+"-custodian",
    signerIdentity: suffix+"-signer", authorityReference: suffix+"-authority-ref", delegationScope: "refund-manual-reconciliation",
    evidenceDigest: suffix+"-digest", issuedAt: "2026-01-01T00:00:00.000Z", validFrom: "2026-01-01T00:00:00.000Z",
    validUntil: "2026-02-01T00:00:00.000Z", revokedAt: null, authorityState: "active", ...patch };
}
function attestation(kind: "root" | "terminal", suffix: string, patch: Record<string, unknown> = {}) {
  return { anchorKind: kind, attestationIdentity: suffix+"-att", evidenceIdentity: suffix+"-evidence",
    evidenceDigest: suffix+"-digest", custodyEventIdentity: suffix+"-event", custodianIdentity: suffix+"-custodian",
    authorityReference: suffix+"-authority-ref", authorityAttestedAt: "2026-01-01T00:00:00.100Z",
    attestedAt: "2026-01-01T00:00:00.200Z", validFrom: "2026-01-01T00:00:00.000Z",
    validUntil: "2026-02-01T00:00:00.000Z", revokedAt: null, attestationState: "active", ...patch };
}
function run(r: unknown = authority("root","r"), ra: unknown = attestation("root","r"),
  t: unknown = authority("terminal","t"), ta: unknown = attestation("terminal","t"), p: unknown = prior) {
  return decide(p,r,ra,t,ta);
}
function assertDenied(x: ReturnType<typeof decide>) {
  assertEquals(x.boundaryAnchorCustodyAuthorityReferenceContinuityDecision,
    "boundary_anchor_custody_authority_reference_continuity_manual_deny");
  assertEquals(x.authorityReferenceContinuity, "unverified");
  assertEquals(Object.isFrozen(x), true);
  assertEquals(x.execution, "not_attempted");
  for (const [k,v] of Object.entries(x)) if (typeof v === "boolean" && k.endsWith("Allowed")) assertEquals(v,false,k);
  for (const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted",
    "custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"]) assertEquals(x[k as keyof typeof x],false,k);
}
Deno.test("matching root and terminal authority references remain unverified and manually denied", () => {
  const x=run(); assertDenied(x);
  assertEquals(x.reason,"boundary_anchor_custody_authority_reference_continuity_not_verified");
  assertEquals(x.authorityReferenceContinuityChecked,true);
  assertEquals(x.rootAuthorityReferenceCompared,true); assertEquals(x.terminalAuthorityReferenceCompared,true);
  assertEquals(x.rootCustodianReferenceCompared,true); assertEquals(x.terminalCustodianReferenceCompared,true);
});
Deno.test("root and terminal authority-reference and custodian mismatches deny at their own stage", () => {
  const a=run(authority("root","r"),attestation("root","r",{authorityReference:"other"}));
  assertEquals(a.reason,"boundary_anchor_custody_authority_reference_mismatch");
  assertEquals(a.rootAuthorityReferenceCompared,false); assertEquals(a.terminalAuthorityReferenceCompared,false);
  const b=run(authority("root","r"),attestation("root","r",{custodianIdentity:"other"}));
  assertEquals(b.rootAuthorityReferenceCompared,true); assertEquals(b.rootCustodianReferenceCompared,false);
  const c=run(authority("root","r"),attestation("root","r"),authority("terminal","t"),
    attestation("terminal","t",{authorityReference:"other"}));
  assertEquals(c.rootCustodianReferenceCompared,true); assertEquals(c.terminalAuthorityReferenceCompared,false);
  const d=run(authority("root","r"),attestation("root","r"),authority("terminal","t"),
    attestation("terminal","t",{custodianIdentity:"other"}));
  assertEquals(d.terminalAuthorityReferenceCompared,true); assertEquals(d.terminalCustodianReferenceCompared,false);
  for (const x of [a,b,c,d]) assertDenied(x);
});
Deno.test("malformed, revoked, inactive, and wrong-anchor inputs fail closed", () => {
  assertEquals(run(null).reason,"malformed_or_hostile_input");
  assertEquals(run(authority("root","r",{authorityState:"revoked"})).reason,"malformed_or_hostile_input");
  assertEquals(run(authority("root","r"),attestation("root","r",{attestationState:"revoked"})).reason,"malformed_or_hostile_input");
  assertEquals(run(authority("terminal","r")).reason,"malformed_or_hostile_input");
  assertEquals(run(authority("root","r",{extra:true})).reason,"malformed_or_hostile_input");
  assertEquals(run(authority("root","r",{issuedAt:"not-a-time"})).reason,"malformed_or_hostile_input");
  assertEquals(run(authority("root","r"),attestation("root","r",{attestedAt:"not-a-time"})).reason,
    "malformed_or_hostile_input");
  assertEquals(run(authority("root","r"),attestation("root","r",{authorityAttestedAt:"2026-01-02T00:00:00.000Z"})).reason,
    "malformed_or_hostile_input");
});
Deno.test("prior decision exact shape and hostile accessors and proxies fail closed", () => {
  assertEquals(run(undefined,undefined,undefined,undefined,{...prior,extra:true}).reason,"malformed_or_hostile_input");
  let reads=0;
  const accessor=Object.defineProperty({...authority("root","r")},"authorityReference",{
    get(){reads++;throw new Error("getter must not run");},enumerable:true});
  const proxy=new Proxy(authority("terminal","t"),{ownKeys(){throw new Error("hostile proxy");}});
  assertEquals(run(accessor).reason,"malformed_or_hostile_input");
  assertEquals(run(authority("root","r"),attestation("root","r"),proxy).reason,"malformed_or_hostile_input");
  assertEquals(reads,0);
});
Deno.test("extra symbol keys are rejected and telemetry never claims skipped comparisons", () => {
  const symbol={...authority("root","r"),[Symbol("extra")]:true};
  const x=run(symbol); assertEquals(x.reason,"malformed_or_hostile_input");
  assertEquals(x.rootAuthorityEvidenceShapeChecked,false);
  const rootMismatch=run(authority("root","r"),attestation("root","r",{authorityReference:"bad"}));
  assertEquals(rootMismatch.rootAuthorityReferenceCompared,false);
  assertEquals(rootMismatch.terminalAuthorityReferenceCompared,false);
  const terminalMismatch=run(authority("root","r"),attestation("root","r"),authority("terminal","t"),
    attestation("terminal","t",{authorityReference:"bad"}));
  assertEquals(terminalMismatch.rootAuthorityReferenceCompared,true);
  assertEquals(terminalMismatch.terminalAuthorityReferenceCompared,false);
});

Deno.test("canonical prior requires observationTimeTrusted false; all other values fail closed", () => {
  for (const value of [true, 0, "false", null]) {
    const x=run(undefined,undefined,undefined,undefined,{...prior,observationTimeTrusted:value});
    assertDenied(x);
    assertEquals(x.reason,"malformed_or_hostile_input");
    assertEquals(x.priorProvenanceCustodyConsistencyDecisionChecked,false);
    assertEquals(x.rootAuthorityEvidenceShapeChecked,false);
    assertEquals(x.terminalAuthorityEvidenceShapeChecked,false);
    assertEquals(x.rootCustodyAttestationShapeChecked,false);
    assertEquals(x.terminalCustodyAttestationShapeChecked,false);
    assertEquals(x.rootAuthorityReferenceCompared,false);
    assertEquals(x.terminalAuthorityReferenceCompared,false);
    assertEquals(x.rootCustodianReferenceCompared,false);
    assertEquals(x.terminalCustodianReferenceCompared,false);
    assertEquals(x.authorityReferenceContinuityChecked,false);
  }
  const missing={...prior} as Record<string, unknown>;
  delete missing.observationTimeTrusted;
  const absent=run(undefined,undefined,undefined,undefined,missing);
  assertDenied(absent);
  assertEquals(absent.reason,"malformed_or_hostile_input");
  assertEquals(absent.priorProvenanceCustodyConsistencyDecisionChecked,false);
  assertEquals(absent.rootAuthorityEvidenceShapeChecked,false);
  assertEquals(absent.authorityReferenceContinuityChecked,false);

  const canonical=run();
  assertDenied(canonical);
  assertEquals(canonical.reason,"boundary_anchor_custody_authority_reference_continuity_not_verified");
  assertEquals(canonical.priorProvenanceCustodyConsistencyDecisionChecked,true);
  assertEquals(canonical.authorityReferenceContinuityChecked,true);
  assertEquals(canonical.rootAuthorityReferenceCompared,true);
  assertEquals(canonical.terminalAuthorityReferenceCompared,true);
});
