const fail=m=>{throw new Error("NO-GO: "+m)};
export const REQUIRED_EVIDENCE_CARDINALITY=Object.freeze({
 SOURCE_INVENTORY:1, RAW_LEDGER_CAPTURE:1, ENVIRONMENT_ATTESTATION:1, EXACT_PENDING_SET:1,
 DISPUTED_VERSION_SOURCE_EVIDENCE:3, DISPUTED_VERSION_LEDGER_EVIDENCE:3,
 DISPUTED_VERSION_OWNER_DISPOSITION:3, OWNER_AUTHORIZATION:1
});
export const DISPUTED_VERSIONS=Object.freeze(["20261215063000","20261215083000","20261221020000"]);
const exact=(v,k)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
export function validateEvidenceManifest(m){
 if(!exact(m,["schema","scope","artifacts"])||m.schema!=="everneed.b1-b15.evidence-manifest.v1"||!exact(m.scope,["repository","commit","tree","environment","target"])||m.scope.repository!=="Connexa-hub/Everneed"||!/^[a-f0-9]{40}$/.test(m.scope.commit||"")||!/^[a-f0-9]{40}$/.test(m.scope.tree||"")||typeof m.scope.environment!=="string"||!m.scope.environment||typeof m.scope.target!=="string"||!m.scope.target||!Array.isArray(m.artifacts))fail("closed evidence manifest and exact scope required");
 const counts=new Map(),versions=new Map(),locators=new Set();
 for(const a of m.artifacts){
  if(!exact(a,["artifact_type","locator_id","sha256","subject_version"])||!Object.hasOwn(REQUIRED_EVIDENCE_CARDINALITY,a.artifact_type)||!/^[a-f0-9]{64}$/.test(a.locator_id||"")||!/^[a-f0-9]{64}$/.test(a.sha256||"")||a.locator_id!==a.sha256)fail("invalid or unsupported manifest artifact");
  if(locators.has(a.locator_id))fail("duplicate manifest artifact locator");locators.add(a.locator_id);
  const perVersion=a.artifact_type.startsWith("DISPUTED_VERSION_");
  if(perVersion?!DISPUTED_VERSIONS.includes(a.subject_version):a.subject_version!==null)fail("manifest artifact subject/version binding invalid");
  counts.set(a.artifact_type,(counts.get(a.artifact_type)||0)+1);
  if(perVersion){const key=a.artifact_type+":"+a.subject_version;if(versions.has(key))fail("duplicate per-version evidence artifact");versions.set(key,true)}
 }
 for(const[type,n]of Object.entries(REQUIRED_EVIDENCE_CARDINALITY))if(counts.get(type)!==n)fail("required evidence cardinality mismatch: "+type);
 for(const type of Object.keys(REQUIRED_EVIDENCE_CARDINALITY))if(type.startsWith("DISPUTED_VERSION_"))for(const v of DISPUTED_VERSIONS)if(!versions.has(type+":"+v))fail("missing per-version evidence: "+type+":"+v);
 return{status:"MANIFEST_CARDINALITY_VALIDATED_ONLY",artifact_count:m.artifacts.length,scope:m.scope,execution_authorized:false};
}
export function publishEvidenceManifest({scope,artifacts,publisher}={}){
 if(!publisher||typeof publisher.issuer_numeric_id!=="string"||!publisher.issuer_numeric_id||typeof publisher.key_id!=="string"||!publisher.key_id||typeof publisher.sign!=="function")fail("no explicitly configured publisher/signing adapter; publication disabled");
 const unsigned={schema:"everneed.b1-b15.evidence-manifest.v1",scope,artifacts};
 validateEvidenceManifest(unsigned);
 const signature=publisher.sign(unsigned);
 if(typeof signature!=="string"||!signature)fail("publisher returned no signature");
 return{...unsigned,signature:{issuer_numeric_id:publisher.issuer_numeric_id,key_id:publisher.key_id,value:signature}};
}
