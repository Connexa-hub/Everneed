import { assertEquals } from "jsr:@std/assert@1";
import { decideRefundSnapshotEvidenceCustodyReplayNonreuse as prior } from "./refund-submission-manual-reconciliation-refund-snapshot-evidence-custody-replay-nonreuse-decision-contract.ts";
import { decideRefundSnapshotCustodyAttestationReplayLedgerBinding as decide } from "./refund-submission-manual-reconciliation-refund-snapshot-custody-attestation-replay-ledger-binding-decision-contract.ts";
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
const custody = {
  snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",evidenceDigest:"digest-1",
  custodyEventIdentity:"custody-2",custodianIdentity:"custodian-1",
  custodianAuthorityReference:"authority-1",replayKey:"replay-1",priorCustodyEventIdentity:"custody-1",
  nextCustodyEventIdentity:"custody-3",custodySequence:2,observedAt:100,recordedAt:101,revokedAt:null,
};
const replay = {
  snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",replayKey:"replay-1",
  replayClaimIdentity:"claim-2",priorClaimIdentity:"claim-1",successorClaimIdentity:"claim-3",
  claimState:"pending",observedAt:100,consumedAt:null,expiresAt:200,
};
const priorDecision = prior(binding,custody,replay);
const attestation = {
  attestationIdentity:"att-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",custodianIdentity:"custodian-1",
  authorityReference:"authority-1",replayKey:"replay-1",attestedAt:110,validFrom:100,validUntil:200,
  revokedAt:null,attestationState:"active",
};
const ledger = {
  ledgerIdentity:"ledger-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",replayKey:"replay-1",replayClaimIdentity:"claim-2",ledgerEntryIdentity:"entry-1",
  ledgerSequence:7,claimState:"pending",observedAt:111,consumedAt:null,expiresAt:200,
  ledgerBindingState:"present",
};
function check(reason:string,p:unknown=priorDecision,a:unknown=attestation,l:unknown=ledger) {
  const out=decide(p,a,l);
  assertEquals(out.reason,reason);
  assertEquals(out.refundSnapshotCustodyAttestationReplayLedgerDecision,"refund_snapshot_custody_attestation_replay_ledger_manual_deny");
  assertEquals(out.execution,"not_attempted");
  assertEquals(Object.isFrozen(out),true);
  for(const [key,value] of Object.entries(out)) if(typeof value==="boolean") assertEquals(value,false,key);
}
Deno.test("well-shaped attestation and ledger binding remain denied without authoritative verification",()=>check("custody_attestation_or_replay_ledger_authority_not_verified"));
Deno.test("missing, null, primitive and incomplete inputs fail closed",()=>{for(const x of [null,0,"x",[],{}])check("malformed_or_hostile_input",x);check("malformed_or_hostile_input",priorDecision,null,ledger);check("malformed_or_hostile_input",priorDecision,attestation,null);});
Deno.test("extra string and symbol properties are rejected",()=>{const sym=Symbol("extra");check("malformed_or_hostile_input",priorDecision,{...attestation,extra:true});check("malformed_or_hostile_input",priorDecision,{...attestation,[sym]:true});check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,extra:true});});
Deno.test("custody attestation must bind the snapshot and evidence identities",()=>{check("custody_attestation_binding_mismatch",priorDecision,{...attestation,snapshotIdentity:"other"});check("custody_attestation_binding_mismatch",priorDecision,{...attestation,evidenceIdentity:"other"});});
Deno.test("replay ledger must bind snapshot, evidence, digest and custody event",()=>{check("custody_attestation_binding_mismatch",priorDecision,attestation,{...ledger,snapshotIdentity:"other"});check("custody_attestation_binding_mismatch",priorDecision,attestation,{...ledger,evidenceIdentity:"other"});check("custody_attestation_binding_mismatch",priorDecision,attestation,{...ledger,evidenceDigest:"other"});check("custody_attestation_binding_mismatch",priorDecision,attestation,{...ledger,custodyEventIdentity:"other"});});
Deno.test("attestation and ledger replay keys must match",()=>{check("replay_ledger_binding_mismatch",priorDecision,{...attestation,replayKey:"other"});});
Deno.test("each required attestation field is mandatory",()=>{const missing={...attestation} as Record<string,unknown>;delete missing.authorityReference;check("malformed_or_hostile_input",priorDecision,missing);});
Deno.test("each required ledger field is mandatory",()=>{const missing={...ledger} as Record<string,unknown>;delete missing.ledgerEntryIdentity;check("malformed_or_hostile_input",priorDecision,attestation,missing);});
Deno.test("ledger-side replay key mismatch fails closed",()=>check("replay_ledger_binding_mismatch",priorDecision,attestation,{...ledger,replayKey:"other"}));
Deno.test("attestation time format and state are explicit",()=>{check("malformed_or_hostile_input",priorDecision,{...attestation,attestedAt:"yesterday"});check("malformed_or_hostile_input",priorDecision,{...attestation,attestedAt:"2026-02-30T12:00:00Z"});check("malformed_or_hostile_input",priorDecision,{...attestation,attestationState:"maybe"});});
Deno.test("ledger time format and claim/binding states are explicit",()=>{check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,observedAt:"soon"});check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,claimState:"unknown"});check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,ledgerBindingState:"maybe"});});
Deno.test("malformed ledger sequence and replay state fail closed",()=>{check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,ledgerSequence:-1});check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,consumedAt:{}});check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,ledgerBindingState:""});});
Deno.test("upstream custody decision with a positive capability is rejected",()=>{const positiveCapability:Record<string,unknown>={...priorDecision,evidenceAccepted:true};check("malformed_or_hostile_input",positiveCapability);});
Deno.test("getters and hostile proxies fail closed without reading accessors",()=>{const getter=Object.defineProperty({...attestation},"attestationIdentity",{get(){throw Error("getter invoked");}});const hostile=new Proxy({...ledger},{ownKeys(){throw Error("hostile ownKeys");}});check("malformed_or_hostile_input",priorDecision,getter);check("malformed_or_hostile_input",priorDecision,attestation,hostile);const revoked=Proxy.revocable({...attestation},{});revoked.revoke();check("malformed_or_hostile_input",priorDecision,revoked.proxy);});
