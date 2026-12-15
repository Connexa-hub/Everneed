// Session recovery in shared/supa.js: a 401 refreshes the token once and retries; an unrefreshable session is dropped and announced.
// Run from the repository root: node tools/web-seller-tests/supa-session.js
const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert');let pass=0,fail=0;
const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
function env(script,exp){
  const handlers={},calls=[],store={en_web_sess:JSON.stringify({access_token:'old',refresh_token:'r1',expires_at:Date.now()+(exp===undefined?3600e3:exp),uid:'u1'})},events=[];
  const ctx={CFG:{supabase:{url:'https://x.supabase.co',key:'K'}},location:{hash:'',pathname:'/portal',search:''},history:{replaceState(){}},
    localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}},atob:s=>Buffer.from(s,'base64').toString(),Event:class{constructor(t){this.type=t}},
    window:{dispatchEvent:e=>{events.push(e.type)},addEventListener:(t,f)=>{(handlers[t]=handlers[t]||[]).push(f)}},console,Promise,JSON,Date,URLSearchParams,encodeURIComponent,setTimeout,
    fetch:(u,o)=>{calls.push([u,o&&o.headers&&o.headers.Authorization]);const r=script(u,o,calls);if(r.net)return Promise.reject(new TypeError('Failed to fetch'));return Promise.resolve({ok:r.s<400,status:r.s,text:()=>Promise.resolve(JSON.stringify(r.b))})}};
  ctx.window.Supa=undefined;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../../shared/supa.js'),'utf8'),ctx);
  return{Supa:ctx.window.Supa||ctx.Supa,calls,store,events,handlers}}
(async()=>{
 await t('401 with a good refresh token: refreshes once and retries with the new token',async()=>{
   const e=env((u,o,c)=>u.includes('grant_type=refresh_token')?{s:200,b:{access_token:'new',refresh_token:'r2',expires_in:3600}}:(o.headers.Authorization==='Bearer old'?{s:401,b:{message:'JWT expired'}}:{s:200,b:[{ok:1}]}));
   const r=await e.Supa.get('stores?select=*');assert.deepEqual(r,[{ok:1}]);assert.equal(e.calls.length,3);assert.equal(e.calls[2][1],'Bearer new');assert.equal(JSON.parse(e.store.en_web_sess).access_token,'new');assert.equal(e.events.length,0)});
 await t('401 and the refresh fails: session dropped, event fired, the original error is thrown',async()=>{
   const e=env((u)=>u.includes('grant_type=refresh_token')?{s:400,b:{msg:'Invalid Refresh Token'}}:{s:401,b:{message:'JWT expired'}});
   let err=null;try{await e.Supa.get('stores')}catch(x){err=x}
   assert(err&&err.status===401&&/JWT/.test(err.message));assert.equal(e.Supa.uid(),null);assert(!e.store.en_web_sess);assert.deepEqual(e.events,['en:session-lost'])});
 await t('401 again after a good refresh: no loop, session kept',async()=>{
   const e=env((u)=>u.includes('grant_type=refresh_token')?{s:200,b:{access_token:'new',refresh_token:'r2',expires_in:3600}}:{s:401,b:{message:'nope'}});
   let err=null;try{await e.Supa.get('x')}catch(x){err=x}assert(err);assert.equal(e.calls.filter(c=>c[0].includes('refresh_token')).length,1);assert.equal(e.events.length,0);assert.equal(e.Supa.uid(),'u1')});
 await t('other errors (403, 400, 500) are untouched',async()=>{
   for(const s of [400,403,500]){const e=env(()=>({s,b:{message:'m'+s}}));let err=null;try{await e.Supa.get('x')}catch(x){err=x}assert.equal(err.message,'m'+s);assert.equal(e.calls.length,1);assert.equal(e.events.length,0)}});
 await t('shared session: a key set by the app is used, and a newer stored session is adopted before refreshing',async()=>{
   const e=env((u)=>({s:200,b:[{ok:1}]}));e.store.en_web_sess=JSON.stringify({access_token:'newer',refresh_token:'r9',expires_at:Date.now()+7200e3,uid:'u1'});
   await e.Supa.get('x');assert.equal(e.calls[0][1],'Bearer newer');
   const ctx2={};const src=fs.readFileSync(path.join(__dirname,'../../shared/supa.js'),'utf8');assert(/window\.EV_SESSION_KEY/.test(src))});

 // ---- X2-04: one refresh at a time, never sign out for being offline, follow another context's refresh and sign-out
 const tok=(n)=>({access_token:'new'+n,refresh_token:'r'+(n+1),expires_in:3600,user:{id:'u1'}});
 const isR=u=>/grant_type=refresh_token/.test(u);
 await t('three requests at once on an expiring token send ONE refresh (refresh tokens are single use)',async()=>{
   let n=0;const x=env((u)=>isR(u)?{s:200,b:tok(++n)}:{s:200,b:[]},1000);
   await Promise.all([x.Supa.get('a'),x.Supa.get('b'),x.Supa.get('c')]);assert.equal(n,1);
   assert.deepEqual(x.calls.filter(c=>!/token/.test(c[0])).map(c=>c[1]),['Bearer new1','Bearer new1','Bearer new1'])});
 await t('offline while refreshing keeps the session (no sign-out)',async()=>{
   const x=env((u)=>isR(u)?{net:1}:{s:200,b:[]},1000);await x.Supa.get('a').catch(()=>{});
   assert.ok(x.store.en_web_sess,'stored session must stay');assert.deepEqual(x.events,[])});
 await t('refresh refused (400) signs out once and announces it',async()=>{
   const x=env((u)=>isR(u)?{s:400,b:{error_description:'Invalid Refresh Token: Already Used'}}:{s:200,b:[]},1000);
   await x.Supa.get('a').catch(()=>{});assert.equal(x.store.en_web_sess,undefined);assert.deepEqual(x.events,['en:session-lost'])});
 await t('our refresh token was already used by another context: its newer stored session is adopted, no sign-out',async()=>{
   let x;x=env((u)=>{if(isR(u)){x.store.en_web_sess=JSON.stringify({access_token:'theirs',refresh_token:'r9',expires_at:Date.now()+3600e3,uid:'u1'});return{s:400,b:{error_description:'Already Used'}}}return{s:200,b:[]}},1000);
   await x.Supa.get('a');assert.ok(x.store.en_web_sess);assert.deepEqual(x.events,[]);assert.equal(x.calls.filter(c=>!/token/.test(c[0])).pop()[1],'Bearer theirs')});
 await t('signed out in another tab: this page follows and announces it; a new sign-in there is adopted; other keys ignored',async()=>{
   const x=env(()=>({s:200,b:[]}));const h=x.handlers.storage[0];h({key:'en_web_sess',newValue:null});assert.deepEqual(x.events,['en:session-lost']);
   h({key:'en_web_sess',newValue:JSON.stringify({access_token:'again',refresh_token:'r',expires_at:Date.now()+3600e3,uid:'u1'})});await x.Supa.get('a');assert.equal(x.calls.pop()[1],'Bearer again');
   h({key:'other',newValue:null});assert.equal(x.events.length,1)});

 await t('sign out: calls logout with scope=local and the old token, then clears the stored session without firing session-lost',async()=>{
   const e=env(()=>({s:204,b:null}));e.Supa.out();
   assert.equal(e.calls.length,1);assert(/\/auth\/v1\/logout\?scope=local$/.test(e.calls[0][0]));assert.equal(e.calls[0][1],'Bearer old');
   assert(!e.store.en_web_sess);assert.equal(e.Supa.uid(),null);assert.equal(e.events.length,0)});
 await t('sign out offline or refused: still signed out here, no error escapes',async()=>{
   for(const r of [{net:1},{s:500,b:{message:'x'}},{s:401,b:{message:'x'}}]){const e=env(()=>r);e.Supa.out();await new Promise(z=>setTimeout(z,5));assert(!e.store.en_web_sess);assert.equal(e.Supa.uid(),null);assert.equal(e.events.length,0)}});
 await t('sign out when already signed out: no request',async()=>{
   const e=env(()=>({s:204,b:null}));e.Supa.out();e.Supa.out();assert.equal(e.calls.length,1)});

 console.log(`${pass} passed, ${fail} failed`);
})();
