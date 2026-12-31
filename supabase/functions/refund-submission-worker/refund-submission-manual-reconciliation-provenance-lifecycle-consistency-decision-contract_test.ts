import { assertEquals } from "jsr:@std/assert@1";
import { decideCustodyAttestationReplayLedgerTemporalConsistency as priorTemporal } from "./refund-submission-manual-reconciliation-custody-attestation-replay-ledger-temporal-consistency-decision-contract.ts";
import { decideRefundSnapshotEvidenceCustodyReplayNonreuse as priorCustody } from "./refund-submission-manual-reconciliation-refund-snapshot-evidence-custody-replay-nonreuse-decision-contract.ts";
import { decideRefundSnapshotCustodyAttestationReplayLedgerBinding as priorBinding } from "./refund-submission-manual-reconciliation-refund-snapshot-custody-attestation-replay-ledger-binding-decision-contract.ts";
import { decideProvenanceLifecycleConsistency as decide } from "./refund-submission-manual-reconciliation-provenance-lifecycle-consistency-decision-contract.ts";
const binding = {
  refundSnapshotEvidenceBindingDecision:"refund_snapshot_evidence_binding_manual_deny",
  upstreamProvenanceDecisionTrust:"unverified",snapshotEvidenceIdentityBinding:"unverified",
  snapshotEvidenceVersionBinding:"unverified",snapshotEvidenceLineageBinding:"unverified",
  snapshotEvidenceAmountCurrencyBinding:"unverified",snapshotEvidenceReplayStatus:"unverified",
  identityFieldsCompared:false,versionFieldsCompared:false,lineageFieldsCompared:false,
  amountCurrencyFieldsCompared:false,replayChecked:false,evidenceBindingMatched:false,
  evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,
  reconciliationClosureAllowed:false,closureAllowed:false,evidenceReadAllowed:false,
  evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
  receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,
  notificationAllowed:false,dispatchAllowed:false,providerCallAllowed:false,
  settlementSubmissionAllowed:false,settlementReleaseAllowed:false,journalWriteAllowed:false,
  releaseAllowed:false,retryAllowed:false,automaticReconciliationAllowed:false,
  migrationAllowed:false,stagingWriteAllowed:false,productionWriteAllowed:false,
  execution:"not_attempted",reason:"provenance_or_lineage_not_verified",
};
const custody = {snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",evidenceDigest:"digest-1",
  custodyEventIdentity:"custody-2",custodianIdentity:"custodian-1",custodianAuthorityReference:"authority-1",
  replayKey:"replay-1",priorCustodyEventIdentity:"custody-1",nextCustodyEventIdentity:"custody-3",
  custodySequence:2,observedAt:100,recordedAt:101,revokedAt:null};
const replay = {snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",replayKey:"replay-1",
  replayClaimIdentity:"claim-2",priorClaimIdentity:"claim-1",successorClaimIdentity:"claim-3",
  claimState:"pending",observedAt:100,consumedAt:null,expiresAt:200};
const priorEvidence = priorCustody(binding,custody,replay);
const priorBindingDecision = priorBinding(priorEvidence,{
  attestationIdentity:"att-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",custodianIdentity:"custodian-1",
  authorityReference:"authority-1",replayKey:"replay-1",attestedAt:110,validFrom:100,validUntil:200,
  revokedAt:null,attestationState:"active",
},{
  ledgerIdentity:"ledger-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",replayKey:"replay-1",
  replayClaimIdentity:"claim-2",ledgerEntryIdentity:"entry-1",ledgerSequence:7,
  claimState:"pending",observedAt:111,consumedAt:null,expiresAt:200,ledgerBindingState:"present",
});
const priorDecision = priorTemporal(priorBindingDecision,{
  attestationIdentity:"att-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",custodianIdentity:"custodian-1",
  authorityReference:"authority-1",replayKey:"replay-1",attestedAt:110,validFrom:100,validUntil:200,
  revokedAt:null,attestationState:"active",
},{
  ledgerIdentity:"ledger-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",replayKey:"replay-1",
  replayClaimIdentity:"claim-2",ledgerEntryIdentity:"entry-1",ledgerSequence:7,
  claimState:"pending",observedAt:111,consumedAt:null,expiresAt:200,ledgerBindingState:"present",
});
const provenance = {provenanceIdentity:"prov-1",sourceIdentity:"source-1",sourceDigest:"digest-1",
  sourceVersion:"v1",predecessorIdentity:null,successorIdentity:null,provenanceState:"current",
  recordedAt:120,transitionAt:null};
const lifecycle = {lifecycleIdentity:"life-1",sourceIdentity:"source-1",sourceDigest:"digest-1",
  sourceVersion:"v1",lifecycleState:"active",effectiveAt:120,expiresAt:300,revokedAt:null};
function check(reason:string,p:unknown=priorDecision,v:unknown=provenance,l:unknown=lifecycle) {
  const out=decide(p,v,l);
  assertEquals(out.reason,reason);
  assertEquals(out.provenanceLifecycleConsistencyDecision,"provenance_lifecycle_consistency_manual_deny");
  assertEquals(out.execution,"not_attempted");
  assertEquals(Object.isFrozen(out),true);
  for(const [key,value] of Object.entries(out)) if(typeof value==="boolean") assertEquals(value,false,key);
}
Deno.test("matching provenance and active lifecycle remain denied without authority",()=>check("provenance_or_lifecycle_authority_not_verified"));
Deno.test("missing null primitive and incomplete inputs fail closed",()=>{for(const x of [null,0,"x",[],{}])check("malformed_or_hostile_input",x);check("malformed_or_hostile_input",priorDecision,null,lifecycle);check("malformed_or_hostile_input",priorDecision,provenance,null);});
Deno.test("extra string and symbol keys fail closed",()=>{const sym=Symbol("extra");check("malformed_or_hostile_input",priorDecision,{...provenance,extra:true});check("malformed_or_hostile_input",priorDecision,{...provenance,[sym]:true});check("malformed_or_hostile_input",priorDecision,provenance,{...lifecycle,extra:true});});
Deno.test("getters and hostile or revoked proxies fail closed",()=>{const getter=Object.defineProperty({...provenance},"sourceIdentity",{get(){throw Error("getter");}});const hostile=new Proxy({...lifecycle},{ownKeys(){throw Error("proxy");}});check("malformed_or_hostile_input",priorDecision,getter);check("malformed_or_hostile_input",priorDecision,provenance,hostile);const revoked=Proxy.revocable({...provenance},{});revoked.revoke();check("malformed_or_hostile_input",priorDecision,revoked.proxy);});
Deno.test("source identity digest and version must agree",()=>{check("provenance_lifecycle_inconsistent",priorDecision,{...provenance,sourceIdentity:"other"});check("provenance_lifecycle_inconsistent",priorDecision,provenance,{...lifecycle,sourceDigest:"other"});check("provenance_lifecycle_inconsistent",priorDecision,provenance,{...lifecycle,sourceVersion:"v2"});});
Deno.test("provenance and lifecycle states must correspond",()=>{check("provenance_lifecycle_inconsistent",priorDecision,{...provenance,provenanceState:"revoked"});check("provenance_lifecycle_inconsistent",priorDecision,{...provenance,provenanceState:"superseded"},{...lifecycle,lifecycleState:"active"});});
Deno.test("effectiveAt may equal recordedAt but may not follow it",()=>{check("provenance_or_lifecycle_authority_not_verified",priorDecision,provenance,{...lifecycle,effectiveAt:120});check("provenance_lifecycle_inconsistent",priorDecision,provenance,{...lifecycle,effectiveAt:121});});
Deno.test("active expiry equality is denied",()=>{check("provenance_or_lifecycle_authority_not_verified",priorDecision,provenance,{...lifecycle,expiresAt:121});check("provenance_lifecycle_inconsistent",priorDecision,provenance,{...lifecycle,expiresAt:120});});
Deno.test("supersession transition must be strictly later than record time",()=>{const p={...provenance,provenanceState:"superseded",predecessorIdentity:"prev",successorIdentity:"next",transitionAt:121};const l={...lifecycle,lifecycleState:"superseded"};check("provenance_or_lifecycle_authority_not_verified",priorDecision,p,l);check("provenance_lifecycle_inconsistent",priorDecision,{...p,transitionAt:120},l);});
Deno.test("revocation transition must agree exactly with lifecycle revocation",()=>{const p={...provenance,provenanceState:"revoked",predecessorIdentity:"prev",transitionAt:130};const l={...lifecycle,lifecycleState:"revoked",revokedAt:130};check("provenance_or_lifecycle_authority_not_verified",priorDecision,p,l);check("provenance_lifecycle_inconsistent",priorDecision,p,{...l,revokedAt:131});});
Deno.test("expired state requires matching expiry transition",()=>{const p={...provenance,provenanceState:"expired",predecessorIdentity:"prev",transitionAt:300,recordedAt:301};const l={...lifecycle,lifecycleState:"expired",expiresAt:300};check("provenance_or_lifecycle_authority_not_verified",priorDecision,p,l);check("provenance_lifecycle_inconsistent",priorDecision,{...p,transitionAt:301},l);});
Deno.test("malformed timestamps and states fail closed",()=>{check("malformed_or_hostile_input",priorDecision,{...provenance,recordedAt:"yesterday"});check("malformed_or_hostile_input",priorDecision,provenance,{...lifecycle,lifecycleState:"unknown"});});
