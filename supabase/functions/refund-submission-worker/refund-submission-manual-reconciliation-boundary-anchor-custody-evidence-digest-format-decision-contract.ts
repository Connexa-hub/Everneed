// FIN-03 offline deny-only gate: enforce canonical SHA-256 text shape for boundary-anchor evidence digests.
// Digest syntax is not hash recomputation, signature verification, provenance proof, or custody verification.
type Obj=Record<string,unknown>;
type Reason="malformed_or_hostile_input"|"boundary_anchor_custody_evidence_digest_format_invalid"|"boundary_anchor_custody_evidence_digest_format_not_verified";
export type BoundaryAnchorCustodyEvidenceDigestFormatDecision=Readonly<{
 boundaryAnchorCustodyEvidenceDigestFormatDecision:"boundary_anchor_custody_evidence_digest_format_manual_deny";
 priorEvidenceDistinctnessCompletenessDecisionChecked:boolean;rootAttestationShapeChecked:boolean;terminalAttestationShapeChecked:boolean;
 rootEvidenceDigestShapeChecked:boolean;terminalEvidenceDigestShapeChecked:boolean;crossAnchorEvidenceDigestFormatChecked:boolean;
 evidenceDigestFormat:"unverified";
 authorityVerified:false;delegationVerified:false;provenanceTrusted:false;custodyTrusted:false;custodyAttestationTrusted:false;
 evidenceAccepted:false;snapshotTrusted:false;settlementAuthorized:false;settlementAllowed:false;closureAllowed:false;
 evidenceReadAllowed:false;evidenceDisclosureAllowed:false;evidencePersistenceAllowed:false;receiptIssueAllowed:false;
 receiptAcceptanceAllowed:false;replayConsumptionAllowed:false;queueingAllowed:false;notificationAllowed:false;dispatchAllowed:false;
 providerCallAllowed:false;releaseAllowed:false;retryAllowed:false;migrationAllowed:false;stagingWriteAllowed:false;productionWriteAllowed:false;
 execution:"not_attempted";reason:Reason;
}>;
const priorKeys=["boundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision","priorEvidenceDistinctnessDecisionChecked",
 "priorCustodianDistinctnessDecisionChecked","rootAttestationShapeChecked","terminalAttestationShapeChecked","rootEvidenceIdentityChecked",
 "terminalEvidenceIdentityChecked","crossAnchorEvidenceIdentityCompared","rootEvidenceDigestChecked","terminalEvidenceDigestChecked",
 "crossAnchorEvidenceDigestCompared","allEvidenceDistinctnessChecksComplete","custodyEvidenceDistinctness","authorityVerified",
 "delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted",
 "settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed","evidenceDisclosureAllowed","evidencePersistenceAllowed",
 "receiptIssueAllowed","receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed",
 "providerCallAllowed","releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed","execution","reason"] as const;
const attestationKeys=["anchorKind","attestationIdentity","evidenceIdentity","evidenceDigest","custodyEventIdentity","custodianIdentity",
 "authorityReference","authorityAttestedAt","attestedAt","validFrom","validUntil","revokedAt","attestationState"] as const;
const checkKeys=["priorEvidenceDistinctnessDecisionChecked","priorCustodianDistinctnessDecisionChecked","rootAttestationShapeChecked",
 "terminalAttestationShapeChecked","rootEvidenceIdentityChecked","terminalEvidenceIdentityChecked","crossAnchorEvidenceIdentityCompared",
 "rootEvidenceDigestChecked","terminalEvidenceDigestChecked","crossAnchorEvidenceDigestCompared","allEvidenceDistinctnessChecksComplete"] as const;
const capabilities=["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted","evidenceAccepted",
 "snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed","evidenceDisclosureAllowed",
 "evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed",
 "notificationAllowed","dispatchAllowed","providerCallAllowed","releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed",
 "productionWriteAllowed"] as const;
function exact(value:unknown,keys:readonly string[]):Obj|null{
 try{if(typeof value!=="object"||value===null||Array.isArray(value))return null;
 const own=Reflect.ownKeys(value);if(own.length!==keys.length||own.some(k=>typeof k!=="string"||!keys.includes(k)))return null;
 const out:Obj=Object.create(null);for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);
 if(!d||!("value"in d)||!d.enumerable)return null;const kind=typeof d.value;
 if(d.value!==null&&kind!=="string"&&kind!=="boolean"&&kind!=="number")return null;out[key]=d.value;}return out;
 }catch{return null;}
}
const nonempty=(v:unknown):v is string=>typeof v==="string"&&v.length>0&&v.trim()===v;
const sha256Hex=(v:unknown):v is string=>typeof v==="string"&&v.length===64&&/^[0-9a-f]{64}$/.test(v);
export function decideBoundaryAnchorCustodyEvidenceDigestFormat(priorInput:unknown,rootInput:unknown,terminalInput:unknown):BoundaryAnchorCustodyEvidenceDigestFormatDecision{
 type Checks=Partial<Pick<BoundaryAnchorCustodyEvidenceDigestFormatDecision,"priorEvidenceDistinctnessCompletenessDecisionChecked"|
 "rootAttestationShapeChecked"|"terminalAttestationShapeChecked"|"rootEvidenceDigestShapeChecked"|
 "terminalEvidenceDigestShapeChecked"|"crossAnchorEvidenceDigestFormatChecked">>;
 const deny=(reason:Reason,c:Checks={}):BoundaryAnchorCustodyEvidenceDigestFormatDecision=>Object.freeze({
 boundaryAnchorCustodyEvidenceDigestFormatDecision:"boundary_anchor_custody_evidence_digest_format_manual_deny",
 priorEvidenceDistinctnessCompletenessDecisionChecked:c.priorEvidenceDistinctnessCompletenessDecisionChecked??false,
 rootAttestationShapeChecked:c.rootAttestationShapeChecked??false,terminalAttestationShapeChecked:c.terminalAttestationShapeChecked??false,
 rootEvidenceDigestShapeChecked:c.rootEvidenceDigestShapeChecked??false,terminalEvidenceDigestShapeChecked:c.terminalEvidenceDigestShapeChecked??false,
 crossAnchorEvidenceDigestFormatChecked:c.crossAnchorEvidenceDigestFormatChecked??false,evidenceDigestFormat:"unverified",
 authorityVerified:false,delegationVerified:false,provenanceTrusted:false,custodyTrusted:false,custodyAttestationTrusted:false,
 evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,evidenceReadAllowed:false,
 evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,receiptAcceptanceAllowed:false,
 replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,dispatchAllowed:false,providerCallAllowed:false,
 releaseAllowed:false,retryAllowed:false,migrationAllowed:false,stagingWriteAllowed:false,productionWriteAllowed:false,
 execution:"not_attempted",reason});
 try{
 const prior=exact(priorInput,priorKeys);
 if(!prior||prior.boundaryAnchorCustodyEvidenceDistinctnessCompletenessDecision!=="boundary_anchor_custody_evidence_distinctness_completeness_manual_deny"||
 prior.reason!=="custody_evidence_distinctness_completeness_not_verified"||prior.custodyEvidenceDistinctness!=="unverified"||
 prior.execution!=="not_attempted"||checkKeys.some(k=>prior[k]!==true)||capabilities.some(k=>prior[k]!==false))return deny("malformed_or_hostile_input");
 const p:Checks={priorEvidenceDistinctnessCompletenessDecisionChecked:true};
 const root=exact(rootInput,attestationKeys);
 if(!root||root.anchorKind!=="root"||![root.attestationIdentity,root.evidenceIdentity,root.custodyEventIdentity,root.custodianIdentity,root.authorityReference].every(nonempty)||
 root.revokedAt!==null||root.attestationState!=="active")return deny("malformed_or_hostile_input",p);
 const r:Checks={...p,rootAttestationShapeChecked:true};
 const terminal=exact(terminalInput,attestationKeys);
 if(!terminal||terminal.anchorKind!=="terminal"||![terminal.attestationIdentity,terminal.evidenceIdentity,terminal.custodyEventIdentity,terminal.custodianIdentity,terminal.authorityReference].every(nonempty)||
 terminal.revokedAt!==null||terminal.attestationState!=="active")return deny("malformed_or_hostile_input",r);
 const both:Checks={...r,terminalAttestationShapeChecked:true};
 if(!sha256Hex(root.evidenceDigest))return deny("boundary_anchor_custody_evidence_digest_format_invalid",both);
 const rootDigest:Checks={...both,rootEvidenceDigestShapeChecked:true};
 if(!sha256Hex(terminal.evidenceDigest))return deny("boundary_anchor_custody_evidence_digest_format_invalid",rootDigest);
 return deny("boundary_anchor_custody_evidence_digest_format_not_verified",{...rootDigest,terminalEvidenceDigestShapeChecked:true,crossAnchorEvidenceDigestFormatChecked:true});
 }catch{return deny("malformed_or_hostile_input");}
}
