// FIN-03 offline deny-only non-reuse gate for root and terminal custody attestations.
type Obj = Record<string, unknown>;
type Reason = "malformed_or_hostile_input" | "boundary_anchor_custody_attestation_reuse_detected" |
  "boundary_anchor_custody_attestation_nonreuse_not_verified";
export type BoundaryAnchorCustodyAttestationNonreuseDecision = Readonly<{
  boundaryAnchorCustodyAttestationNonreuseDecision: "boundary_anchor_custody_attestation_nonreuse_manual_deny";
  priorAuthorityLifecycleBindingDecisionChecked: boolean;
  rootAttestationShapeChecked: boolean; terminalAttestationShapeChecked: boolean;
  attestationIdentityCompared: boolean; custodyEventIdentityCompared: boolean;
  custodyAttestationNonreuseChecked: boolean; custodyAttestationNonreuse: "unverified";
  authorityVerified: false; delegationVerified: false; provenanceTrusted: false; custodyTrusted: false;
  custodyAttestationTrusted: false; evidenceAccepted: false; snapshotTrusted: false;
  settlementAuthorized: false; settlementAllowed: false; closureAllowed: false; evidenceReadAllowed: false;
  evidenceDisclosureAllowed: false; evidencePersistenceAllowed: false; receiptIssueAllowed: false;
  receiptAcceptanceAllowed: false; replayConsumptionAllowed: false; queueingAllowed: false;
  notificationAllowed: false; dispatchAllowed: false; providerCallAllowed: false; releaseAllowed: false;
  retryAllowed: false; migrationAllowed: false; stagingWriteAllowed: false; productionWriteAllowed: false;
  execution: "not_attempted"; reason: Reason;
}>;
const priorKeys = [
 "boundaryAnchorAuthorityLifecycleBindingDecision","priorAuthorityEvidenceBindingDecisionChecked",
 "rootAuthorityShapeChecked","terminalAuthorityShapeChecked","rootAttestationShapeChecked","terminalAttestationShapeChecked",
 "rootValidityStartCompared","rootValidityEndCompared","rootRevocationCompared","rootStateCompared",
 "terminalValidityStartCompared","terminalValidityEndCompared","terminalRevocationCompared","terminalStateCompared",
 "authorityLifecycleBindingChecked","authorityLifecycleBinding","authorityVerified","delegationVerified","provenanceTrusted",
 "custodyTrusted","custodyAttestationTrusted","evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed",
 "closureAllowed","evidenceReadAllowed","evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed",
 "receiptAcceptanceAllowed","replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed",
 "providerCallAllowed","releaseAllowed","retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed",
 "execution","reason",
] as const;
const attestationKeys = ["anchorKind","attestationIdentity","evidenceIdentity","evidenceDigest","custodyEventIdentity",
 "custodianIdentity","authorityReference","authorityAttestedAt","attestedAt","validFrom","validUntil","revokedAt",
 "attestationState"] as const;
const caps = ["authorityVerified","delegationVerified","provenanceTrusted","custodyTrusted","custodyAttestationTrusted",
 "evidenceAccepted","snapshotTrusted","settlementAuthorized","settlementAllowed","closureAllowed","evidenceReadAllowed",
 "evidenceDisclosureAllowed","evidencePersistenceAllowed","receiptIssueAllowed","receiptAcceptanceAllowed",
 "replayConsumptionAllowed","queueingAllowed","notificationAllowed","dispatchAllowed","providerCallAllowed","releaseAllowed",
 "retryAllowed","migrationAllowed","stagingWriteAllowed","productionWriteAllowed"] as const;
function exact(value: unknown, keys: readonly string[]): Obj | null {
 try {
  if(typeof value!=="object"||value===null||Array.isArray(value)) return null;
  const own=Reflect.ownKeys(value);
  if(own.length!==keys.length||own.some(k=>typeof k!=="string"||!keys.includes(k))) return null;
  const out:Obj=Object.create(null);
  for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!("value" in d)||!d.enumerable)return null;out[key]=d.value;}
  structuredClone(value); return out;
 } catch { return null; }
}
export function decideBoundaryAnchorCustodyAttestationNonreuse(
 priorInput:unknown, rootInput:unknown, terminalInput:unknown,
):BoundaryAnchorCustodyAttestationNonreuseDecision {
 type Checks=Partial<Pick<BoundaryAnchorCustodyAttestationNonreuseDecision,
 "priorAuthorityLifecycleBindingDecisionChecked"|"rootAttestationShapeChecked"|"terminalAttestationShapeChecked"|
 "attestationIdentityCompared"|"custodyEventIdentityCompared"|"custodyAttestationNonreuseChecked">>;
 const deny=(reason:Reason,c:Checks={}):BoundaryAnchorCustodyAttestationNonreuseDecision=>Object.freeze({
  boundaryAnchorCustodyAttestationNonreuseDecision:"boundary_anchor_custody_attestation_nonreuse_manual_deny",
  priorAuthorityLifecycleBindingDecisionChecked:c.priorAuthorityLifecycleBindingDecisionChecked??false,
  rootAttestationShapeChecked:c.rootAttestationShapeChecked??false,
  terminalAttestationShapeChecked:c.terminalAttestationShapeChecked??false,
  attestationIdentityCompared:c.attestationIdentityCompared??false,
  custodyEventIdentityCompared:c.custodyEventIdentityCompared??false,
  custodyAttestationNonreuseChecked:c.custodyAttestationNonreuseChecked??false,
  custodyAttestationNonreuse:"unverified",
  authorityVerified:false,delegationVerified:false,provenanceTrusted:false,custodyTrusted:false,custodyAttestationTrusted:false,
  evidenceAccepted:false,snapshotTrusted:false,settlementAuthorized:false,settlementAllowed:false,closureAllowed:false,
  evidenceReadAllowed:false,evidenceDisclosureAllowed:false,evidencePersistenceAllowed:false,receiptIssueAllowed:false,
  receiptAcceptanceAllowed:false,replayConsumptionAllowed:false,queueingAllowed:false,notificationAllowed:false,
  dispatchAllowed:false,providerCallAllowed:false,releaseAllowed:false,retryAllowed:false,migrationAllowed:false,
  stagingWriteAllowed:false,productionWriteAllowed:false,execution:"not_attempted",reason,
 });
 try {
  const prior=exact(priorInput,priorKeys);
  if(!prior||prior.boundaryAnchorAuthorityLifecycleBindingDecision!=="boundary_anchor_authority_lifecycle_binding_manual_deny"||
   prior.reason!=="boundary_anchor_authority_lifecycle_binding_not_verified"||prior.authorityLifecycleBinding!=="unverified"||
   prior.execution!=="not_attempted"||prior.priorAuthorityEvidenceBindingDecisionChecked!==true||
   prior.rootAuthorityShapeChecked!==true||prior.terminalAuthorityShapeChecked!==true||
   prior.rootAttestationShapeChecked!==true||prior.terminalAttestationShapeChecked!==true||
   prior.rootValidityStartCompared!==true||prior.rootValidityEndCompared!==true||prior.rootRevocationCompared!==true||
   prior.rootStateCompared!==true||prior.terminalValidityStartCompared!==true||prior.terminalValidityEndCompared!==true||
   prior.terminalRevocationCompared!==true||prior.terminalStateCompared!==true||prior.authorityLifecycleBindingChecked!==true||
   caps.some(k=>prior[k]!==false)) return deny("malformed_or_hostile_input");
  const p:Checks={priorAuthorityLifecycleBindingDecisionChecked:true};
  const root=exact(rootInput,attestationKeys); if(!root)return deny("malformed_or_hostile_input",p);
  const r:Checks={...p,rootAttestationShapeChecked:true};
  const terminal=exact(terminalInput,attestationKeys); if(!terminal)return deny("malformed_or_hostile_input",r);
  const both:Checks={...r,terminalAttestationShapeChecked:true};
  if(root.anchorKind!=="root"||terminal.anchorKind!=="terminal"||
   [root.attestationIdentity,root.custodyEventIdentity,terminal.attestationIdentity,terminal.custodyEventIdentity]
    .some(v=>typeof v!=="string"||v.length===0)) return deny("malformed_or_hostile_input",both);
  if(root.attestationIdentity===terminal.attestationIdentity)
   return deny("boundary_anchor_custody_attestation_reuse_detected",both);
  const a:Checks={...both,attestationIdentityCompared:true};
  if(root.custodyEventIdentity===terminal.custodyEventIdentity)
   return deny("boundary_anchor_custody_attestation_reuse_detected",a);
  return deny("boundary_anchor_custody_attestation_nonreuse_not_verified",{
   ...a,custodyEventIdentityCompared:true,custodyAttestationNonreuseChecked:true,
  });
 } catch { return deny("malformed_or_hostile_input"); }
}
