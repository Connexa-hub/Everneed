import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyAttestationCustodianDistinctness as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-attestation-custodian-distinctness-decision-contract.ts";
const prior = {
 boundaryAnchorCustodyAttestationChronologyDecision:"boundary_anchor_custody_attestation_chronology_manual_deny",
 priorCustodyAttestationNonreuseDecisionChecked:true,rootAttestationShapeChecked:true,terminalAttestationShapeChecked:true,
 rootAuthorityAttestedAtParsed:true,terminalAuthorityAttestedAtParsed:true,rootAttestedAtParsed:true,terminalAttestedAtParsed:true,
 rootValidFromParsed:true,terminalValidFromParsed:true,rootValidUntilParsed:true,terminalValidUntilParsed:true,
 authorityAttestationChronologyCompared:true,attestationChronologyCompared:true,validityStartContainmentCompared:true,
 validityEndContainmentCompared:true,custodyAttestationChronology:"unverified",
 authorityVerified:false,delegationVerified:false,provenanceTrusted:false,custodyTrusted:false,custodyAttestationTrusted:false,
 evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,
 evidenceReadAllowed:false,evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
 receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,
 dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,retryAllowed:false,migrationAllowed:false,
 stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",
 reason:"boundary_anchor_custody_attestation_chronology_not_verified",
};
function att(kind:"root"|"terminal",patch:Record<string,unknown>={}) {
 const root=kind==="root";
 return {anchorKind:kind,attestationIdentity:root?"root-att":"terminal-att",
  evidenceIdentity:root?"root-evidence":"terminal-evidence",evidenceDigest:root?"root-digest":"terminal-digest",
  custodyEventIdentity:root?"root-event":"terminal-event",custodianIdentity:root?"root-custodian":"terminal-custodian",
  authorityReference:root?"root-ref":"terminal-ref",
  authorityAttestedAt:root?"2026-01-01T00:00:00.000Z":"2026-01-02T00:00:00.000Z",
  attestedAt:root?"2026-01-01T00:01:00.000Z":"2026-01-02T00:01:00.000Z",
  validFrom:"2026-01-01T00:00:00.000Z",validUntil:"2026-03-01T00:00:00.000Z",
  revokedAt:null,attestationState:"active",...patch};
}
function run(r:unknown=att("root"),t:unknown=att("terminal"),p:unknown=prior){return decide(p,r,t);}
function denied(x:ReturnType<typeof decide>) {
 assertEquals(x.boundaryAnchorCustodyAttestationCustodianDistinctnessDecision,
  "boundary_anchor_custody_attestation_custodian_distinctness_manual_deny");
 assertEquals(x.custodyAttestationCustodianDistinctness,"unverified");
 assertEquals(x.execution,"not_attempted");assertEquals(Object.isFrozen(x),true);
 for(const [k,v] of Object.entries(x))if(typeof v==="boolean"&&k.endsWith("Allowed"))assertEquals(v,false,k);
 for(const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])
  assertEquals(x[k as keyof typeof x],false,k);
}
Deno.test("distinct root and terminal attestation custodians remain unverified and manually denied",()=>{
 const x=run();denied(x);assertEquals(x.reason,"boundary_anchor_custody_attestation_custodian_distinctness_not_verified");
 assertEquals(x.rootCustodianIdentityChecked,true);assertEquals(x.terminalCustodianIdentityChecked,true);
 assertEquals(x.crossAnchorCustodianDistinctnessCompared,true);
});
Deno.test("reused terminal custodian fails closed after both identities are checked",()=>{
 const x=run(att("root"),att("terminal",{custodianIdentity:"root-custodian"}));denied(x);
 assertEquals(x.reason,"boundary_anchor_custody_attestation_custodian_reused");
 assertEquals(x.rootCustodianIdentityChecked,true);assertEquals(x.terminalCustodianIdentityChecked,true);
 assertEquals(x.crossAnchorCustodianDistinctnessCompared,false);
});
Deno.test("malformed prior, wrong anchors, revoked and inactive attestations fail closed",()=>{
 assertEquals(run(att("root"),att("terminal"),{...prior,dispatchAllowed:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root"),att("terminal"),{...prior,extra:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root",{anchorKind:"terminal"})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root"),att("terminal",{revokedAt:"2026-01-03T00:00:00.000Z"})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root"),att("terminal",{attestationState:"revoked"})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root",{custodianIdentity:" " })).reason,"malformed_or_hostile_input");
});
Deno.test("accessors, proxies, symbols and extra keys fail closed without invoking getters",()=>{
 let reads=0;const getter=Object.defineProperty({...att("root")},"custodianIdentity",{get(){reads++;throw Error("getter");},enumerable:true});
 assertEquals(run(getter).reason,"malformed_or_hostile_input");assertEquals(reads,0);
 const proxy=new Proxy(att("terminal"),{ownKeys(){throw Error("proxy");}});
 assertEquals(run(att("root"),proxy).reason,"malformed_or_hostile_input");
 const sym={...att("root"),[Symbol("forged")]:true};
 assertEquals(run(sym).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root"),att("terminal",{extra:true})).reason,"malformed_or_hostile_input");
});
