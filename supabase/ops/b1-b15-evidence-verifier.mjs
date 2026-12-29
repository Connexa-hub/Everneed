import { createHash, randomBytes, verify as verifySignature } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { isEvidenceStateStore, PINNED_EVIDENCE_STATE_TRUST_KEYS } from "./b1-b15-evidence-state-store.mjs";
export const PINNED_EVIDENCE_TRUST_KEYS = Object.freeze([]);
const fail=m=>{throw new Error("NO-GO: "+m)};
const rec=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const exact=(v,ks)=>rec(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const canon=v=>Array.isArray(v)?"["+v.map(canon).join(",")+"]":rec(v)?"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canon(v[k])).join(",")+"}":JSON.stringify(v);
export function parseJsonNoDuplicateKeys(s){
 if(typeof s!=="string")fail("JSON input must be UTF-8 text");let i=0;
 const ws=()=>{while(/[\u0009\u000a\u000d\u0020]/.test(s[i]||""))i++};
 const str=()=>{const a=i++;while(i<s.length){const c=s[i++];if(c==='"'){try{return JSON.parse(s.slice(a,i))}catch{fail("invalid JSON string")}}if(c==="\\"){const e=s[i++];if(e==="u"){if(!/^[0-9a-fA-F]{4}$/.test(s.slice(i,i+4)))fail("invalid JSON unicode escape");i+=4}else if(!'"\\/bfnrt'.includes(e))fail("invalid JSON escape")}else if(c.charCodeAt(0)<32)fail("JSON control character")}fail("unterminated JSON string")};
 const val=()=>{ws();if(s[i]==="{"){i++;ws();const seen=new Set();if(s[i]==="}"){i++;return}for(;;){ws();if(s[i]!=='"')fail("JSON object key must be string");const k=str();if(seen.has(k))fail("duplicate JSON object key: "+k);seen.add(k);ws();if(s[i++]!==":")fail("missing JSON colon");val();ws();if(s[i]==="}"){i++;return}if(s[i++]!==",")fail("missing JSON object separator")}}
 if(s[i]==="["){i++;ws();if(s[i]==="]"){i++;return}for(;;){val();ws();if(s[i]==="]"){i++;return}if(s[i++]!==",")fail("missing JSON array separator")}}
 if(s[i]==='"'){str();return}const m=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(s.slice(i));if(!m)fail("invalid JSON value");i+=m[0].length};
 val();ws();if(i!==s.length)fail("trailing JSON data");try{return JSON.parse(s)}catch{fail("invalid JSON")}
}
export function canonicalEvidencePayload(e){if(!rec(e))fail("evidence envelope must be object");const{signature,...p}=e;return canon(p)}
export function createImmutableEvidenceResolver(rootPath){
 if(typeof rootPath!=="string"||!rootPath)fail("immutable evidence store root required");const root=resolve(rootPath),st=lstatSync(root);
 if(!st.isDirectory()||st.isSymbolicLink())fail("evidence store root must be a real directory");const real=realpathSync(root);
 return loc=>{if(!exact(loc,["type","id"])||loc.type!=="sha256_object"||!/^[a-f0-9]{64}$/.test(loc.id||""))fail("unsupported immutable locator");
 let cur=real;for(const part of ["sha256",loc.id.slice(0,2),loc.id]){cur=join(cur,part);const x=lstatSync(cur);if(x.isSymbolicLink())fail("symlink in evidence store");if(part!==loc.id&&!x.isDirectory())fail("invalid evidence store directory");if(part===loc.id&&!x.isFile())fail("evidence object not regular file")}
 const actual=realpathSync(cur);if(actual!==cur||!actual.startsWith(real+sep))fail("evidence object escaped store");return readFileSync(actual)}
}
export function requireActiveEvidenceTrustKey(key,issuer,artifactType,issued,now=Date.now()){
 if(!key||key.issuer_numeric_id!==String(issuer?.numeric_id)||key.revoked===true||!Array.isArray(key.artifact_types)||!key.artifact_types.includes(artifactType)||!Number.isFinite(Date.parse(key.valid_from))||Date.parse(key.valid_from)>issued||!Number.isFinite(Date.parse(key.valid_until))||Date.parse(key.valid_until)<=now||typeof key.public_key_pem!=="string")fail("unknown, untrusted, revoked or out-of-scope signer");
 return key;
}
export function validateRevocationSequence(snapshot){
 if(!snapshot||!Number.isSafeInteger(snapshot.sequence)||snapshot.sequence<1||!Number.isSafeInteger(snapshot.previous_sequence)||snapshot.previous_sequence<0||snapshot.previous_sequence>=snapshot.sequence)fail("revocation sequence is non-monotonic or malformed");
 return true;
}
export function verifyStateStoreAttestation(bytes,expected={},now=Date.now()){
 let doc;try{doc=parseJsonNoDuplicateKeys(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}catch{fail("state-store attestation is not valid duplicate-free UTF-8 JSON")}
 if(!exact(doc,["schema","issuer_numeric_id","key_id","sequence","previous_sequence","issued_at","expires_at","revoked_key_ids","signature"])||doc.schema!=="everneed.b1-b15.revocation-snapshot.v1"||typeof doc.issuer_numeric_id!=="string"||!/^[0-9]+$/.test(doc.issuer_numeric_id)||typeof doc.key_id!=="string"||!doc.key_id||!Array.isArray(doc.revoked_key_ids)||doc.revoked_key_ids.some(x=>typeof x!=="string"||!x)||new Set(doc.revoked_key_ids).size!==doc.revoked_key_ids.length||!exact(doc.signature,["algorithm","value"])||doc.signature.algorithm!=="Ed25519"||typeof doc.signature.value!=="string")fail("revocation snapshot shape invalid");
 validateRevocationSequence(doc);
 const issued=Date.parse(doc.issued_at),expires=Date.parse(doc.expires_at);if(!Number.isFinite(issued)||!Number.isFinite(expires)||issued>now||expires<=now||expires<=issued)fail("revocation snapshot freshness invalid");
 const key=PINNED_EVIDENCE_STATE_TRUST_KEYS.find(k=>k.key_id===doc.key_id&&k.issuer_numeric_id===doc.issuer_numeric_id);
 if(!key||key.revoked===true||typeof key.public_key_pem!=="string"||doc.revoked_key_ids.includes(doc.key_id))fail("revocation snapshot signer is unknown or revoked");
 const sig=Buffer.from(doc.signature.value,"base64");if(sig.toString("base64")!==doc.signature.value||!verifySignature(null,Buffer.from(canon(Object.fromEntries(Object.entries(doc).filter(([k])=>k!=="signature")))),key.public_key_pem,sig))fail("revocation snapshot signature invalid");
 return doc;
}
export function verifyConsumeReceipt(bytes,expected,now=Date.now()){
 let doc;try{doc=parseJsonNoDuplicateKeys(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}catch{fail("consume receipt is not valid duplicate-free UTF-8 JSON")}
 if(!exact(doc,["schema","issuer_numeric_id","key_id","operation","package_id","nonce","payload_sha256","challenge","revocation_sequence","revocation_snapshot_sha256","previous_sequence","atomicity","revocation_ordering","result","issued_at","expires_at","signature"])||doc.schema!=="everneed.b1-b15.consume-receipt.v1"||doc.operation!=="consume-once"||doc.package_id!==expected.package_id||doc.nonce!==expected.nonce||doc.payload_sha256!==expected.payload_sha256||doc.challenge!==expected.challenge||doc.revocation_sequence!==expected.revocation_sequence||doc.previous_sequence!==expected.previous_sequence||doc.revocation_snapshot_sha256!==expected.revocation_snapshot_sha256||doc.atomicity!=="linearizable"||doc.revocation_ordering!=="serialized"||doc.result!=="CONSUMED_ONCE"||typeof doc.issuer_numeric_id!=="string"||typeof doc.key_id!=="string"||!exact(doc.signature,["algorithm","value"])||doc.signature.algorithm!=="Ed25519"||typeof doc.signature.value!=="string")fail("consume receipt shape or one-use binding invalid");
 validateRevocationSequence({sequence:doc.revocation_sequence,previous_sequence:doc.previous_sequence});
 const issued=Date.parse(doc.issued_at),expires=Date.parse(doc.expires_at);if(!Number.isFinite(issued)||!Number.isFinite(expires)||issued>now||expires<=now||expires<=issued)fail("consume receipt freshness invalid");
 const key=PINNED_EVIDENCE_STATE_TRUST_KEYS.find(k=>k.key_id===doc.key_id&&k.issuer_numeric_id===doc.issuer_numeric_id);
 if(!key||key.revoked===true||typeof key.public_key_pem!=="string"||expected.revoked_key_ids?.includes(doc.key_id))fail("consume receipt signer is unknown or revoked");
 const sig=Buffer.from(doc.signature.value,"base64");if(sig.toString("base64")!==doc.signature.value||!verifySignature(null,Buffer.from(canon(Object.fromEntries(Object.entries(doc).filter(([k])=>k!=="signature")))),key.public_key_pem,sig))fail("consume receipt signature invalid");
 return true;
}
export async function verifyEvidenceBundle(bundle,options={}){
 if(!exact(bundle,["schema","complete","package_id","nonce","artifacts"])||bundle.schema!=="everneed.b1-b15.evidence-bundle.v1"||bundle.complete!==true||!/^[A-Za-z0-9_-]{16,128}$/.test(bundle.package_id||"")||!/^[a-f0-9]{64}$/.test(bundle.nonce||"")||!Array.isArray(bundle.artifacts)||!bundle.artifacts.length)fail("closed evidence bundle required");
 const trusted=PINNED_EVIDENCE_TRUST_KEYS,resolveArtifact=options.resolveArtifact,now=Date.now();
 if(!exact(options.expectedScope,["repository","commit","tree","environment","target"])||options.expectedScope.repository!=="Connexa-hub/Everneed"||!/^[a-f0-9]{40}$/.test(options.expectedScope.commit||"")||!/^[a-f0-9]{40}$/.test(options.expectedScope.tree||"")||typeof options.expectedScope.environment!=="string"||!options.expectedScope.environment||typeof options.expectedScope.target!=="string"||!options.expectedScope.target)fail("independently pinned exact expected evidence scope required");
 if(!trusted.length)fail("no independently pinned evidence trust roots are configured");
 if(!PINNED_EVIDENCE_STATE_TRUST_KEYS.length)fail("no independently pinned state-store attestation roots are configured; revocation and replay verification NO-GO");
 if(!isEvidenceStateStore(options.stateStore))fail("authenticated evidence state-store adapter is not configured");
 if(typeof resolveArtifact!=="function")fail("immutable evidence resolver unavailable");
 const seen=new Set(),out=[];
 for(const e of bundle.artifacts){
 const keys=["schema","artifact_type","locator","issuer","scope","issued_at","expires_at","package_id","nonce","digest","signature"];
 if(!exact(e,keys)||e.schema!=="everneed.b1-b15.evidence-envelope.v1"||!/^[A-Z][A-Z0-9_]{2,63}$/.test(e.artifact_type||"")||!exact(e.locator,["type","id"])||e.locator.type!=="sha256_object"||!/^[a-f0-9]{64}$/.test(e.locator.id||"")||!exact(e.issuer,["numeric_id","key_id"])||!/^\d+$/.test(String(e.issuer.numeric_id||""))||typeof e.issuer.key_id!=="string"||!e.issuer.key_id||!exact(e.scope,["repository","commit","tree","environment","target"])||e.scope.repository!=="Connexa-hub/Everneed"||!/^[a-f0-9]{40}$/.test(e.scope.commit||"")||!/^[a-f0-9]{40}$/.test(e.scope.tree||"")||typeof e.scope.environment!=="string"||!e.scope.environment||typeof e.scope.target!=="string"||!e.scope.target||!exact(e.digest,["algorithm","value"])||e.digest.algorithm!=="SHA-256"||!/^[a-f0-9]{64}$/.test(e.digest.value||"")||!exact(e.signature,["algorithm","value"])||e.signature.algorithm!=="Ed25519"||typeof e.signature.value!=="string"||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(e.signature.value))fail("malformed evidence envelope");
 const issued=Date.parse(e.issued_at),expires=Date.parse(e.expires_at);if(!Number.isFinite(issued)||!Number.isFinite(expires)||issued>now||expires<=now||expires<=issued)fail("evidence freshness failed");
 if(e.package_id!==bundle.package_id||e.nonce!==bundle.nonce)fail("package/nonce mismatch");if(seen.has(e.locator.id))fail("duplicate evidence locator");seen.add(e.locator.id);
 const key=requireActiveEvidenceTrustKey(trusted.find(k=>k.key_id===e.issuer.key_id),e.issuer,e.artifact_type,issued,now);
 for(const f of ["repository","commit","tree","environment","target"])if(e.scope[f]!==options.expectedScope[f])fail("evidence scope mismatch: "+f);
 const bytes=resolveArtifact(e.locator);if(!Buffer.isBuffer(bytes)&&!(bytes instanceof Uint8Array))fail("resolver returned no exact bytes");const digest=createHash("sha256").update(bytes).digest("hex");if(digest!==e.digest.value||digest!==e.locator.id)fail("evidence digest mismatch");
 const sig=Buffer.from(e.signature.value,"base64");if(sig.toString("base64")!==e.signature.value||!verifySignature(null,Buffer.from(canonicalEvidencePayload(e)),key.public_key_pem,sig))fail("evidence signature invalid");
 out.push({artifact_type:e.artifact_type,digest,issuer_numeric_id:String(e.issuer.numeric_id),issuer_key_id:e.issuer.key_id})
 }
 const snapshotBytes=await options.stateStore.readRevocationSnapshot();
 const snapshot=verifyStateStoreAttestation(snapshotBytes,{},now);
 for(const artifact of out)if(snapshot.revoked_key_ids.includes(artifact.issuer_key_id))fail("evidence signer is revoked by authenticated snapshot");
 const payloadSha=createHash("sha256").update(canon({package_id:bundle.package_id,nonce:bundle.nonce,artifacts:out})).digest("hex");
 const challenge=randomBytes(32).toString("hex"),snapshotSha=createHash("sha256").update(snapshotBytes).digest("hex");
 const consumeArgs={package_id:bundle.package_id,nonce:bundle.nonce,payload_sha256:payloadSha,challenge,revocation_sequence:snapshot.sequence,previous_sequence:snapshot.previous_sequence,revocation_snapshot_sha256:snapshotSha,revoked_key_ids:snapshot.revoked_key_ids};
 const receiptBytes=await options.stateStore.consumeOnce(consumeArgs);
 verifyConsumeReceipt(receiptBytes,consumeArgs,now);
 return{status:"EVIDENCE_VALIDATED_ONLY",package_id:bundle.package_id,artifact_count:out.length,artifacts:out,revocation_sequence:snapshot.sequence,consume_once:"AUTHENTICATED_BACKEND_RECEIPT"};
}
export function validateSourceInventoryClasses(inv){
 if(!exact(inv,["schema","source_commit","source_tree","complete","timestamped_migrations","legacy_files"])||inv.schema!=="everneed.b1-b15.source-inventory.v2"||inv.complete!==true||!/^[a-f0-9]{40}$/.test(inv.source_commit||"")||!/^[a-f0-9]{40}$/.test(inv.source_tree||"")||!Array.isArray(inv.timestamped_migrations)||!Array.isArray(inv.legacy_files))fail("complete v2 source inventory required");
 const paths=new Set(),foldedPaths=new Set(),versions=new Set(),groups=new Map();
 const pathCheck=p=>{if(typeof p!=="string"||!p.startsWith("supabase/migrations/")||p.startsWith("/")||p.includes("\\")||p.split("/").some(x=>!x||x==="."||x==="..")||p.normalize("NFC")!==p)fail("non-canonical source path");if(paths.has(p))fail("duplicate canonical source path");paths.add(p);const f=p.toLowerCase();if(foldedPaths.has(f))fail("case-fold path collision");foldedPaths.add(f)};
 const add=(r,legacy)=>{pathCheck(r.path);if(!/^[a-f0-9]{40}$/.test(r.git_blob_sha1||"")||!/^[a-f0-9]{64}$/.test(r.sha256||"")||!Number.isSafeInteger(r.byte_length)||r.byte_length<0||r.path_kind!=="regular_file")fail("invalid source digest/blob/length/path kind");
 if(legacy){if(!exact(r,["record_class","path","git_blob_sha1","sha256","byte_length","classification_reason","migration_version","ledger_identity","path_kind"])||r.record_class!=="legacy_unversioned_sql"||typeof r.classification_reason!=="string"||!r.classification_reason.trim()||r.migration_version!==null||r.ledger_identity!==null||/^supabase\/migrations\/\d{14}_/.test(r.path))fail("invalid legacy record")}
 else{if(!exact(r,["version","name","path","git_blob_sha1","sha256","byte_length","record_class","path_kind"])||r.record_class!=="timestamp_versioned_sql"||!/^[0-9]{14}$/.test(r.version||"")||!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(r.name||"")||r.path!=="supabase/migrations/"+r.version+"_"+r.name+".sql")fail("invalid timestamped record");if(versions.has(r.version))fail("duplicate migration version");versions.add(r.version)}
 const k=r.sha256+":"+r.byte_length;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r.path)
 };
 inv.timestamped_migrations.forEach(r=>add(r,false));inv.legacy_files.forEach(r=>add(r,true));
 return{status:"PASS_SOURCE_INVENTORY_CLASSIFICATION_ONLY",timestamped_count:inv.timestamped_migrations.length,legacy_count:inv.legacy_files.length,total_count:inv.timestamped_migrations.length+inv.legacy_files.length,duplicate_content_findings:[...groups].filter(([,p])=>p.length>1).map(([k,p])=>({code:"DUPLICATE_CONTENT_DISTINCT_PATHS",sha256:k.split(":")[0],byte_length:Number(k.split(":")[1]),paths:p}))}
}
export function verifyPinnedSourceInventory(inv,options={}){
 const summary=validateSourceInventoryClasses(inv),root=resolve(options.repositoryRoot||process.cwd()),commit=options.expectedCommit||inv.source_commit,tree=options.expectedTree||inv.source_tree;const rootStat=lstatSync(root);if(!rootStat.isDirectory()||rootStat.isSymbolicLink()||realpathSync(root)!==root)fail("repository root must be a real non-symlink directory");
 if(commit!==inv.source_commit||tree!==inv.source_tree)fail("source inventory commit/tree differs from independently pinned pair");
 let actualTree;try{actualTree=execFileSync("git",["rev-parse",commit+"^{tree}"],{cwd:root,encoding:"utf8"}).trim()}catch{fail("pinned source commit/tree unavailable in Git object database")}
 if(actualTree!==tree)fail("pinned commit does not resolve to declared root tree");
 let listing;try{listing=execFileSync("git",["ls-tree","-r","-z",tree,"--","supabase/migrations"],{cwd:root,encoding:"buffer"})}catch{fail("cannot enumerate pinned migration tree")}
 const actual=new Map();for(const e of listing.toString("utf8").split("\0").filter(Boolean)){const t=e.indexOf("\t");if(t<0)fail("malformed Git tree entry");const[mode,type,blob]=e.slice(0,t).split(" "),p=e.slice(t+1);if(p.endsWith(".sql")){if(type!=="blob"||!["100644","100755"].includes(mode))fail("migration SQL is not a regular Git blob: "+p);actual.set(p,blob)}}
 const rows=[...inv.timestamped_migrations,...inv.legacy_files];if(actual.size!==rows.length)fail("source inventory cardinality differs from pinned migration tree SQL count");const seen=new Set();
 for(const r of rows){if(seen.has(r.path))fail("duplicate inventory path");seen.add(r.path);if(actual.get(r.path)!==r.git_blob_sha1)fail("pinned tree blob mismatch/missing path: "+r.path);
 let current=root;const parts=r.path.split("/");for(let i=0;i<parts.length;i++){current=join(current,parts[i]);const st=lstatSync(current);if(st.isSymbolicLink())fail("symlink in pinned source filesystem path: "+r.path);if(i<parts.length-1&&!st.isDirectory())fail("non-directory source path component: "+r.path);if(i===parts.length-1&&!st.isFile())fail("source path is not a regular file: "+r.path)}const real=realpathSync(current);if(!real.startsWith(root+sep))fail("source path escaped repository root: "+r.path);const bytes=readFileSync(real),sha=createHash("sha256").update(bytes).digest("hex"),blob=createHash("sha1").update(Buffer.concat([Buffer.from("blob "+bytes.length+"\0"),bytes])).digest("hex");
 if(sha!==r.sha256||blob!==r.git_blob_sha1||bytes.length!==r.byte_length)fail("pinned exact-byte digest/length mismatch: "+r.path);
 if(r.record_class==="timestamp_versioned_sql"){const m=/^supabase\/migrations\/(\d{14})_([A-Za-z0-9][A-Za-z0-9_-]*)\.sql$/.exec(r.path);if(!m||m[1]!==r.version||m[2]!==r.name)fail("source filename/version/name mismatch")}
 }for(const p of actual.keys())if(!seen.has(p))fail("unlisted SQL source in pinned tree: "+p);
 return{...summary,status:"PASS_PINNED_TREE_SOURCE_BYTES_AND_CARDINALITY",source_commit:commit,source_tree:tree}
}
export function normalizeSourceInventoryV2(inv,checkedOutHead=inv.source_commit){validateSourceInventoryClasses(inv);return{schema:"everneed.b1-b15.source-inventory.v1",complete:true,count:inv.timestamped_migrations.length,source_commit:inv.source_commit,source_tree:inv.source_tree,checked_out_head:checkedOutHead,migrations:inv.timestamped_migrations.map(r=>({version:r.version,name:r.name,path:r.path,git_blob_sha1:r.git_blob_sha1,sha256:r.sha256})),legacy_files:inv.legacy_files}}
