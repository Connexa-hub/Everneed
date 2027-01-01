import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorAuthorityLifecycleBinding as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-authority-lifecycle-binding-decision-contract.ts";
const prior = {
 boundaryAnchorAuthorityEvidenceBindingDecision:"boundary_anchor_authority_evidence_binding_manual_deny",
 priorAuthorityReferenceContinuityDecisionChecked:true, rootAuthorityShapeChecked:true,
 terminalAuthorityShapeChecked:true, rootAttestationShapeChecked:true, terminalAttestationShapeChecked:true,
 rootEvidenceIdentityCompared:true, rootEvidenceDigestCompared:true, terminalEvidenceIdentityCompared:true,
 terminalEvidenceDigestCompared:true, authorityEvidenceBindingChecked:true, authorityEvidenceBinding:"unverified",
 authorityVerified:false,delegationVerified:false,provenanceTrusted:false,custodyTrusted:false,custodyAttestationTrusted:false,
 evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,
 evidenceReadAllowed:false,evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
 receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,
 dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,retryAllowed:false,migrationAllowed:false,
 stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",
 reason:"boundary_anchor_authority_evidence_binding_not_verified",
};
function authority(kind:"root"|"terminal",id:string,patch:Record<string,unknown>={}) {
 return {anchorKind:kind,authorityEvidenceIdentity:id+"-evidence",custodianIdentity:id+"-custodian",
 signerIdentity:id+"-signer",authorityReference:id+"-ref",delegationScope:"manual-refund",evidenceDigest:id+"-digest",
 issuedAt:"2026-01-01T00:00:00.000Z",validFrom:"2026-01-01T00:00:00.000Z",
 validUntil:"2026-02-01T00:00:00.000Z",revokedAt:null,authorityState:"active",...patch};
}
function attestation(kind:"root"|"terminal",id:string,patch:Record<string,unknown>={}) {
 return {anchorKind:kind,attestationIdentity:id+"-att",evidenceIdentity:id+"-evidence",evidenceDigest:id+"-digest",
 custodyEventIdentity:id+"-event",custodianIdentity:id+"-custodian",authorityReference:id+"-ref",
 authorityAttestedAt:"2026-01-01T00:00:00.100Z",attestedAt:"2026-01-01T00:00:00.200Z",
 validFrom:"2026-01-01T00:00:00.000Z",validUntil:"2026-02-01T00:00:00.000Z",
 revokedAt:null,attestationState:"active",...patch};
}
function run(r:unknown=authority("root","r"),ra:unknown=attestation("root","r"),
 t:unknown=authority("terminal","t"),ta:unknown=attestation("terminal","t"),p:unknown=prior) {
 return decide(p,r,ra,t,ta);
}
function denied(x:ReturnType<typeof decide>) {
 assertEquals(x.boundaryAnchorAuthorityLifecycleBindingDecision,"boundary_anchor_authority_lifecycle_binding_manual_deny");
 assertEquals(x.authorityLifecycleBinding,"unverified"); assertEquals(x.execution,"not_attempted");
 assertEquals(Object.isFrozen(x),true);
 for(const [k,v] of Object.entries(x)) if(typeof v==="boolean"&&k.endsWith("Allowed")) assertEquals(v,false,k);
 for(const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])
  assertEquals(x[k as keyof typeof x],false,k);
}
Deno.test("matching root and terminal lifecycle fields remain unverified/manual-denied",()=>{
 const x=run(); denied(x); assertEquals(x.reason,"boundary_anchor_authority_lifecycle_binding_not_verified");
 assertEquals(x.authorityLifecycleBindingChecked,true); assertEquals(x.terminalStateCompared,true);
});
Deno.test("lifecycle mismatches short-circuit at the exact root or terminal field",()=>{
 const cases=[
  [run(authority("root","r"),attestation("root","r",{validFrom:"2026-01-02T00:00:00.000Z"})),false,false,false,false],
  [run(authority("root","r"),attestation("root","r",{validUntil:"2026-03-01T00:00:00.000Z"})),true,false,false,false],
  [run(authority("root","r",{revokedAt:"2026-01-10T00:00:00.000Z"}),attestation("root","r")),true,true,false,false],
  [run(authority("root","r",{authorityState:"revoked"}),attestation("root","r")),true,true,true,false],
  [run(authority("root","r"),attestation("root","r"),authority("terminal","t"),attestation("terminal","t",{validFrom:"2026-01-02T00:00:00.000Z"})),true,true,true,true],
 ];
 for(const [x] of cases as [ReturnType<typeof decide>,boolean,boolean,boolean,boolean][]) {
  assertEquals(x.reason,"boundary_anchor_authority_lifecycle_binding_mismatch"); denied(x);
 }
});
Deno.test("malformed and hostile inputs fail closed",()=>{
 assertEquals(run(null).reason,"malformed_or_hostile_input");
 assertEquals(run(authority("root","r",{extra:true})).reason,"malformed_or_hostile_input");
 const symbol={...authority("root","r"),[Symbol("extra")]:true};
 assertEquals(run(symbol).reason,"malformed_or_hostile_input");
 let reads=0; const accessor=Object.defineProperty({...authority("root","r")},"validFrom",{
  get(){reads++;throw new Error("getter");},enumerable:true});
 assertEquals(run(accessor).reason,"malformed_or_hostile_input"); assertEquals(reads,0);
 const proxy=new Proxy(authority("terminal","t"),{ownKeys(){throw new Error("proxy");}});
 assertEquals(run(authority("root","r"),attestation("root","r"),proxy).reason,"malformed_or_hostile_input");
});
Deno.test("prior must be exact and completely checked deny-only output",()=>{
 assertEquals(run(undefined,undefined,undefined,undefined,{...prior,extra:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(undefined,undefined,undefined,undefined,{...prior,dispatchAllowed:true}).reason,"malformed_or_hostile_input");
 const x=run(); assertEquals(x.priorAuthorityEvidenceBindingDecisionChecked,true);
});
