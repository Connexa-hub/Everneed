import { assertEquals } from "jsr:@std/assert@1";
import { decideProvenanceChainBoundaryAnchors as decide } from "./refund-submission-manual-reconciliation-provenance-chain-boundary-anchor-decision-contract.ts";

const prior = {
  custodyAttestationReplayLedgerTemporalDecision:"custody_attestation_replay_ledger_temporal_manual_deny",
  priorCustodyAttestationReplayLedgerTrust:"unverified",attestationChronology:"unverified",
  revocationChronology:"unverified",replayClaimChronology:"unverified",lifecycleFieldsCompared:false,
  lifecycleConsistent:false,attestationTrusted:false,replayLedgerTrusted:false,
  evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,
  reconciliationClosureAllowed:false,closureAllowed:false,evidenceReadAllowed:false,
  evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
  receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,
  notificationAllowed:false,dispatchAllowed:false,providerCallAllowed:false,
  settlementSubmissionAllowed:false,settlementReleaseAllowed:false,journalWriteAllowed:false,
  releaseAllowed:false,retryAllowed:false,automaticReconciliationAllowed:false,migrationAllowed:false,
  stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",
  reason:"custody_attestation_or_replay_ledger_authority_not_verified",
};
const p=(id:string,prev:string,next:string,v:string,d:string,recorded:number,transition:number)=>({
  provenanceIdentity:id,sourceIdentity:"source-1",sourceDigest:d,sourceVersion:v,
  predecessorIdentity:prev,successorIdentity:next,provenanceState:"superseded",recordedAt:recorded,transitionAt:transition,
});
const l=(id:string,v:string,d:string,effective:number)=>({
  lifecycleIdentity:id,sourceIdentity:"source-1",sourceDigest:d,sourceVersion:v,
  lifecycleState:"superseded",effectiveAt:effective,expiresAt:500,revokedAt:null,
});
const chain=()=>[
  {provenance:p("p1","p0","p2","v1","d1",100,110),lifecycle:l("l1","v1","d1",90)},
  {provenance:p("p2","p1","p3","v2","d2",120,130),lifecycle:l("l2","v2","d2",110)},
];
const root=()=>({anchorKind:"root",anchorIdentity:"root-anchor",provenanceIdentity:"p0",
  sourceIdentity:"source-1",sourceDigest:"d0",sourceVersion:"v0",
  evidenceIdentity:"root-evidence",evidenceDigest:"root-evidence-digest",observedAt:80});
const terminal=()=>({anchorKind:"terminal",anchorIdentity:"terminal-anchor",provenanceIdentity:"p3",
  sourceIdentity:"source-1",sourceDigest:"d3",sourceVersion:"v3",
  evidenceIdentity:"terminal-evidence",evidenceDigest:"terminal-evidence-digest",observedAt:140});
function check(reason:string,c:unknown=chain(),r:unknown=root(),t:unknown=terminal(),priorInput:unknown=prior){
  const out=decide(priorInput,c,r,t);
  assertEquals(out.reason,reason);
  assertEquals(out.provenanceChainBoundaryAnchorDecision,"provenance_chain_boundary_anchor_manual_deny");
  assertEquals(out.execution,"not_attempted");
  assertEquals(Object.isFrozen(out),true);
  for(const [key,value] of Object.entries(out)) if(typeof value==="boolean") assertEquals(value,false,key);
}
Deno.test("matching independent root and terminal anchor references remain deny-only without authority",()=>{
  check("provenance_chain_authority_not_verified");
});
Deno.test("missing root or terminal anchor and unresolved outer links fail closed",()=>{
  check("malformed_or_hostile_input",chain(),null,terminal());
  check("malformed_or_hostile_input",chain(),root(),null);
  const c=chain();c[0].provenance.predecessorIdentity="unresolved-root";
  check("provenance_chain_boundary_incomplete",c);
  const d=chain();d[1].provenance.successorIdentity="unresolved-terminal";
  check("provenance_chain_boundary_incomplete",d);
});
Deno.test("anchor identity kind source and evidence bindings must be distinct and match",()=>{
  let r=root();r.provenanceIdentity="wrong";check("provenance_chain_boundary_incomplete",chain(),r);
  r=root();r.anchorKind="terminal";check("provenance_chain_boundary_incomplete",chain(),r);
  let t=terminal();t.sourceIdentity="other";check("provenance_chain_boundary_incomplete",chain(),root(),t);
  t=terminal();t.evidenceIdentity=root().evidenceIdentity;check("provenance_chain_boundary_incomplete",chain(),root(),t);
  t=terminal();t.evidenceDigest=root().evidenceDigest;check("provenance_chain_boundary_incomplete",chain(),root(),t);
});
Deno.test("anchor source versions must strictly enclose the bounded segment",()=>{
  let r=root();r.sourceVersion="v1";check("provenance_chain_boundary_incomplete",chain(),r);
  let t=terminal();t.sourceVersion="v2";check("provenance_chain_boundary_incomplete",chain(),root(),t);
  r=root();r.sourceVersion="v01";check("malformed_or_hostile_input",chain(),r);
  t=terminal();t.sourceVersion="v"+"9".repeat(65);check("malformed_or_hostile_input",chain(),root(),t);
});
Deno.test("anchor evidence chronology must cover both external boundaries",()=>{
  let r=root();r.observedAt=101;check("provenance_chain_boundary_incomplete",chain(),r);
  let t=terminal();t.observedAt=129;check("provenance_chain_boundary_incomplete",chain(),root(),t);
});
Deno.test("extra keys accessors symbols and hostile proxies fail closed",()=>{
  const extra={...root(),unexpected:true};check("malformed_or_hostile_input",chain(),extra);
  const sym=Symbol("extra");const symbolic={...terminal(),[sym]:true};
  check("malformed_or_hostile_input",chain(),root(),symbolic);
  const getter=Object.defineProperty({...root()},"evidenceIdentity",{get(){throw Error("getter");}});
  check("malformed_or_hostile_input",chain(),getter);
  const hostile=new Proxy(root(),{ownKeys(){throw Error("proxy");}});
  check("malformed_or_hostile_input",chain(),hostile);
  const revoked=Proxy.revocable(terminal(),{});revoked.revoke();
  check("malformed_or_hostile_input",chain(),root(),revoked.proxy);
});
Deno.test("malformed prior decision or chain cannot be promoted by valid anchors",()=>{
  check("malformed_or_hostile_input",chain(),root(),terminal(),null);
  check("malformed_or_hostile_input",null);
  check("malformed_or_hostile_input",chain(),root(),terminal(),{...prior,dispatchAllowed:true});
});
