import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyEvidenceDistinctness as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-identity-digest-distinctness-decision-contract.ts";
const prior = {
 boundaryAnchorCustodyAttestationCustodianDistinctnessDecision:"boundary_anchor_custody_attestation_custodian_distinctness_manual_deny",
 priorCustodyAttestationChronologyDecisionChecked:true,rootAttestationShapeChecked:true,terminalAttestationShapeChecked:true,
 rootCustodianIdentityChecked:true,terminalCustodianIdentityChecked:true,crossAnchorCustodianDistinctnessCompared:true,
 custodyAttestationCustodianDistinctness:"unverified",
 authorityVerified:false,delegationVerified:false,provenanceTrusted:false,custodyTrusted:false,custodyAttestationTrusted:false,
 evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,
 evidenceReadAllowed:false,evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
 receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,
 dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,retryAllowed:false,migrationAllowed:false,
 stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",
 reason:"boundary_anchor_custody_attestation_custodian_distinctness_not_verified",
};
function att(kind:"root"|"terminal",id:string,patch:Record<string,unknown>={}) {
 return {anchorKind:kind,attestationIdentity:id+"-att",evidenceIdentity:id+"-evidence",evidenceDigest:id+"-digest",
  custodyEventIdentity:id+"-event",custodianIdentity:id+"-custodian",authorityReference:id+"-ref",
  authorityAttestedAt:"2026-01-01T00:00:00.000Z",attestedAt:"2026-01-01T00:00:00.100Z",
  validFrom:"2026-01-01T00:00:00.000Z",validUntil:"2026-02-01T00:00:00.000Z",
  revokedAt:null,attestationState:"active",...patch};
}
function run(r:unknown=att("root","r"),t:unknown=att("terminal","t"),p:unknown=prior){return decide(p,r,t);}
function denied(x:ReturnType<typeof decide>) {
 assertEquals(x.boundaryAnchorCustodyEvidenceDistinctnessDecision,"boundary_anchor_custody_evidence_distinctness_manual_deny");
 assertEquals(x.custodyEvidenceDistinctness,"unverified");assertEquals(x.execution,"not_attempted");
 assertEquals(Object.isFrozen(x),true);
 for(const [k,v] of Object.entries(x))if(typeof v==="boolean"&&k.endsWith("Allowed"))assertEquals(v,false,k);
 for(const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])
  assertEquals(x[k as keyof typeof x],false,k);
}
Deno.test("distinct root and terminal evidence identities and digests remain unverified",()=>{
 const x=run();denied(x);assertEquals(x.reason,"boundary_anchor_custody_evidence_distinctness_not_verified");
 assertEquals(x.rootEvidenceIdentityChecked,true);assertEquals(x.terminalEvidenceIdentityChecked,true);
 assertEquals(x.crossAnchorEvidenceIdentityCompared,true);assertEquals(x.rootEvidenceDigestChecked,true);
 assertEquals(x.terminalEvidenceDigestChecked,true);assertEquals(x.crossAnchorEvidenceDigestCompared,true);
});
Deno.test("reused evidence identity fails closed before digest comparison",()=>{
 const x=run(att("root","r"),att("terminal","t",{evidenceIdentity:"r-evidence"}));denied(x);
 assertEquals(x.reason,"boundary_anchor_custody_evidence_identity_reused");
 assertEquals(x.crossAnchorEvidenceIdentityCompared,false);assertEquals(x.rootEvidenceDigestChecked,false);
});
Deno.test("reused evidence digest fails closed after distinct identities",()=>{
 const x=run(att("root","r"),att("terminal","t",{evidenceDigest:"r-digest"}));denied(x);
 assertEquals(x.reason,"boundary_anchor_custody_evidence_digest_reused");
 assertEquals(x.crossAnchorEvidenceIdentityCompared,true);assertEquals(x.rootEvidenceDigestChecked,true);
 assertEquals(x.terminalEvidenceDigestChecked,true);assertEquals(x.crossAnchorEvidenceDigestCompared,false);
});
Deno.test("malformed prior, wrong anchors, revoked records and empty evidence values fail closed",()=>{
 assertEquals(run(att("root","r"),att("terminal","t"),{...prior,dispatchAllowed:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r"),att("terminal","t"),{...prior,extra:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r",{anchorKind:"terminal"})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r"),att("terminal","t",{revokedAt:"2026-01-02T00:00:00.000Z"})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r",{evidenceIdentity:" " })).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r"),att("terminal","t",{evidenceDigest:""})).reason,"malformed_or_hostile_input");
});
Deno.test("accessors, proxies, symbol keys and extra attestation keys fail closed",()=>{
 let reads=0;const getter=Object.defineProperty({...att("root","r")},"evidenceIdentity",{
  get(){reads++;throw Error("getter");},enumerable:true});
 assertEquals(run(getter).reason,"malformed_or_hostile_input");assertEquals(reads,0);
 const proxy=new Proxy(att("terminal","t"),{ownKeys(){throw Error("proxy");}});
 assertEquals(run(att("root","r"),proxy).reason,"malformed_or_hostile_input");
 const symbol={...att("root","r"),[Symbol("forged")]:true};
 assertEquals(run(symbol).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r"),att("terminal","t",{extra:true})).reason,"malformed_or_hostile_input");
});

Deno.test("nested getter inside an object-valued evidence field is never invoked",()=>{
 let reads=0;
 const nested=Object.defineProperty({},"nested",{get(){reads++;throw Error("nested getter");},enumerable:true});
 const hostile=att("root","r",{evidenceIdentity:nested});
 const x=run(hostile);denied(x);
 assertEquals(x.reason,"malformed_or_hostile_input");
 assertEquals(reads,0);
});
