import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorCustodyAttestationNonreuse as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-attestation-nonreuse-decision-contract.ts";
const prior={
 boundaryAnchorAuthorityLifecycleBindingDecision:"boundary_anchor_authority_lifecycle_binding_manual_deny",
 priorAuthorityEvidenceBindingDecisionChecked:true,rootAuthorityShapeChecked:true,terminalAuthorityShapeChecked:true,
 rootAttestationShapeChecked:true,terminalAttestationShapeChecked:true,rootValidityStartCompared:true,rootValidityEndCompared:true,
 rootRevocationCompared:true,rootStateCompared:true,terminalValidityStartCompared:true,terminalValidityEndCompared:true,
 terminalRevocationCompared:true,terminalStateCompared:true,authorityLifecycleBindingChecked:true,authorityLifecycleBinding:"unverified",
 authorityVerified:false,delegationVerified:false,provenanceTrusted:false,custodyTrusted:false,custodyAttestationTrusted:false,
 evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,
 evidenceReadAllowed:false,evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
 receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,
 dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,retryAllowed:false,migrationAllowed:false,
 stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",
 reason:"boundary_anchor_authority_lifecycle_binding_not_verified",
};
function att(kind:"root"|"terminal",id:string,patch:Record<string,unknown>={}) {
 return {anchorKind:kind,attestationIdentity:id+"-att",evidenceIdentity:id+"-evidence",evidenceDigest:id+"-digest",
 custodyEventIdentity:id+"-event",custodianIdentity:id+"-custodian",authorityReference:id+"-ref",
 authorityAttestedAt:"2026-01-01T00:00:00.000Z",attestedAt:"2026-01-01T00:00:00.100Z",
 validFrom:"2026-01-01T00:00:00.000Z",validUntil:"2026-02-01T00:00:00.000Z",revokedAt:null,
 attestationState:"active",...patch};
}
function run(r:unknown=att("root","r"),t:unknown=att("terminal","t"),p:unknown=prior){return decide(p,r,t);}
function denied(x:ReturnType<typeof decide>){
 assertEquals(x.boundaryAnchorCustodyAttestationNonreuseDecision,"boundary_anchor_custody_attestation_nonreuse_manual_deny");
 assertEquals(x.custodyAttestationNonreuse,"unverified");assertEquals(x.execution,"not_attempted");assertEquals(Object.isFrozen(x),true);
 for(const [k,v] of Object.entries(x))if(typeof v==="boolean"&&k.endsWith("Allowed"))assertEquals(v,false,k);
 for(const k of ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted"])
  assertEquals(x[k as keyof typeof x],false,k);
}
// Even structurally distinct identifiers never establish trust or a positive outcome.
Deno.test("distinct root and terminal attestation/event identities remain unverified",()=>{
 const x=run();denied(x);assertEquals(x.reason,"boundary_anchor_custody_attestation_nonreuse_not_verified");
 assertEquals(x.attestationIdentityCompared,true);assertEquals(x.custodyEventIdentityCompared,true);
 assertEquals(x.custodyAttestationNonreuseChecked,true);
});
Deno.test("replayed attestation identity and custody event identity fail closed with short-circuit telemetry",()=>{
 const reusedAtt=run(att("root","r"),att("terminal","t",{attestationIdentity:"r-att"}));
 denied(reusedAtt);assertEquals(reusedAtt.reason,"boundary_anchor_custody_attestation_reuse_detected");
 assertEquals(reusedAtt.attestationIdentityCompared,false);assertEquals(reusedAtt.custodyEventIdentityCompared,false);
 const reusedEvent=run(att("root","r"),att("terminal","t",{custodyEventIdentity:"r-event"}));
 denied(reusedEvent);assertEquals(reusedEvent.reason,"boundary_anchor_custody_attestation_reuse_detected");
 assertEquals(reusedEvent.attestationIdentityCompared,true);assertEquals(reusedEvent.custodyEventIdentityCompared,false);
});
Deno.test("malformed, forged, accessor and proxy shapes fail closed",()=>{
 assertEquals(run(null).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r",{anchorKind:"terminal"})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r",{attestationIdentity:""})).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r"),att("terminal","t"),{...prior,dispatchAllowed:true}).reason,"malformed_or_hostile_input");
 assertEquals(run(att("root","r"),att("terminal","t"),{...prior,extra:true}).reason,"malformed_or_hostile_input");
 const sym={...att("root","r"),[Symbol("forged")]:true};assertEquals(run(sym).reason,"malformed_or_hostile_input");
 let reads=0;const getter=Object.defineProperty({...att("root","r")},"attestationIdentity",{get(){reads++;throw Error("getter");},enumerable:true});
 assertEquals(run(getter).reason,"malformed_or_hostile_input");assertEquals(reads,0);
 const proxy=new Proxy(att("terminal","t"),{ownKeys(){throw Error("proxy");}});
 assertEquals(run(att("root","r"),proxy).reason,"malformed_or_hostile_input");
});
