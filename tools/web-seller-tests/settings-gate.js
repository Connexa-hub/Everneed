// Regression for the Settings access gate (follow-up to #101): settings.js loads access BEFORE drawing, and the Save button is
// disabled with the reason only when the server said "denied". Run from the repository root: node tools/web-seller-tests/settings-gate.js
const {make,J,vm}=require('./harness');const assert=require('assert');let pass=0,fail=0;
const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const STORE={id:'s1',name:'Ada Fabrics',slug:'ada',status:'approved',storefront_details:{}};
function setup(access){
  const x=make({store:STORE});const order=[];
  x.ctx.Core.V.portal=()=>Promise.resolve({html:'BASE'});x.ctx.Geo=new Proxy({},{get:(_,k)=>k==='cities'||k==='countries'?()=>[]:k==='readPhone'?()=>({}):()=>''});
  x.Supa.get=p=>{order.push('GET '+p.split('?')[0]);return Promise.resolve(p.startsWith('stores?')?[STORE]:[])};
  if(access)x.ctx.EVAccess={load:()=>{order.push('ACCESS load');return Promise.resolve()},gate:(g,d)=>{order.push('gate '+g);return access[g]===undefined?d:access[g]},why:()=>'Your role cannot change store settings.'};
  vm.runInContext(J('settings.js'),x.ctx);return Object.assign(x,{order});
}
const page=(x,sec)=>x.ctx.Core.V.portal(['settings',sec||'profile']);
(async()=>{
 await t('no access answer (my_access not available): Save works, no reason shown',async()=>{
   const r=await page(setup(null));assert(/type="submit">Save changes/.test(r.html));assert(!/type="submit" disabled/.test(r.html));assert(!/cannot change store settings/.test(r.html))});
 await t('access allowed: Save works',async()=>{
   const r=await page(setup({'settings.edit':true}));assert(/type="submit">Save changes/.test(r.html));assert(!/disabled/.test(r.html.split('actbar')[1]||''))});
 await t('access denied: Save is disabled and the reason is shown next to it',async()=>{
   const r=await page(setup({'settings.edit':false}));const bar=r.html.split('class="actbar"')[1]||'';
   assert(/<button class="btn" type="submit" disabled>Save changes<\/button>/.test(bar));assert(/Your role cannot change store settings\./.test(bar))});
 await t('access is loaded before the page is drawn (the gate is never read from a stale answer)',async()=>{
   const x=setup({'settings.edit':false});await page(x);const a=x.order.indexOf('ACCESS load'),g=x.order.indexOf('gate settings.edit');
   assert(a>=0&&g>a,'order was '+x.order.join(' > '))});
 await t('a failing access load does not break the page (legacy behaviour)',async()=>{
   const x=setup({});x.ctx.EVAccess.load=()=>Promise.reject(new Error('rpc'));const r=await page(x);assert(/type="submit">Save changes/.test(r.html))});
 await t('the payout section has no Save bar to gate, and the index page still opens',async()=>{
   const x=setup({'settings.edit':false});const p=await page(x,'payout');assert(!/class="actbar"/.test(p.html));const i=await page(x,'');assert(/Settings/.test(i.html))});
 console.log(pass+' passed, '+fail+' failed')})();
