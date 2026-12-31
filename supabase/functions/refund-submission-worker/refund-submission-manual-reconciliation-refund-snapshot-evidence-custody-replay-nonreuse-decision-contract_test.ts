import { assertEquals } from "jsr:@std/assert@1";
import { decideRefundSnapshotEvidenceCustodyReplayNonreuse as decide } from "./refund-submission-manual-reconciliation-refund-snapshot-evidence-custody-replay-nonreuse-decision-contract.ts";
const binding = {
  refundSnapshotEvidenceBindingDecision:"refund_snapshot_evidence_binding_manual_deny",
  upstreamProvenanceDecisionTrust:"unverified", snapshotEvidenceIdentityBinding:"unverified",
  snapshotEvidenceVersionBinding:"unverified", snapshotEvidenceLineageBinding:"unverified",
  snapshotEvidenceAmountCurrencyBinding:"unverified", snapshotEvidenceReplayStatus:"unverified",
  identityFieldsCompared:false, versionFieldsCompared:false, lineageFieldsCompared:false,
  amountCurrencyFieldsCompared:false, replayChecked:false, evidenceBindingMatched:false,
  evidenceAccepted:false, snapshotTrusted:false, settlementAuthorized:false, settlementAllowed:false,
  reconciliationClosureAllowed:false, closureAllowed:false, evidenceReadAllowed:false,
  evidenceDisclosureAllowed:false, evidencePersistenceAllowed:false, receiptIssueAllowed:false,
  receiptAcceptanceAllowed:false, replayConsumptionAllowed:false, queueingAllowed:false,
  notificationAllowed:false, dispatchAllowed:false, providerCallAllowed:false,
  settlementSubmissionAllowed:false, settlementReleaseAllowed:false, journalWriteAllowed:false,
  releaseAllowed:false, retryAllowed:false, automaticReconciliationAllowed:false,
  migrationAllowed:false, stagingWriteAllowed:false, productionWriteAllowed:false,
  execution:"not_attempted", reason:"provenance_or_lineage_not_verified",
};
const custody = {
  snapshotIdentity:"snap-1", evidenceIdentity:"evidence-1", evidenceDigest:"digest-1",
  custodyEventIdentity:"custody-2", custodianIdentity:"custodian-1",
  custodianAuthorityReference:"authority-1", replayKey:"replay-1", priorCustodyEventIdentity:"custody-1",
  nextCustodyEventIdentity:"custody-3", custodySequence:2, observedAt:100,
  recordedAt:101, revokedAt:null,
};
const replay = {
  snapshotIdentity:"snap-1", evidenceIdentity:"evidence-1", replayKey:"replay-1",
  replayClaimIdentity:"claim-2", priorClaimIdentity:"claim-1",
  successorClaimIdentity:"claim-3", claimState:"pending", observedAt:100,
  consumedAt:null, expiresAt:200,
};
const expected = (reason:string, b:unknown=binding, c:unknown=custody, r:unknown=replay) => {
  const out=decide(b,c,r);
  assertEquals(out.reason,reason);
  assertEquals(out.refundSnapshotEvidenceCustodyReplayDecision,"refund_snapshot_evidence_custody_replay_manual_deny");
  assertEquals(Object.isFrozen(out),true);
  for(const [key,value] of Object.entries(out)) if(typeof value==="boolean") assertEquals(value,false,key);
  assertEquals(out.execution,"not_attempted");
};
Deno.test("consistent custody and replay records remain denied without authoritative ledgers",()=>expected("custody_continuity_or_replay_nonreuse_not_verified"));
Deno.test("null, primitive, missing and malformed contract objects fail closed",()=>{for(const x of [null,0,"x",[],{}])expected("malformed_or_hostile_input",x);expected("malformed_or_hostile_input",binding,null,replay);expected("malformed_or_hostile_input",binding,custody,null);});
Deno.test("unexpected string and symbol properties are rejected on every input object",()=>{const symbol=Symbol("extra");expected("malformed_or_hostile_input",{...binding,accepted:true});expected("malformed_or_hostile_input",{...binding,[symbol]:true});expected("malformed_or_hostile_input",binding,{...custody,accepted:true});expected("malformed_or_hostile_input",binding,custody,{...replay,accepted:true});});
Deno.test("forged positive or changed upstream binding markers are malformed",()=>{expected("malformed_or_hostile_input",{...binding,evidenceAccepted:true});expected("malformed_or_hostile_input",{...binding,evidenceBindingMatched:true});expected("malformed_or_hostile_input",{...binding,reason:"accepted"});});
Deno.test("snapshot and evidence identity mismatches deny",()=>{expected("custody_or_replay_binding_mismatch",binding,{...custody,snapshotIdentity:"other"});expected("custody_or_replay_binding_mismatch",binding,custody,{...replay,evidenceIdentity:"other"});});
Deno.test("custody and replay keys must match",()=>{expected("custody_or_replay_binding_mismatch",binding,{...custody,replayKey:"different-replay-key"});});
Deno.test("every upstream capability and comparison marker must remain false",()=>{expected("malformed_or_hostile_input",{...binding,settlementAllowed:true});expected("malformed_or_hostile_input",{...binding,releaseAllowed:true});expected("malformed_or_hostile_input",{...binding,identityFieldsCompared:true});});
Deno.test("custody event and replay claim self-lineage collisions deny",()=>{expected("custody_or_replay_binding_mismatch",binding,{...custody,priorCustodyEventIdentity:"custody-2"});expected("custody_or_replay_binding_mismatch",binding,custody,{...replay,successorClaimIdentity:"claim-2"});});
Deno.test("malformed custody sequence, timestamps and replay state deny",()=>{expected("malformed_or_hostile_input",binding,{...custody,custodySequence:-1});expected("malformed_or_hostile_input",binding,custody,{...replay,consumedAt:{}});});
Deno.test("getters, hostile proxies and revoked proxies fail closed without invoking getters",()=>{const getter=Object.defineProperty({...custody},"snapshotIdentity",{get(){throw Error("getter invoked");}});const proxy=new Proxy({...replay},{getOwnPropertyDescriptor(){throw Error("descriptor trap");}});expected("malformed_or_hostile_input",binding,getter);expected("malformed_or_hostile_input",binding,custody,proxy);const revoked=Proxy.revocable({...binding},{});revoked.revoke();expected("malformed_or_hostile_input",revoked.proxy);});
