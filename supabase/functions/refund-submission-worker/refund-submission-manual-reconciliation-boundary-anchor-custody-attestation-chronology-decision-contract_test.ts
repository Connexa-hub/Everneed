import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyAttestationChronology as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-attestation-chronology-decision-contract.ts";
const prior = {
 boundaryAnchorCustodyAttestationNonreuseDecision:"boundary_anchor_custody_attestation_nonreuse_manual_deny",
 priorAuthorityLifecycleBindingDecisionChecked:true,rootAttestationShapeChecked:true,terminalAttestationShapeChecked:true,
 attestationIdentityCompared:true,custodyEventIdentityCompared:true,custodyAttestationNonreuseChecked:true,
 custodyAttestationNonreuse:"unverified",authorityVerified:false,delegationVerified:false,provenanceTrusted:false,
 custodyTrusted:false,custodyAttestationTrusted:false,evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,
 settlementAllowed:false,closureAllowed:false,evidenceReadAllowed:false,evidenceDisclosureAllowed:false,
 evidencePersistenceAllowed:false,receiptIssueAllowed:false,receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,
 queueingAllowed:false,notificationAllowed:false,dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,
 retryAllowed:false,migrationAllowed:false,stagingWriteAllowed:false,productionWriteAllowed:false,
 execution:"not_attempted",reason:"boundary_anchor_custody_attestation_nonreuse_not_verified",
};
function att(kind:"root"|"terminal", patch:Record<string,unknown>={}) {
 const root=kind==="root";
 return {anchorKind:kind,attestationIdentity:root?"root-att":"terminal-att",
  evidenceIdentity:root?"root-evidence":"terminal-evidence",evidenceDigest:root?"root-digest":"terminal-digest",
  custodyEventIdentity:root?"root-event":"terminal-event",custodianIdentity:root?"root-custodian":"terminal-custodian",
  authorityReference:root?"root-ref":"terminal-ref",
  authorityAttestedAt:root?"2026-01-01T00:00:00.000Z":"2026-01-02T00:00:00.000Z",
  attestedAt:root?"2026-01-01T00:01:00.000Z":"2026-01-02T00:01:00.000Z",
  validFrom:root?"2026-01-01T00:00:00.000Z":"2026-01-02T00:00:00.000Z",
  validUntil:root?"2026-03-01T00:00:00.000Z":"2026-02-01T00:00:00.000Z",
  revokedAt:null,attestationState:"active",...patch};
}
function run(r:unknown=att("root"),t:unknown=att("terminal"),p:unknown=prior){return decide(p,r,t);}
function denied(x:ReturnType<typeof decide>) {
 assertEquals(x.boundaryAnchorCustodyAttestationChronologyDecision,"boundary_anchor_custody_attestation_chronology_manual_deny");
 assertEquals(x.custodyAttestationChronology,"unverified");assertEquals(x.execution,"not_attempted");
 assertEquals(Object.isFrozen(x),true);
 for(const [k,v] of Object.entries(x))if(typeof v==="boolean"&&k.endsWith("Allowed"))assertEquals(v,false,k);
 for(const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])
  assertEquals(x[k as keyof typeof x],false,k);
}
Deno.test("ordered root/terminal chronology and contained terminal window remain manual deny",()=>{
 const x=run();denied(x);assertEquals(x.reason,"boundary_anchor_custody_attestation_chronology_not_verified");
 assertEquals(x.authorityAttestationChronologyCompared,true);assertEquals(x.attestationChronologyCompared,true);
 assertEquals(x.validityStartContainmentCompared,true);assertEquals(x.validityEndContainmentCompared,true);
});
Deno.test("authority and attestation timestamps cannot run backwards",()=>{
 const authority=run(att("root"),att("terminal",{authorityAttestedAt:"2025-12-31T23:59:59.999Z"}));
 denied(authority);assertEquals(authority.reason,"boundary_anchor_custody_attestation_chronology_mismatch");
 assertEquals(authority.authorityAttestationChronologyCompared,false);assertEquals(authority.attestationChronologyCompared,false);
 const attested=run(att("root"),att("terminal",{attestedAt:"2025-12-31T23:59:59.999Z"}));
 denied(attested);assertEquals(attested.reason,"boundary_anchor_custody_attestation_chronology_mismatch");
 assertEquals(attested.authorityAttestationChronologyCompared,true);assertEquals(attested.attestationChronologyCompared,false);
});
Deno.test("terminal validity must start no earlier and end no later than root validity",()=>{
 const start=run(att("root"),att("terminal",{validFrom:"2025-12-31T23:59:59.999Z"}));
 denied(start);assertEquals(start.reason,"boundary_anchor_custody_attestation_chronology_mismatch");
 assertEquals(start.validityStartContainmentCompared,false);
 const end=run(att("root"),att("terminal",{validUntil:"2026-03-02T00:00:00.000Z"}));
 denied(end);assertEquals(end.reason,"boundary_anchor_custody_attestation_chronology_mismatch");
 assertEquals(end.validityStartContainmentCompared,true);assertEquals(end.validityEndContainmentCompared,false);
});
Deno.test("malformed, hostile and forged prior inputs fail closed with short-circuit telemetry",()=>{
 assertEquals(run(null).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root"),null).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root",{attestedAt:"not-a-date"})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root"),att("terminal"),{...prior,dispatchAllowed:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root"),att("terminal"),{...prior,extra:true}).reason,"malformed_or_hostile_input");
 const sym={...att("root"),[Symbol("forged")]:true};
 assertEquals(run(sym).reason,"malformed_or_hostile_input");
 let reads=0;const getter=Object.defineProperty({...att("root")},"attestedAt",{get(){reads++;throw Error("getter");},enumerable:true});
 assertEquals(run(getter).reason,"malformed_or_hostile_input");assertEquals(reads,0);
 const proxy=new Proxy(att("terminal"),{ownKeys(){throw Error("proxy");}});
 assertEquals(run(att("root"),proxy).reason,"malformed_or_hostile_input");
});
