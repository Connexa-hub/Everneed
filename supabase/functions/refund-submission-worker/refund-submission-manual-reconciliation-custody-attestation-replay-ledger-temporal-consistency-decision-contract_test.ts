import { assertEquals } from "jsr:@std/assert@1";
import { decideRefundSnapshotEvidenceCustodyReplayNonreuse as priorCustody } from "./refund-submission-manual-reconciliation-refund-snapshot-evidence-custody-replay-nonreuse-decision-contract.ts";
import { decideRefundSnapshotCustodyAttestationReplayLedgerBinding as priorBinding } from "./refund-submission-manual-reconciliation-refund-snapshot-custody-attestation-replay-ledger-binding-decision-contract.ts";
import { decideCustodyAttestationReplayLedgerTemporalConsistency as decide } from "./refund-submission-manual-reconciliation-custody-attestation-replay-ledger-temporal-consistency-decision-contract.ts";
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
const priorEvidence = priorCustody(binding,custody,replay);
const priorDecision = priorBinding(priorEvidence,{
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
const attestation = {
  attestationIdentity:"att-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",custodianIdentity:"custodian-1",
  authorityReference:"authority-1",replayKey:"replay-1",attestedAt:110,validFrom:100,validUntil:200,
  revokedAt:null,attestationState:"active",
};
const ledger = {
  ledgerIdentity:"ledger-1",snapshotIdentity:"snap-1",evidenceIdentity:"evidence-1",
  evidenceDigest:"digest-1",custodyEventIdentity:"custody-2",replayKey:"replay-1",
  replayClaimIdentity:"claim-2",ledgerEntryIdentity:"entry-1",ledgerSequence:7,
  claimState:"pending",observedAt:111,consumedAt:null,expiresAt:200,ledgerBindingState:"present",
};
function check(reason:string,p:unknown=priorDecision,a:unknown=attestation,l:unknown=ledger) {
  const out=decide(p,a,l);
  assertEquals(out.reason,reason);
  assertEquals(out.custodyAttestationReplayLedgerTemporalDecision,"custody_attestation_replay_ledger_temporal_manual_deny");
  assertEquals(out.execution,"not_attempted");
  assertEquals(Object.isFrozen(out),true);
  for(const [key,value] of Object.entries(out)) if(typeof value==="boolean") assertEquals(value,false,key);
}
Deno.test("well-formed chronology remains denied without authoritative attestation and ledger trust",()=>check("custody_attestation_or_replay_ledger_authority_not_verified"));
Deno.test("missing, null, primitive and incomplete inputs fail closed",()=>{for(const x of [null,0,"x",[],{}])check("malformed_or_hostile_input",x);check("malformed_or_hostile_input",priorDecision,null,ledger);check("malformed_or_hostile_input",priorDecision,attestation,null);});
Deno.test("extra string and symbol properties are rejected",()=>{const sym=Symbol("extra");check("malformed_or_hostile_input",priorDecision,{...attestation,extra:true});check("malformed_or_hostile_input",priorDecision,{...attestation,[sym]:true});check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,extra:true});});
Deno.test("attestation validity window must contain attestedAt",()=>{check("attestation_lifecycle_inconsistent",priorDecision,{...attestation,validFrom:120});check("attestation_lifecycle_inconsistent",priorDecision,{...attestation,validUntil:105});check("attestation_lifecycle_inconsistent",priorDecision,{...attestation,validFrom:220,validUntil:200});});
Deno.test("revocation state and timestamp must agree chronologically",()=>{check("attestation_lifecycle_inconsistent",priorDecision,{...attestation,attestationState:"revoked"});check("attestation_lifecycle_inconsistent",priorDecision,{...attestation,attestationState:"revoked",revokedAt:109});check("attestation_lifecycle_inconsistent",priorDecision,{...attestation,attestationState:"active",revokedAt:150});});
Deno.test("expired attestation requires a bounded validity window",()=>{check("attestation_lifecycle_inconsistent",priorDecision,{...attestation,attestationState:"expired",validUntil:null});});
Deno.test("replay observation cannot predate attestation",()=>check("replay_claim_lifecycle_inconsistent",priorDecision,attestation,{...ledger,observedAt:109}));
Deno.test("replay expiry cannot predate observation or consumption",()=>{check("replay_claim_lifecycle_inconsistent",priorDecision,attestation,{...ledger,expiresAt:110});check("replay_claim_lifecycle_inconsistent",priorDecision,attestation,{...ledger,claimState:"consumed",consumedAt:112,expiresAt:111});});
Deno.test("consumed claim state requires a valid consumption timestamp",()=>{check("replay_claim_lifecycle_inconsistent",priorDecision,attestation,{...ledger,claimState:"consumed"});check("replay_claim_lifecycle_inconsistent",priorDecision,attestation,{...ledger,claimState:"pending",consumedAt:120});check("replay_claim_lifecycle_inconsistent",priorDecision,attestation,{...ledger,claimState:"consumed",consumedAt:110});});
Deno.test("expired replay claim requires an expiry timestamp",()=>check("replay_claim_lifecycle_inconsistent",priorDecision,attestation,{...ledger,claimState:"expired",expiresAt:null}));
Deno.test("malformed timestamps and lifecycle states fail closed",()=>{check("malformed_or_hostile_input",priorDecision,{...attestation,attestedAt:"not-a-time"});check("malformed_or_hostile_input",priorDecision,attestation,{...ledger,claimState:"unknown"});});
Deno.test("getters and hostile or revoked proxies fail closed",()=>{const getter=Object.defineProperty({...attestation},"attestationIdentity",{get(){throw Error("getter invoked");}});const hostile=new Proxy({...ledger},{ownKeys(){throw Error("hostile ownKeys");}});check("malformed_or_hostile_input",priorDecision,getter);check("malformed_or_hostile_input",priorDecision,attestation,hostile);const revoked=Proxy.revocable({...attestation},{});revoked.revoke();check("malformed_or_hostile_input",priorDecision,revoked.proxy);});

Deno.test("replay observation is strictly before attestation validUntil (equality denied)",()=>{
  check("custody_attestation_or_replay_ledger_authority_not_verified",priorDecision,{...attestation,validUntil:112},{...ledger,observedAt:111});
  check("replay_claim_lifecycle_inconsistent",priorDecision,{...attestation,validUntil:111},{...ledger,observedAt:111});
  check("replay_claim_lifecycle_inconsistent",priorDecision,{...attestation,validUntil:110},{...ledger,observedAt:111});
});
Deno.test("replay observation is strictly before revocation (equality denied)",()=>{
  const revoked={...attestation,attestationState:"revoked",revokedAt:150};
  check("custody_attestation_or_replay_ledger_authority_not_verified",priorDecision,revoked,{...ledger,observedAt:149});
  check("replay_claim_lifecycle_inconsistent",priorDecision,revoked,{...ledger,observedAt:150});
  check("replay_claim_lifecycle_inconsistent",priorDecision,revoked,{...ledger,observedAt:151});
});
Deno.test("null validity and revocation bounds are not invented",()=>{
  check("custody_attestation_or_replay_ledger_authority_not_verified",priorDecision,{...attestation,validUntil:null,revokedAt:null},{...ledger,observedAt:500,expiresAt:null});
  const revoked={...attestation,attestationState:"revoked",revokedAt:150,validUntil:null};
  check("custody_attestation_or_replay_ledger_authority_not_verified",priorDecision,revoked,{...ledger,observedAt:149});
  check("replay_claim_lifecycle_inconsistent",priorDecision,revoked,{...ledger,observedAt:150});
});
