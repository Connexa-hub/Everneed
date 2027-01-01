import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyEvidenceDistinctnessCompleteness as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-distinctness-completeness-decision-contract.ts";
const prior = {
 boundaryAnchorCustodyEvidenceDistinctnessDecision:"boundary_anchor_custody_evidence_distinctness_manual_deny",
 priorCustodianDistinctnessDecisionChecked:true,rootAttestationShapeChecked:true,terminalAttestationShapeChecked:true,
 rootEvidenceIdentityChecked:true,terminalEvidenceIdentityChecked:true,crossAnchorEvidenceIdentityCompared:true,
 rootEvidenceDigestChecked:true,terminalEvidenceDigestChecked:true,crossAnchorEvidenceDigestCompared:true,
 custodyEvidenceDistinctness:"unverified",authorityVerified:false,delegationVerified:false,provenanceTrusted:false,
 custodyTrusted:false,custodyAttestationTrusted:false,evidenceAccepted:false,snapshotTrusted:false,
 settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,evidenceReadAllowed:false,
 evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
 receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,
 dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,retryAllowed:false,migrationAllowed:false,
 stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",
 reason:"boundary_anchor_custody_evidence_distinctness_not_verified",
};
function denied(x:ReturnType<typeof decide>) {
 assertEquals(x.boundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision,
  "boundary_anchor_custody_evidence_distinctness_completeness_manual_deny");
 assertEquals(x.custodyEvidenceDistinctness,"unverified");assertEquals(x.execution,"not_attempted");
 assertEquals(Object.isFrozen(x),true);
 for(const [key,value] of Object.entries(x))if(typeof value==="boolean"&&key.endsWith("Allowed"))assertEquals(value,false,key);
 for(const key of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted",
  "custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])assertEquals(x[key as keyof typeof x],false,key);
}
Deno.test("complete prior evidence identity and digest telemetry remains unverified and manual-deny",()=>{
 const x=decide(prior);denied(x);
 assertEquals(x.reason,"custody_evidence_distinctness_completeness_not_verified");
 assertEquals(x.priorEvidenceDistinctnessDecisionChecked,true);
 assertEquals(x.allEvidenceDistinctnessChecksComplete,true);
 assertEquals(x.crossAnchorEvidenceDigestCompared,true);
});
Deno.test("missing any required comparison fails closed with incomplete telemetry",()=>{
 for(const key of ["rootEvidenceIdentityChecked","terminalEvidenceIdentityChecked",
  "crossAnchorEvidenceIdentityCompared","rootEvidenceDigestChecked","terminalEvidenceDigestChecked",
  "crossAnchorEvidenceDigestCompared"]){
  const x=decide({...prior,[key]:false});denied(x);
  assertEquals(x.reason,"custody_evidence_distinctness_telemetry_incomplete",key);
  assertEquals(x.priorEvidenceDistinctnessDecisionChecked,true,key);
  assertEquals(x.allEvidenceDistinctnessChecksComplete,false,key);
 }
});
Deno.test("forged capability, wrong decision, wrong reason, and extra keys fail closed",()=>{
 assertEquals(decide({...prior,dispatchAllowed:true}).reason,"malformed_or_hostile_input");
 assertEquals(decide({...prior,reason:"forged"}).reason,"malformed_or_hostile_input");
 assertEquals(decide({...prior,boundaryAnchorCustodyEvidenceDistinctnessDecision:"approved"}).reason,"malformed_or_hostile_input");
 assertEquals(decide({...prior,extra:true}).reason,"malformed_or_hostile_input");
});
Deno.test("accessors, symbols, proxies, and nested object values fail closed without getter execution",()=>{
 let reads=0;
 const getter=Object.defineProperty({...prior},"reason",{get(){reads++;throw Error("getter");},enumerable:true});
 assertEquals(decide(getter).reason,"malformed_or_hostile_input");assertEquals(reads,0);
 const symbol={...prior,[Symbol("forged")]:true};
 assertEquals(decide(symbol).reason,"malformed_or_hostile_input");
 const proxy=new Proxy(prior,{ownKeys(){throw Error("proxy");}});
 assertEquals(decide(proxy).reason,"malformed_or_hostile_input");
 const nested=Object.defineProperty({},"nested",{get(){reads++;throw Error("nested getter");},enumerable:true});
 assertEquals(decide({...prior,reason:nested}).reason,"malformed_or_hostile_input");
 assertEquals(reads,0);
});
