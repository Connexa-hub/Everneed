const fail=m=>{throw new Error("NO-GO: "+m)};
const stores=new WeakSet();
export const PINNED_EVIDENCE_STATE_TRUST_KEYS=Object.freeze([]);
export function createEvidenceStateStore(adapter){
 if(!adapter)fail("durable cross-run evidence state backend is not configured");
 if(typeof adapter.readRevocationSnapshot!=="function"||typeof adapter.consumeOnce!=="function")fail("state adapter methods are incomplete");
 const store=Object.freeze({
  async readRevocationSnapshot(){
   const bytes=await adapter.readRevocationSnapshot();
   if(!(bytes instanceof Uint8Array)||bytes.length===0)fail("revocation snapshot bytes unavailable");
   return new Uint8Array(bytes);
  },
  async consumeOnce(args){
   if(!args||typeof args.package_id!=="string"||!args.package_id||!/^[a-f0-9]{64}$/.test(args.nonce||"")||!/^[a-f0-9]{64}$/.test(args.payload_sha256||"")||!Number.isSafeInteger(args.revocation_sequence)||args.revocation_sequence<1||!Number.isSafeInteger(args.previous_sequence)||args.previous_sequence<0||args.previous_sequence>=args.revocation_sequence||!/^[a-f0-9]{64}$/.test(args.challenge||"")||!/^[a-f0-9]{64}$/.test(args.revocation_snapshot_sha256||""))fail("exact package/nonce/payload/revocation binding required");
   const bytes=await adapter.consumeOnce(Object.freeze({...args}));
   if(!(bytes instanceof Uint8Array)||bytes.length===0)fail("backend supplied no immutable consume receipt bytes");
   return new Uint8Array(bytes);
  }
 });
 stores.add(store);
 return store;
}
export function isEvidenceStateStore(value){return !!value&&stores.has(value)}
export function requireEvidenceStateStore(){fail("durable cross-run state store is UNCONFIGURED; replay-sensitive verification remains NO-GO")}
