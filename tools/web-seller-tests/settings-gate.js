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

 // ---- Everneed Store (admin) settings: same screens, organisation section, honest saves ----
 const OFFICIAL={id:'everneed-official',name:'EverNeed',slug:'everneed',status:'approved',activation_status:'live',is_official:true,country:'NG',state:'Lagos',city:'Ikeja',categories:['Bags'],storefront_details:{}};
 function setupAdmin(opts){
   opts=opts||{};const x=make({});const writes=[];
   x.ctx.Core.V.portal=()=>Promise.resolve({html:'BASE'});
   x.ctx.Core.V.admin=(p)=>Promise.resolve({html:'ADMIN BASE '+p.join('/')});
   x.ctx.Core.me=()=>({role:opts.role||'admin',name:'Ada Admin'});
   x.ctx.DS={profileHead:(s,o)=>'<div class="ds-profile">'+s.name+(o.action||'')+'</div>',chip:(l)=>'<span>'+l+'</span>'};
   x.ctx.Geo={countries:{NG:{name:'Nigeria'}},cities:()=>[],stateLabel:()=>'State',readPhone:(d,n)=>d[n]||'',
     phoneField:(n,l)=>'<input name="'+n+'">',locationFields:()=>'<input name="country"><input name="state"><input name="city">',bind(){}};
   x.ctx.FormData=class{getAll(){return opts.cats||['Bags','Shoes','Toys and Games','Books and Stationery','Pet Supplies','Office Supplies','Sports and Fitness']}};
   x.Supa.get=p=>{x.calls.push('GET '+p);
     if(p.startsWith('stores?select=*&id=eq.everneed-official'))return Promise.resolve([OFFICIAL]);
     if(p.startsWith('collections?'))return Promise.resolve([{name:'Bags'},{name:'Shoes'}]);
     if(p.startsWith('store_private'))return Promise.resolve(opts.priv?[{store_id:'everneed-official',phone:'+234800'}]:[]);
     if(p.startsWith('store_applications'))return Promise.resolve(opts.app?[{store_id:'everneed-official',business_name:'Everneed'}]:[]);
     return Promise.resolve([])};
   const ans=opts.emptyWrite?[]:[{id:'everneed-official'}];
   x.Supa.patch=(t,id,b)=>{writes.push(['PATCH',t,id,b]);return Promise.resolve(ans)};
   x.Supa.patchBy=(t,c,v,b)=>{writes.push(['PATCHBY',t,v,b]);return Promise.resolve(ans)};
   x.Supa.insert=(t,b)=>{writes.push(['INSERT',t,b]);return Promise.resolve(ans)};
   vm.runInContext(J('settings.js'),x.ctx);return Object.assign(x,{writes});
 }
 const apage=(x,sec)=>x.ctx.Core.V.admin(['store','settings'].concat(sec?[sec]:[]));
 await t('admin store settings index: same tabs plus Organisation, profile head, working Visit store',async()=>{
   const x=setupAdmin();const r=await apage(x,'');
   assert.equal(r.layout,'admin');assert.equal(r.active,'admin/store/settings');
   ['profile','organisation','hours','returns','delivery','payout'].forEach(sec=>assert(r.html.includes('href="/admin/store/settings/'+sec+'"'),sec));
   assert(r.html.includes('ds-profile')&&r.html.includes('href="/store/everneed"')&&r.html.includes('Visit store'));
   assert(r.html.includes('no seller plan, category cap')&&!r.html.includes('Holiday mode'));
   assert(x.calls.some(c=>c.includes('id=eq.everneed-official')),'loads the official store, not an owned store')});
 await t('admin organisation section: unlimited categories, location, phone, business name; save writes all three records',async()=>{
   const x=setupAdmin({priv:true,app:true});const r=await apage(x,'organisation');
   assert(r.html.includes('no limit for the official store')&&r.html.includes('Business or trading name')&&r.html.includes('data-to="/admin/store/settings/profile"'));
   const f={querySelectorAll:()=>[]};
   x.ctx.Core.F.set_organisation(f,{country:'NG',state:'Lagos',city:'Ikeja',phone:'+234800',biz:'Everneed'});
   await new Promise(res=>setTimeout(res,20));
   const patch=x.writes.find(w=>w[0]==='PATCH'&&w[1]==='stores');
   assert(patch&&patch[3].categories.length===7,'seven categories saved: no seller cap of six');
   assert(x.writes.some(w=>w[1]==='store_private')&&x.writes.some(w=>w[1]==='store_applications'));
   assert(x.calls.includes('TOAST Saved'))});
 await t('admin profile preview Visit store is a real link when live; payout is read-only finance, no bank form',async()=>{
   const x=setupAdmin();const p=await apage(x,'profile');
   assert(p.html.includes('<a class="bpv-btn" href="/store/everneed">Visit store</a>')&&!p.html.includes('tabindex="-1"'));
   const pay=await apage(x,'payout');
   assert(pay.html.includes('no seller payout account')&&pay.html.includes('href="/admin/finance"')&&!/account_number|Bank account/.test(pay.html)&&!/class="actbar"/.test(pay.html))});
 await t('a save the server silently refuses (empty answer) is reported, never toasted as Saved',async()=>{
   const x=setupAdmin({priv:true,app:true,emptyWrite:true});await apage(x,'organisation');
   x.ctx.Core.F.set_organisation({querySelectorAll:()=>[]},{country:'NG',state:'Lagos',city:'Ikeja',phone:'',biz:'Everneed'});
   await new Promise(res=>setTimeout(res,20));
   assert(!x.calls.includes('TOAST Saved')&&x.calls.some(c=>c.startsWith('TOAST E That could not be saved')))});
 await t('non-admins never reach official-store settings',async()=>{
   const x=setupAdmin({role:'seller'});const r=await apage(x,'');
   assert.equal(r.html,'ADMIN BASE store/settings')});
 console.log(pass+' passed, '+fail+' failed')})();
