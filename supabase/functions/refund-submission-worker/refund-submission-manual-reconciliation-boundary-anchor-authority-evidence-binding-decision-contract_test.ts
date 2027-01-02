import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorAuthorityEvidenceBinding as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-authority-evidence-binding-decision-contract.ts";
const prior = {
 boundaryAnchorCustodyAuthorityReferenceContinuityDecision:"boundary_anchor_custody_authority_reference_continuity_manual_deny",
 priorProvenanceCustodyConsistencyDecisionChecked:true, rootAuthorityEvidenceShapeChecked:true,
 terminalAuthorityEvidenceShapeChecked:true, rootCustodyAttestationShapeChecked:true,
 terminalCustodyAttestationShapeChecked:true, rootAuthorityReferenceCompared:true,
 terminalAuthorityReferenceCompared:true, rootCustodianReferenceCompared:true,
 terminalCustodianReferenceCompared:true, authorityReferenceContinuityChecked:true,
 authorityReferenceContinuity:"unverified", authorityVerified:false, delegationVerified:false,
 provenanceTrusted:false, custodyTrusted:false, custodyAttestationTrusted:false, evidenceAccepted:false,
 snapshotTrusted:false, settlementAuthorized:false, settlementAllowed:false, closureAllowed:false,
 evidenceReadAllowed:false, evidenceDisclosureAllowed:false, evidencePersistenceAllowed:false,
 receiptIssueAllowed:false, receiptAcceptanceAllowed:false, replayConsumptionAllowed:false, queueingAllowed:false,
 notificationAllowed:false, dispatchAllowed:false, providerCallAllowed:false, releaseAllowed:false,
 retryAllowed:false, migrationAllowed:false, stagingWriteAllowed:false, productionWriteAllowed:false,
 execution:"not_attempted", reason:"boundary_anchor_custody_authority_reference_continuity_not_verified",
};
function authority(kind:"root"|"terminal",id:string,patch:Record<string,unknown>={}) {
 return {anchorKind:kind,authorityEvidenceIdentity:id+"-evidence",custodianIdentity:id+"-custodian",
 signerIdentity:id+"-signer",authorityReference:id+"-ref",delegationScope:"manual-refund",evidenceDigest:id+"-digest",
 issuedAt:"2026-01-01T00:00:00.000Z",validFrom:"2026-01-01T00:00:00.000Z",
 validUntil:"2026-02-01T00:00:00.000Z",revokedAt:null,authorityState:"active",...patch};
}
function attestation(kind:"root"|"terminal",id:string,patch:Record<string,unknown>={}) {
 return {anchorKind:kind,attestationIdentity:id+"-att",evidenceIdentity:id+"-evidence",
 evidenceDigest:id+"-digest",custodyEventIdentity:id+"-event",custodianIdentity:id+"-custodian",
 authorityReference:id+"-ref",authorityAttestedAt:"2026-01-01T00:00:00.100Z",
 attestedAt:"2026-01-01T00:00:00.200Z",validFrom:"2026-01-01T00:00:00.000Z",
 validUntil:"2026-02-01T00:00:00.000Z",revokedAt:null,attestationState:"active",...patch};
}
function run(r:unknown=authority("root","r"),ra:unknown=attestation("root","r"),
 t:unknown=authority("terminal","t"),ta:unknown=attestation("terminal","t"),p:unknown=prior) {
 return decide(p,r,ra,t,ta);
}
function denied(x:ReturnType<typeof decide>) {
 assertEquals(x.boundaryAnchorAuthorityEvidenceBindingDecision,"boundary_anchor_authority_evidence_binding_manual_deny");
 assertEquals(x.authorityEvidenceBinding,"unverified"); assertEquals(x.execution,"not_attempted");
 assertEquals(Object.isFrozen(x),true);
 for(const [k,v] of Object.entries(x)) if(typeof v==="boolean"&&k.endsWith("Allowed")) assertEquals(v,false,k);
 for(const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])
  assertEquals(x[k as keyof typeof x],false,k);
}
Deno.test("matching authority evidence identity and digest remain unverified/manual-denied",()=>{
 const x=run(); denied(x); assertEquals(x.reason,"boundary_anchor_authority_evidence_binding_not_verified");
 assertEquals(x.authorityEvidenceBindingChecked,true);
 assertEquals(x.rootEvidenceIdentityCompared,true); assertEquals(x.rootEvidenceDigestCompared,true);
 assertEquals(x.terminalEvidenceIdentityCompared,true); assertEquals(x.terminalEvidenceDigestCompared,true);
});
Deno.test("identity and digest mismatches deny at their own comparison stage",()=>{
 const a=run(authority("root","r"),attestation("root","r",{evidenceIdentity:"other"}));
 assertEquals(a.reason,"boundary_anchor_authority_evidence_binding_mismatch");
 assertEquals(a.rootEvidenceIdentityCompared,false); assertEquals(a.rootEvidenceDigestCompared,false);
 const b=run(authority("root","r"),attestation("root","r",{evidenceDigest:"other"}));
 assertEquals(b.rootEvidenceIdentityCompared,true); assertEquals(b.rootEvidenceDigestCompared,false);
 const c=run(authority("root","r"),attestation("root","r"),authority("terminal","t"),attestation("terminal","t",{evidenceIdentity:"other"}));
 assertEquals(c.rootEvidenceDigestCompared,true); assertEquals(c.terminalEvidenceIdentityCompared,false);
 const d=run(authority("root","r"),attestation("root","r"),authority("terminal","t"),attestation("terminal","t",{evidenceDigest:"other"}));
 assertEquals(d.terminalEvidenceIdentityCompared,true); assertEquals(d.terminalEvidenceDigestCompared,false);
 for(const x of [a,b,c,d]) denied(x);
});
Deno.test("malformed and hostile shapes fail closed without claiming skipped checks",()=>{
 assertEquals(run(null).reason,"malformed_or_hostile_input");
 assertEquals(run(authority("root","r",{extra:true})).reason,"malformed_or_hostile_input");
 assertEquals(run(authority("root","r",{authorityEvidenceIdentity:""})).reason,"malformed_or_hostile_input");
 const symbol={...authority("root","r"),[Symbol("extra")]:true};
 const x=run(symbol); assertEquals(x.reason,"malformed_or_hostile_input"); assertEquals(x.rootAuthorityShapeChecked,false);
 let reads=0; const accessor=Object.defineProperty({...authority("root","r")},"evidenceDigest",{
 get(){reads++;throw new Error("getter");},enumerable:true});
 assertEquals(run(accessor).reason,"malformed_or_hostile_input"); assertEquals(reads,0);
 const proxy=new Proxy(authority("terminal","t"),{ownKeys(){throw new Error("proxy");}});
 assertEquals(run(authority("root","r"),attestation("root","r"),proxy).reason,"malformed_or_hostile_input");
});
Deno.test("prior must be exact and fully checked deny-only output",()=>{
 const x=run(undefined,undefined,undefined,undefined,{...prior,extra:true});
 assertEquals(x.reason,"malformed_or_hostile_input"); assertEquals(x.priorAuthorityReferenceContinuityDecisionChecked,false);
 const bad=run(undefined,undefined,undefined,undefined,{...prior,dispatchAllowed:true});
 assertEquals(bad.reason,"malformed_or_hostile_input");
 const canonical=run(); assertEquals(canonical.reason,"boundary_anchor_authority_evidence_binding_not_verified");
 assertEquals(canonical.priorAuthorityReferenceContinuityDecisionChecked,true);
});
