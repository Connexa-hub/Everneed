import { assertEquals } from "jsr:@std/assert@1";
import { decideRefundSnapshotEvidenceCustodyReplayNonreuse as priorCustody } from "./refund-submission-manual-reconciliation-refund-snapshot-evidence-custody-replay-nonreuse-decision-contract.ts";
import { decideRefundSnapshotCustodyAttestationReplayLedgerBinding as priorBinding } from "./refund-submission-manual-reconciliation-refund-snapshot-custody-attestation-replay-ledger-binding-decision-contract.ts";
import { decideBoundaryAnchorCustodyProvenance as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-provenance-decision-contract.ts";
import { decideProvenanceChainBoundaryAnchors } from "./refund-submission-manual-reconciliation-provenance-chain-boundary-anchor-decision-contract.ts";
import { decideCustodyAttestationReplayLedgerTemporalConsistency } from "./refund-submission-manual-reconciliation-custody-attestation-replay-ledger-temporal-consistency-decision-contract.ts";


const priorTemporal = {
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
function chain() {
  const p=(id:string,prev:string,next:string,version:string,digest:string,recorded:number,transition:number)=>({
    provenanceIdentity:id,sourceIdentity:"source-1",sourceDigest:digest,sourceVersion:version,
    predecessorIdentity:prev,successorIdentity:next,provenanceState:"superseded",recordedAt:recorded,transitionAt:transition});
  const l=(id:string,version:string,digest:string,effective:number)=>({
    lifecycleIdentity:id,sourceIdentity:"source-1",sourceDigest:digest,sourceVersion:version,
    lifecycleState:"superseded",effectiveAt:effective,expiresAt:500,revokedAt:null});
  return [
    {provenance:p("p1","p0","p2","v1","d1",100,110),lifecycle:l("l1","v1","d1",90)},
    {provenance:p("p2","p1","p3","v2","d2",120,130),lifecycle:l("l2","v2","d2",110)},
  ];
}

function prior(prefix:string) {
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
  const custody = {snapshotIdentity:"snap-shared",evidenceIdentity:prefix+"-evidence",
    evidenceDigest:prefix+"-digest",custodyEventIdentity:prefix+"-custody",
    custodianIdentity:prefix+"-custodian",custodianAuthorityReference:prefix+"-authority",
    replayKey:prefix+"-replay",priorCustodyEventIdentity:prefix+"-prev",
    nextCustodyEventIdentity:prefix+"-next",custodySequence:2,observedAt:100,recordedAt:101,revokedAt:null};
  const replay = {snapshotIdentity:"snap-shared",evidenceIdentity:prefix+"-evidence",
    replayKey:prefix+"-replay",replayClaimIdentity:prefix+"-claim",priorClaimIdentity:prefix+"-claim-prev",
    successorClaimIdentity:prefix+"-claim-next",claimState:"pending",observedAt:100,consumedAt:null,expiresAt:200};
  const priorEvidence = priorCustody(binding,custody,replay);
  return priorBinding(priorEvidence,{
    attestationIdentity:prefix+"-att",snapshotIdentity:"snap-shared",
    evidenceIdentity:prefix+"-evidence",evidenceDigest:prefix+"-digest",
    custodyEventIdentity:prefix+"-custody",custodianIdentity:prefix+"-custodian",
    authorityReference:prefix+"-authority",replayKey:prefix+"-replay",
    attestedAt:110,validFrom:100,validUntil:200,revokedAt:null,attestationState:"active",
  },{
    ledgerIdentity:prefix+"-ledger",snapshotIdentity:"snap-shared",
    evidenceIdentity:prefix+"-evidence",evidenceDigest:prefix+"-digest",
    custodyEventIdentity:prefix+"-custody",replayKey:prefix+"-replay",
    replayClaimIdentity:prefix+"-claim",ledgerEntryIdentity:prefix+"-entry",ledgerSequence:1,
    claimState:"pending",observedAt:111,consumedAt:null,expiresAt:200,ledgerBindingState:"present",
  });
}
const root=()=>({anchorKind:"root",anchorIdentity:"root-anchor",provenanceIdentity:"p0",
  sourceIdentity:"source-1",sourceDigest:"source-root",sourceVersion:"v0",
  evidenceIdentity:"root-evidence",evidenceDigest:"root-digest",observedAt:80});
const terminal=()=>({anchorKind:"terminal",anchorIdentity:"terminal-anchor",provenanceIdentity:"p3",
  sourceIdentity:"source-1",sourceDigest:"source-terminal",sourceVersion:"v3",
  evidenceIdentity:"terminal-evidence",evidenceDigest:"terminal-digest",observedAt:140});
const att=(prefix:string)=>({attestationIdentity:prefix+"-att",snapshotIdentity:"snap-shared",
  evidenceIdentity:prefix+"-evidence",evidenceDigest:prefix+"-digest",
  custodyEventIdentity:prefix+"-custody",custodianIdentity:prefix+"-custodian",
  authorityReference:prefix+"-authority",replayKey:prefix+"-replay",
  attestedAt:110,validFrom:100,validUntil:200,revokedAt:null,attestationState:"active"});
const ledger=(prefix:string)=>({ledgerIdentity:prefix+"-ledger",snapshotIdentity:"snap-shared",
  evidenceIdentity:prefix+"-evidence",evidenceDigest:prefix+"-digest",
  custodyEventIdentity:prefix+"-custody",replayKey:prefix+"-replay",
  replayClaimIdentity:prefix+"-claim",ledgerEntryIdentity:prefix+"-entry",ledgerSequence:1,
  claimState:"pending",observedAt:111,consumedAt:null,expiresAt:200,ledgerBindingState:"present"});
function run(r:unknown=root(),ra:unknown=prior("root"),rat:unknown=att("root"),rl:unknown=ledger("root"),
  t:unknown=terminal(),ta:unknown=prior("terminal"),tat:unknown=att("terminal"),tl:unknown=ledger("terminal"),
  temporal:unknown=priorTemporal, provenance:unknown=chain()) {
  return decide(temporal,provenance,r,ra,rat,rl,t,ta,tat,tl);
}
function check(reason:string,...args:Parameters<typeof run>) {
  const out=run(...args);
  assertEquals(out.reason,reason);
  assertEquals(out.boundaryAnchorCustodyProvenanceDecision,"boundary_anchor_custody_provenance_manual_deny");
  assertEquals(out.execution,"not_attempted");
  assertEquals(Object.isFrozen(out),true);
  for(const [key,value] of Object.entries(out)) if(typeof value==="boolean") assertEquals(value,false,key);
}
Deno.test("both boundary anchors bind to temporally consistent custody and replay records but remain untrusted",()=>{
  check("boundary_anchor_custody_authority_not_verified");
});
Deno.test("missing or hostile boundary, anchor, attestation and ledger inputs fail closed",()=>{
  check("malformed_or_hostile_input",null);
  check("malformed_or_hostile_input",root(),null);
  check("malformed_or_hostile_input",root(),prior("root"),null);
  check("malformed_or_hostile_input",root(),prior("root"),att("root"),null);
  const proxy=new Proxy(root(),{ownKeys(){throw Error("hostile");}});
  check("malformed_or_hostile_input",proxy);
});
Deno.test("anchor evidence identity and digest must bind to both custody and replay records",()=>{
  const a=att("root");a.evidenceDigest="forged-digest";
  check("boundary_anchor_evidence_provenance_inconsistent",root(),prior("root"),a);
  const l=ledger("terminal");l.evidenceIdentity="different-evidence";
  check("boundary_anchor_evidence_provenance_inconsistent",root(),prior("root"),att("root"),ledger("root"),terminal(),prior("terminal"),att("terminal"),l);
});
Deno.test("root and terminal custody identifiers must be distinct and share the same snapshot",()=>{
  const t=att("root");
  check("boundary_anchor_evidence_provenance_inconsistent",root(),prior("root"),att("root"),ledger("root"),terminal(),prior("terminal"),t,ledger("terminal"));
  const l=ledger("terminal");l.snapshotIdentity="other-snapshot";
  check("boundary_anchor_evidence_provenance_inconsistent",root(),prior("root"),att("root"),ledger("root"),terminal(),prior("terminal"),att("terminal"),l);
});
Deno.test("attestation and replay lifecycle inconsistencies fail closed per anchor",()=>{
  const a=att("root");a.validFrom=120;
  check("root_anchor_custody_lifecycle_inconsistent",root(),prior("root"),a);
  const l=ledger("terminal");l.observedAt=109;
  check("terminal_anchor_custody_lifecycle_inconsistent",root(),prior("root"),att("root"),ledger("root"),terminal(),prior("terminal"),att("terminal"),l);
});
Deno.test("boundary decision is recomputed from supplied chain and both anchors",()=>{
  check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),terminal(),
    prior("terminal"),att("terminal"),ledger("terminal"),null,chain());
  const c=chain();
  c[0].provenance.predecessorIdentity="substituted-root";
  check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),
    terminal(),prior("terminal"),att("terminal"),ledger("terminal"),priorTemporal,c);
  const terminalChain=chain();
  terminalChain[1].provenance.successorIdentity="substituted-terminal";
  check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),
    terminal(),prior("terminal"),att("terminal"),ledger("terminal"),priorTemporal,terminalChain);
});

Deno.test("root and terminal observedAt reject hostile and noncanonical epochs but accept canonical UTC",()=>{
  const invalid:unknown[]=[null,{},NaN,-1,Number.MAX_SAFE_INTEGER+1,"not-a-time",
    "2026-01-01T00:00:00.000+00:00","2026-02-30T00:00:00.000Z"];
  for(const value of invalid) {
    check("malformed_or_hostile_input",{...root(),observedAt:value});
    check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),
      {...terminal(),observedAt:value});
  }
  check("boundary_anchor_custody_authority_not_verified",
    {...root(),observedAt:"2026-01-01T00:00:00Z"},
    prior("root"),att("root"),ledger("root"),
    {...terminal(),observedAt:"2026-01-01T00:00:00Z"},
    prior("terminal"),att("terminal"),ledger("terminal"),priorTemporal,chain());
  // These canonical UTC strings encode the same millisecond epochs as the
  // numeric fixture (80 and 140). Keep the entire composed chain/custody
  // timeline coherent: root observation precedes first record (100), terminal
  // observation follows terminal transition (130), and both custody windows
  // remain 100..200 with replay observations at 111.
  const diagnosticRoot={...root(),observedAt:"1970-01-01T00:00:00.080Z"};
  const diagnosticTerminal={...terminal(),observedAt:"1970-01-01T00:00:00.140Z"};
  const diagnosticChain=chain();
  const diagnosticBoundary=decideProvenanceChainBoundaryAnchors(priorTemporal,diagnosticChain,diagnosticRoot,diagnosticTerminal);
  const diagnosticRootTemporal=decideCustodyAttestationReplayLedgerTemporalConsistency(prior("root"),att("root"),ledger("root"));
  const diagnosticTerminalTemporal=decideCustodyAttestationReplayLedgerTemporalConsistency(prior("terminal"),att("terminal"),ledger("terminal"));
  assertEquals(diagnosticBoundary.reason,"provenance_chain_authority_not_verified","canonical UTC anchors must pass the real composed provenance-chain boundary contract");
  assertEquals(diagnosticRootTemporal.reason,"custody_attestation_or_replay_ledger_authority_not_verified","root custody/replay composition must remain structurally valid");
  assertEquals(diagnosticTerminalTemporal.reason,"custody_attestation_or_replay_ledger_authority_not_verified","terminal custody/replay composition must remain structurally valid");
  check("boundary_anchor_custody_authority_not_verified",{...root(),observedAt:"1970-01-01T00:00:00.080Z"},
    prior("root"),att("root"),ledger("root"),{...terminal(),observedAt:"1970-01-01T00:00:00.140Z"},
    prior("terminal"),att("terminal"),ledger("terminal"),priorTemporal,chain());
});
Deno.test("root and terminal anchor substitutions are recomputed; malformed terminal anchorKind fails closed",()=>{
  const rootPairs:Array<[string,unknown]>=[
    ["anchorKind","not-root"],["anchorIdentity","root-anchor-substituted"],["provenanceIdentity","p0-substituted"],
    ["sourceIdentity","source-2"],["sourceDigest","root-digest-substituted"],
    ["sourceVersion","v0.5"],["observedAt",81],
    ["evidenceIdentity","root-evidence-substituted"],["evidenceDigest","root-evidence-digest-substituted"],
  ];
  for(const [key,value] of rootPairs) {
    const r={...root(),[key]:value};
    const pairedTerminal=key==="sourceIdentity"?{...terminal(),sourceIdentity:value as string}:terminal();
    const c=chain();
    if(key==="provenanceIdentity") c[0].provenance.predecessorIdentity=value as string;
    if(key==="sourceIdentity") for(const e of c){e.provenance.sourceIdentity=value as string;e.lifecycle.sourceIdentity=value as string;}
    const expected=key==="evidenceIdentity"||key==="evidenceDigest"?"boundary_anchor_evidence_provenance_inconsistent":key==="anchorKind"?"malformed_or_hostile_input":"boundary_anchor_custody_authority_not_verified";
    check(expected,r,prior("root"),att("root"),ledger("root"),
      pairedTerminal,prior("terminal"),att("terminal"),ledger("terminal"),priorTemporal,c);
  }
  const terminalPairs:Array<[string,unknown]>=[
    ["anchorKind","not-terminal"],["anchorIdentity","terminal-anchor-substituted"],["provenanceIdentity","p3-substituted"],
    ["sourceIdentity","source-3"],["sourceDigest","terminal-digest-substituted"],
    ["sourceVersion","v4"],["observedAt",139],
    ["evidenceIdentity","terminal-evidence-substituted"],["evidenceDigest","terminal-evidence-digest-substituted"],
  ];
  for(const [key,value] of terminalPairs) {
    const t={...terminal(),[key]:value};
    const pairedRoot=key==="sourceIdentity"?{...root(),sourceIdentity:value as string}:root();
    const c=chain();
    if(key==="provenanceIdentity") c[1].provenance.successorIdentity=value as string;
    if(key==="sourceIdentity") for(const e of c){e.provenance.sourceIdentity=value as string;e.lifecycle.sourceIdentity=value as string;}
    const expected=key==="anchorKind"?"malformed_or_hostile_input":
      key==="evidenceIdentity"||key==="evidenceDigest"?"boundary_anchor_evidence_provenance_inconsistent":"boundary_anchor_custody_authority_not_verified";
    check(expected,pairedRoot,prior("root"),att("root"),ledger("root"),
      t,prior("terminal"),att("terminal"),ledger("terminal"),priorTemporal,c);
  }
});
