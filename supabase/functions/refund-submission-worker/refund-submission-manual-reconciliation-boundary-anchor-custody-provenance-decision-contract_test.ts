import { assertEquals } from "jsr:@std/assert@1";
import { decideRefundSnapshotEvidenceCustodyReplayNonreuse as priorCustody } from "./refund-submission-manual-reconciliation-refund-snapshot-evidence-custody-replay-nonreuse-decision-contract.ts";
import { decideRefundSnapshotCustodyAttestationReplayLedgerBinding as priorBinding } from "./refund-submission-manual-reconciliation-refund-snapshot-custody-attestation-replay-ledger-binding-decision-contract.ts";
import { decideBoundaryAnchorCustodyProvenance as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-provenance-decision-contract.ts";

const boundary = {
  provenanceChainBoundaryAnchorDecision:"provenance_chain_boundary_anchor_manual_deny",
  boundaryShapeChecked:false,rootAnchorComplete:false,terminalAnchorComplete:false,
  outerBoundaryLinksResolved:false,independentAnchorEvidenceVerified:false,
  provenanceTrusted:false,lifecycleTrusted:false,evidenceAccepted:false,snapshotTrusted:false,
  settlementAuthorized:false,settlementAllowed:false,reconciliationClosureAllowed:false,
  closureAllowed:false,evidenceReadAllowed:false,evidenceDisclosureAllowed:false,
  evidencePersistenceAllowed:false,receiptIssueAllowed:false,receiptAcceptanceAllowed:false,
  replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,dispatchAllowed:false,
  providerCallAllowed:false,settlementSubmissionAllowed:false,settlementReleaseAllowed:false,
  journalWriteAllowed:false,releaseAllowed:false,retryAllowed:false,automaticReconciliationAllowed:false,
  migrationAllowed:false,stagingWriteAllowed:false,productionWriteAllowed:false,
  execution:"not_attempted",reason:"provenance_chain_authority_not_verified",
};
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
const root=()=>({anchorKind:"root",anchorIdentity:"root-anchor",provenanceIdentity:"root-provenance",
  sourceIdentity:"source-1",sourceDigest:"source-root",sourceVersion:"v0",
  evidenceIdentity:"root-evidence",evidenceDigest:"root-digest",observedAt:80});
const terminal=()=>({anchorKind:"terminal",anchorIdentity:"terminal-anchor",provenanceIdentity:"terminal-provenance",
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
function evidenceBinding(r:unknown=root(),t:unknown=terminal(),b:unknown=boundary) {
  return Object.freeze({boundaryDecision:b,rootAnchor:Object.freeze({...r as object}),
    terminalAnchor:Object.freeze({...t as object})});
}
function run(r:unknown=root(),ra:unknown=prior("root"),rat:unknown=att("root"),rl:unknown=ledger("root"),
  t:unknown=terminal(),ta:unknown=prior("terminal"),tat:unknown=att("terminal"),tl:unknown=ledger("terminal"),
  b:unknown=boundary, binding:unknown=evidenceBinding(r,t,b)) {
  return decide(b,r,ra,rat,rl,t,ta,tat,tl,binding);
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
Deno.test("prior boundary decision cannot be forged or promoted",()=>{
  check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),terminal(),prior("terminal"),att("terminal"),ledger("terminal"),{...boundary,dispatchAllowed:true});
  const sym=Symbol("extra");
  check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),terminal(),prior("terminal"),att("terminal"),ledger("terminal"),{...boundary,[sym]:true});
});

Deno.test("root and terminal observedAt require canonical nonnegative safe epochs",()=>{
  const invalid: unknown[]=[null,{},NaN,-1,Number.MAX_SAFE_INTEGER+1,"not-a-time",
    "2026-01-01T00:00:00Z","2026-01-01T00:00:00.000+00:00","2026-02-30T00:00:00.000Z"];
  for(const value of invalid) {
    check("malformed_or_hostile_input",{...root(),observedAt:value});
    check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),
      {...terminal(),observedAt:value});
  }
  check("boundary_anchor_custody_authority_not_verified",{...root(),observedAt:0});
  check("boundary_anchor_custody_authority_not_verified",root(),prior("root"),att("root"),ledger("root"),
    {...terminal(),observedAt:"2026-12-31T00:00:00.000Z"});
});
Deno.test("immutable boundary evidence binding rejects substituted anchors and identity, digest, version or time mismatches",()=>{
  const mutations: Array<[string,unknown]>=[
    ["anchorIdentity","substitute-anchor"],["provenanceIdentity","substitute-provenance"],
    ["sourceIdentity","substitute-source"],["sourceDigest","substitute-source-digest"],
    ["sourceVersion","v99"],["observedAt",81],["evidenceIdentity","substitute-evidence"],
    ["evidenceDigest","substitute-evidence-digest"],
  ];
  for(const [key,value] of mutations) {
    const altered={...root(),[key]:value};
    check("boundary_anchor_evidence_provenance_inconsistent",root(),prior("root"),att("root"),ledger("root"),
      terminal(),prior("terminal"),att("terminal"),ledger("terminal"),boundary,evidenceBinding(altered,terminal()));
    const alteredTerminal={...terminal(),[key]:value};
    check("boundary_anchor_evidence_provenance_inconsistent",root(),prior("root"),att("root"),ledger("root"),
      terminal(),prior("terminal"),att("terminal"),ledger("terminal"),boundary,evidenceBinding(root(),alteredTerminal));
  }
  const substitutedRoot={...root(),anchorIdentity:"other-root"};
  check("boundary_anchor_evidence_provenance_inconsistent",substitutedRoot,prior("root"),att("root"),ledger("root"));
  const substitutedTerminal={...terminal(),anchorIdentity:"other-terminal"};
  check("boundary_anchor_evidence_provenance_inconsistent",root(),prior("root"),att("root"),ledger("root"),
    substitutedTerminal,prior("terminal"),att("terminal"),ledger("terminal"));
  check("malformed_or_hostile_input",root(),prior("root"),att("root"),ledger("root"),terminal(),
    prior("terminal"),att("terminal"),ledger("terminal"),boundary,{boundaryDecision:{...boundary},rootAnchor:root(),terminalAnchor:terminal()});
});
