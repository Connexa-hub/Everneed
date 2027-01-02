import {assertEquals} from "jsr:@std/assert@1";
import {decideBoundaryAnchorCustodyEvidenceDigestFormat as decide} from "./refund-submission-manual-reconciliation-boundary-anchor-custody-evidence-digest-format-decision-contract.ts";
const prior={boundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision:"boundary_anchor_custody_evidence_distinctness_completeness_manual_deny",
 priorEvidenceDistinctnessDecisionChecked:true,priorCustodianDistinctnessDecisionChecked:true,rootAttestationShapeChecked:true,
 terminalAttestationShapeChecked:true,rootEvidenceIdentityChecked:true,terminalEvidenceIdentityChecked:true,crossAnchorEvidenceIdentityCompared:true,
 rootEvidenceDigestChecked:true,terminalEvidenceDigestChecked:true,crossAnchorEvidenceDigestCompared:true,allEvidenceDistinctnessChecksComplete:true,
 custodyEvidenceDistinctness:"unverified",authorityVerified:false,delegationVerified:false,provenanceTrusted:false,custodyTrusted:false,
 custodyAttestationTrusted:false,evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,
 evidenceReadAllowed:false,evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,receiptAcceptanceAllowed:false,
 replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,
 retryAllowed:false,migrationAllowed:false,stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",
 reason:"custody_evidence_distinctness_completeness_not_verified"};
const da="a".repeat(64),db="b".repeat(64);
function att(kind:"root"|"terminal",id:string,digest:string,patch:Record<string,unknown>={}){return{anchorKind:kind,
 attestationIdentity:id+"-att",evidenceIdentity:id+"-evidence",evidenceDigest:digest,custodyEventIdentity:id+"-event",
 custodianIdentity:id+"-custodian",authorityReference:id+"-authority",authorityAttestedAt:"2026-01-01T00:00:00.000Z",
 attestedAt:"2026-01-01T00:00:01.000Z",validFrom:"2026-01-01T00:00:00.000Z",validUntil:"2026-02-01T00:00:00.000Z",
 revokedAt:null,attestationState:"active",...patch};}
function run(r:unknown=att("root","r",da),t:unknown=att("terminal","t",db),p:unknown=prior){return decide(p,r,t);}
function denied(x:ReturnType<typeof decide>){assertEquals(x.boundaryAnchorCustodyEvidenceDigestFormatDecision,"boundary_anchor_custody_evidence_digest_format_manual_deny");
 assertEquals(x.evidenceDigestFormat,"unverified");assertEquals(x.execution,"not_attempted");assertEquals(Object.isFrozen(x),true);
 for(const[k,v]of Object.entries(x))if(typeof v==="boolean"&&k.endsWith("Allowed"))assertEquals(v,false,k);
 for(const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])
 assertEquals(x[k as keyof typeof x],false,k);}
Deno.test("canonical lowercase SHA-256 hex remains unverified and manual-deny",()=>{const x=run();denied(x);
 assertEquals(x.reason,"boundary_anchor_custody_evidence_digest_format_not_verified");assertEquals(x.priorEvidenceDistinctnessCompletenessDecisionChecked,true);
 assertEquals(x.rootEvidenceDigestShapeChecked,true);assertEquals(x.terminalEvidenceDigestShapeChecked,true);assertEquals(x.crossAnchorEvidenceDigestFormatChecked,true);});
Deno.test("malformed root digest formats fail closed before terminal inspection",()=>{for(const bad of ["","a".repeat(63),"a".repeat(65),"g".repeat(64),"A".repeat(64),"a".repeat(63)+" ","a".repeat(64)+"\n","a".repeat(64)+"\r","a".repeat(64)+"\r\n"]){
 const x=run(att("root","r",bad));denied(x);assertEquals(x.reason,"boundary_anchor_custody_evidence_digest_format_invalid");
 assertEquals(x.rootEvidenceDigestShapeChecked,false);assertEquals(x.terminalEvidenceDigestShapeChecked,false);}});
Deno.test("malformed terminal digest fails after root shape check",()=>{const x=run(att("root","r",da),att("terminal","t","z".repeat(64)));denied(x);
 assertEquals(x.reason,"boundary_anchor_custody_evidence_digest_format_invalid");assertEquals(x.rootEvidenceDigestShapeChecked,true);
 assertEquals(x.terminalEvidenceDigestShapeChecked,false);assertEquals(x.crossAnchorEvidenceDigestFormatChecked,false);});
Deno.test("terminal digest rejects trailing LF, CR, and CRLF",()=>{for(const suffix of ["\n","\r","\r\n"]){
 const x=run(att("root","r",da),att("terminal","t",db+suffix));denied(x);
 assertEquals(x.reason,"boundary_anchor_custody_evidence_digest_format_invalid");assertEquals(x.rootEvidenceDigestShapeChecked,true);
 assertEquals(x.terminalEvidenceDigestShapeChecked,false);assertEquals(x.crossAnchorEvidenceDigestFormatChecked,false);}});

Deno.test("forged, malformed, incomplete, and extra-key prior envelopes fail closed",()=>{
 assertEquals(run(undefined,undefined,{...prior,dispatchAllowed:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(undefined,undefined,{...prior,reason:"forged"}).reason,"malformed_or_hostile_input");
 assertEquals(run(undefined,undefined,{...prior,extra:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(undefined,undefined,{...prior,allEvidenceDistinctnessChecksComplete:false}).reason,"malformed_or_hostile_input");});
Deno.test("accessors, proxies, symbols, and nested objects fail closed without getter execution",()=>{let reads=0;
 const getter=Object.defineProperty({...att("root","r",da)},"evidenceDigest",{get(){reads++;throw Error("getter");},enumerable:true});
 assertEquals(run(getter).reason,"malformed_or_hostile_input");assertEquals(reads,0);
 const proxy=new Proxy(att("terminal","t",db),{ownKeys(){throw Error("proxy");}});
 assertEquals(run(undefined,proxy).reason,"malformed_or_hostile_input");
 const symbol={...att("root","r",da),[Symbol("extra")]:true};assertEquals(run(symbol).reason,"malformed_or_hostile_input");
 const nested=Object.defineProperty({},"nested",{get(){reads++;throw Error("nested getter");},enumerable:true});
 assertEquals(run(att("root","r",da,{evidenceDigest:nested})).reason,"malformed_or_hostile_input");assertEquals(reads,0);});
