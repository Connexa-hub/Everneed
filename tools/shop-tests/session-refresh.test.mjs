// X2-04: the shopper app's session refresh (js/supa.js) follows the same rules as shared/supa.js. Offline. Run: node tools/shop-tests/session-refresh.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const isR=u=>/grant_type=refresh_token/.test(u);
function env(script,exp){const store={sess:{access_token:'old',refresh_token:'r1',expires_at:Date.now()+exp,uid:'u1'}},calls=[];
  const S={get:(k,d)=>store[k]===undefined?d:store[k],set:(k,v)=>{store[k]=v}};
  const ctx={S,CFG:{supabase:{url:'https://x.supabase.co',key:'K'}},Busy:{inc(){},dec(){}},console,Promise,JSON,Date,Error,encodeURIComponent,setTimeout,
    fetch:(u,o)=>{calls.push([u,o&&o.headers&&o.headers.Authorization]);const r=script(u,o);if(r.net)return Promise.reject(new TypeError('Failed to fetch'));return Promise.resolve({ok:r.s<400,status:r.s,text:()=>Promise.resolve(JSON.stringify(r.b))})}};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/supa.js','utf8'),ctx);return{Supa:ctx.Supa,store,calls}}
const tok=n=>({access_token:'new'+n,refresh_token:'r'+(n+1),expires_in:3600,user:{id:'u1'}});
await t('three requests at once on an expiring token send ONE refresh',async()=>{let n=0;const x=env(u=>isR(u)?{s:200,b:tok(++n)}:{s:200,b:[]},1000);
  await Promise.all([x.Supa.list('a'),x.Supa.list('b'),x.Supa.list('c')]);assert.equal(n,1);assert.deepEqual(x.calls.filter(c=>!/token/.test(c[0])).map(c=>c[1]),['Bearer new1','Bearer new1','Bearer new1'])});
await t('offline while refreshing keeps the session (the shopper is not signed out for losing signal)',async()=>{const x=env(u=>isR(u)?{net:1}:{s:200,b:[]},1000);
  await x.Supa.list('a').catch(()=>{});assert.equal(x.store.sess.refresh_token,'r1')});
await t('refresh refused by the server signs out',async()=>{const x=env(u=>isR(u)?{s:400,b:{error_description:'Already Used'}}:{s:200,b:[]},1000);
  await x.Supa.list('a').catch(()=>{});assert.equal(x.store.sess,null)});
await t('refresh token already used by another context (the seller shell): its newer stored session is adopted, no sign-out',async()=>{
  let x;x=env(u=>{if(isR(u)){x.store.sess={access_token:'theirs',refresh_token:'r9',expires_at:Date.now()+3600e3,uid:'u1'};return{s:400,b:{error_description:'Already Used'}}}return{s:200,b:[]}},1000);
  await x.Supa.list('a');assert.equal(x.store.sess.access_token,'theirs');assert.equal(x.calls.filter(c=>!/token/.test(c[0])).pop()[1],'Bearer theirs')});
await t('a newer session stored by the seller shell is used before any refresh is sent',async()=>{let n=0;const x=env(u=>isR(u)?{s:200,b:tok(++n)}:{s:200,b:[]},1000);
  x.store.sess={access_token:'seller',refresh_token:'r5',expires_at:Date.now()+3600e3,uid:'u1'};await x.Supa.list('a');assert.equal(n,0);assert.equal(x.calls[0][1],'Bearer seller')});
console.log(`${pass} passed, ${fail} failed`);
