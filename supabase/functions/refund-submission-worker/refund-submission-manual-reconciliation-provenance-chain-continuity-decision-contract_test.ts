import { assertEquals } from "jsr:@std/assert@1";
import { decideProvenanceChainContinuity as decide } from "./refund-submission-manual-reconciliation-provenance-chain-continuity-decision-contract.ts";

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
const p=(id:string,prev:string,next:string,version:string,digest:string,recorded:number,transition:number)=>({
  provenanceIdentity:id,sourceIdentity:"source-1",sourceDigest:digest,sourceVersion:version,
  predecessorIdentity:prev,successorIdentity:next,provenanceState:"superseded",recordedAt:recorded,transitionAt:transition,
});
const l=(id:string,version:string,digest:string,effective:number)=>({
  lifecycleIdentity:id,sourceIdentity:"source-1",sourceDigest:digest,sourceVersion:version,
  lifecycleState:"superseded",effectiveAt:effective,expiresAt:500,revokedAt:null,
});
const valid=()=>[
  {provenance:p("p1","p0","p2","v1","d1",100,110),lifecycle:l("l1","v1","d1",90)},
  {provenance:p("p2","p1","p3","v2","d2",120,130),lifecycle:l("l2","v2","d2",110)},
];
function check(reason:string,chain:unknown=valid(),decision:unknown=prior){
  const out=decide(decision,chain);
  assertEquals(out.reason,reason);
  assertEquals(out.provenanceChainContinuityDecision,"provenance_chain_continuity_manual_deny");
  assertEquals(out.execution,"not_attempted");
  assertEquals(Object.isFrozen(out),true);
  for(const [key,value] of Object.entries(out)) if(typeof value==="boolean") assertEquals(value,false,key);
}
Deno.test("reciprocal links and increasing source version segment remain denied without authority",()=>check("provenance_chain_authority_not_verified"));
Deno.test("missing malformed short and oversized chains fail closed",()=>{for(const x of [null,{},[],[{}],[{},{}],Array.from({length:33},()=>({}))])check("malformed_or_hostile_input",x);});
Deno.test("extra entry provenance and lifecycle keys fail closed",()=>{const c=valid();check("malformed_or_hostile_input",[{...c[0],extra:true},c[1]]);check("malformed_or_hostile_input",[{...c[0],provenance:{...c[0].provenance,extra:true}},c[1]]);check("malformed_or_hostile_input",[{...c[0],lifecycle:{...c[0].lifecycle,extra:true}},c[1]]);});
Deno.test("symbol keys and accessors fail closed",()=>{const c=valid();const sym=Symbol("extra");const entry={...c[0],[sym]:true};check("malformed_or_hostile_input",[entry,c[1]]);const getter=Object.defineProperty({...c[0].provenance},"sourceIdentity",{get(){throw Error("getter");}});check("malformed_or_hostile_input",[{provenance:getter,lifecycle:c[0].lifecycle},c[1]]);});
Deno.test("hostile and revoked proxies fail closed",()=>{const c=valid();const hostile=new Proxy(c,{ownKeys(){throw Error("proxy");}});check("malformed_or_hostile_input",hostile);const rev=Proxy.revocable(c[0].provenance,{});rev.revoke();check("malformed_or_hostile_input",[{provenance:rev.proxy,lifecycle:c[0].lifecycle},c[1]]);});
Deno.test("predecessor and successor references must be reciprocal",()=>{const c=valid();c[1].provenance.predecessorIdentity="other";check("provenance_chain_discontinuous",c);});
Deno.test("previous successor identity mismatch fails closed",()=>{const c=valid();c[0].provenance.successorIdentity="other";check("provenance_chain_discontinuous",c);});
Deno.test("current predecessor identity mismatch fails closed",()=>{const c=valid();c[1].provenance.predecessorIdentity="other";check("provenance_chain_discontinuous",c);});
Deno.test("unchanged source digest across an advancing successor fails closed",()=>{const c=valid();c[1].provenance.sourceDigest="d1";c[1].lifecycle.sourceDigest="d1";check("provenance_chain_discontinuous",c);});
Deno.test("canonical one-to-four component versions and optional prefix are accepted",()=>{
  check("provenance_chain_authority_not_verified",withVersions("v1","v2"));
  check("provenance_chain_authority_not_verified",withVersions("1.2.3","1.2.4"));
  check("provenance_chain_authority_not_verified",withVersions("v1.2.3.4","v1.2.3.5"));
  check("malformed_or_hostile_input",withVersions("v01","v2"));
  check("malformed_or_hostile_input",withVersions("v1.02","v1.3"));
});
Deno.test("source identity must remain stable and version plus digest must advance",()=>{let c=valid();c[1].provenance.sourceIdentity="other";c[1].lifecycle.sourceIdentity="other";check("provenance_chain_discontinuous",c);c=valid();c[1].provenance.sourceVersion="v1";c[1].lifecycle.sourceVersion="v1";check("provenance_chain_discontinuous",c);c=valid();c[1].provenance.sourceVersion="v0";c[1].lifecycle.sourceVersion="v0";check("provenance_chain_discontinuous",c);});
Deno.test("transition must equal successor effective time and chronology must increase",()=>{let c=valid();c[1].lifecycle.effectiveAt=131;check("provenance_chain_discontinuous",c);c=valid();c[1].provenance.recordedAt=100;check("provenance_chain_discontinuous",c);});
Deno.test("duplicate provenance and lifecycle identities fail closed",()=>{let c=valid();c[1].provenance.provenanceIdentity="p1";c[1].provenance.predecessorIdentity="p1";check("provenance_chain_discontinuous",c);c=valid();c[1].lifecycle.lifecycleIdentity="l1";check("provenance_chain_discontinuous",c);});
Deno.test("unverified or malformed prior decision cannot be promoted",()=>{check("malformed_or_hostile_input",valid(),null);check("malformed_or_hostile_input",valid(),{...prior,dispatchAllowed:true});});

const withVersions=(before:string,after:string)=>{const c=valid();c[0].provenance.sourceVersion=before;c[0].lifecycle.sourceVersion=before;c[1].provenance.sourceVersion=after;c[1].lifecycle.sourceVersion=after;return c;};
Deno.test("large adjacent source versions compare exactly above MAX_SAFE_INTEGER",()=>{
  check("provenance_chain_authority_not_verified",withVersions("v9007199254740991","v9007199254740992"));
  check("provenance_chain_authority_not_verified",withVersions("v9007199254740992","v9007199254740993"));
});
Deno.test("equal adjacent large source versions fail closed without numeric collapse",()=>{
  check("provenance_chain_discontinuous",withVersions("v9007199254740993","v9007199254740993"));
  check("provenance_chain_discontinuous",withVersions("v9007199254740992","v9007199254740992"));
});
Deno.test("large predecessor and out-of-order source versions fail closed",()=>{
  check("provenance_chain_discontinuous",withVersions("v9007199254740993","v9007199254740992"));
  check("provenance_chain_discontinuous",withVersions("v9007199254740992","v9007199254740991"));
});

Deno.test("dense chain rejects sparse accessor and non-index own keys",()=>{
  const sparse:unknown[]=new Array(2);sparse[1]=valid()[1];
  check("malformed_or_hostile_input",sparse);
  const accessor=valid();
  Object.defineProperty(accessor,"0",{get(){throw Error("index getter");},enumerable:true,configurable:true});
  check("malformed_or_hostile_input",accessor);
  const extra=valid();
  Object.defineProperty(extra,"unexpected",{value:true,enumerable:false});
  check("malformed_or_hostile_input",extra);
});
Deno.test("64-digit source-version components are accepted and compared exactly",()=>{
  const atBound="1".repeat(64);
  const next=(BigInt(atBound)+1n).toString();
  check("provenance_chain_authority_not_verified",withVersions("v"+atBound,"v"+next));
  check("provenance_chain_discontinuous",withVersions("v"+atBound,"v"+atBound));
  check("provenance_chain_discontinuous",withVersions("v"+next,"v"+atBound));
});
Deno.test("65-digit and multi-megabyte source-version components fail before BigInt parsing",()=>{
  const overBound="1".repeat(65);
  const hostile="9".repeat(2_000_000);
  check("malformed_or_hostile_input",withVersions("v1","v"+overBound));
  check("malformed_or_hostile_input",withVersions("v1","v"+hostile));
  check("malformed_or_hostile_input",withVersions("v"+overBound,"v2"));
});
Deno.test("duplicate lifecycle identity within one segment fails closed",()=>{
  const c=valid();
  c[1].lifecycle.lifecycleIdentity=c[0].lifecycle.lifecycleIdentity;
  check("provenance_chain_discontinuous",c);
});
Deno.test("sparse links arrays fail closed",()=>{
  const sparse:unknown[]=new Array(2);
  sparse[0]=valid()[0];
  check("malformed_or_hostile_input",sparse);
});
Deno.test("non-dense links arrays with extra own properties fail closed",()=>{
  const extra=valid();
  Object.defineProperty(extra,"linksMetadata",{value:true,enumerable:false});
  check("malformed_or_hostile_input",extra);
});

Deno.test("260-character source-version string is accepted at the total-length boundary",()=>{
  const component="1".repeat(64);
  const next="2".repeat(64);
  const atLimit="v"+[component,component,component,component].join(".");
  const advancing="v"+[component,component,component,next].join(".");
  assertEquals(atLimit.length,260);
  assertEquals(advancing.length,260);
  check("provenance_chain_authority_not_verified",withVersions(atLimit,advancing));
});
Deno.test("261-character source-version string fails closed beyond the total-length boundary",()=>{
  const component="1".repeat(64);
  const overLimit="v"+[component,component,component,"1".repeat(65)].join(".");
  assertEquals(overLimit.length,261);
  check("malformed_or_hostile_input",withVersions("v1",overLimit));
});
