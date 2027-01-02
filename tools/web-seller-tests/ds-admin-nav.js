// WEB-AD08 follow-up tests: admin navigation with a "More" tab (ds-admin.js shell + ds-admin-sections.js), run against the REAL files.
// Run from the repository root: node tools/web-seller-tests/ds-admin-nav.js   (set WEB_JS to test another scripts folder)
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const JS=process.env.WEB_JS||path.join(__dirname,'../../web/assets/js');
const read=f=>fs.readFileSync(path.join(JS,f),'utf8');
let pass=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
function boot(o){
  o=o||{};const calls=[],store=o.store||{},listeners=[];
  const V={admin:p=>Promise.resolve({layout:'admin',active:'prev',html:'PREV '+JSON.stringify(p),title:'Prev'}),inbox:()=>null},A={};
  const Core={V,A,F:{},esc:s=>String(s==null?'':s),me:()=>({role:'admin',name:'MOCK Admin'}),go:u=>calls.push('GO '+u),money:n=>'N'+n,when:x=>x,ago:()=>'ago',toast:()=>{}};
  const DS={icon:(n,s)=>'<i:'+n+'>',actions:o2=>{calls.push('SHEET '+JSON.stringify(o2.items.map(i=>[i.label,i.icon])));ctx.lastSheet=o2},chip:()=>'',banner:()=>'',meAvatar:m=>m.photo?'<img src="'+m.photo+'">':(m.name||'A').charAt(0)};
  const AX={shell:()=> 'BASE',bell:()=>'<bell>'};
  const ctx={Core,DS,AX,Supa:{uid:()=>'u1'},localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=v}},Event:class{},console,Promise,Date,Number,String,Object,Array,JSON,Error,Intl,RegExp,setTimeout,clearTimeout,
    document:{currentScript:null,addEventListener(t,f){listeners.push([t,f])},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({}),head:{appendChild(){}}}};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('ds-admin.js'),ctx);vm.runInContext(read('ds-admin-sections.js'),ctx);
  return{ctx,calls,listeners,V,A,Core,shell:(active)=>ctx.AX.shell('admin',active,'<p>x</p>',{role:'admin',name:'MOCK Admin'})};
}
const part=(h,open,close)=>{const a=h.indexOf(open);return h.slice(a,h.indexOf(close,a))};
const labels=h=>[...h.matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]);

(async()=>{
 await t('phone: the tab bar keeps the five existing tabs and adds a More tab; Orders, Hub and Disputes are not on the bar',async()=>{
   const h=boot().shell('admin'),bar=part(h,'<nav class="ax-tabs"','</nav>');
   assert.deepEqual(labels(bar),['Overview','Sellers','Review','Store','Inbox','More']);
   assert(bar.includes('style="--n:6"'),'six columns');assert(!bar.includes('/admin/orders"')||bar.includes('data-act="ds-more"'));
   assert(!/<a href="\/admin\/hub"/.test(bar)&&!/<a href="\/admin\/orders" class/.test(bar),'no direct Orders or Hub tab on the phone bar')});
 await t('desktop rail: lists every section, Orders, Hub, Disputes and Finance before Inbox',async()=>{
   const h=boot().shell('admin'),rail=part(h,'<aside class="ax-rail"','</aside>');
   assert.deepEqual(labels(rail),['Overview','Sellers','Review','Store','Orders','Hub','Disputes','Finance','Inbox'])});
 await t('More tab has no href, so neither the router nor the tab-bar busy feedback treats a tap as a navigation; Enter and Space still open it',async()=>{
   const x=boot(),bar=part(x.shell('admin'),'<nav class="ax-tabs"','</nav>'),more=bar.slice(bar.lastIndexOf('<a '));
   assert(more.includes('data-act="ds-more"')&&more.includes('role="button"')&&more.includes('tabindex="0"')&&more.includes('aria-haspopup="dialog"'));
   assert(!/href=/.test(more),'core.js navigates any internal href before data-act handlers run, and ds.js starts its busy bar for .ax-tabs a[href]');
   const kd=x.listeners.filter(l=>l[0]==='keydown').map(l=>l[1]);assert(kd.length>=1,'keyboard handler registered');
   const press=(key,act)=>{let prevented=false;kd.forEach(f=>f({key,target:{getAttribute:k=>k==='data-act'?act:null},preventDefault(){prevented=true}}));return prevented};
   assert(press('Enter','ds-more')&&x.calls.some(c=>c.startsWith('SHEET')),'Enter opens the sheet');x.calls.length=0;
   assert(press(' ','ds-more')&&x.calls.some(c=>c.startsWith('SHEET')),'Space opens the sheet');x.calls.length=0;
   assert(!press('a','ds-more')&&!press('Enter','other')&&!x.calls.length,'other keys and other controls do nothing')});
 await t('active state: Orders or Hub light up More on the phone and their own rail entry; Overview does not',async()=>{
   for(const k of ['admin/orders','admin/hub']){const h=boot().shell(k),bar=part(h,'<nav class="ax-tabs"','</nav>'),rail=part(h,'<aside class="ax-rail"','</aside>');
     assert(/<a [^>]*class="on" aria-current="page"[^>]*><i:layers>/.test(bar)||/data-act="ds-more"[^>]*class="on"/.test(bar),'More is current for '+k);
     assert((rail.match(/class="on"/g)||[]).length===1&&rail.includes('href="/'+k+'" class="on"'),'rail entry current for '+k)}
   const h=boot().shell('admin'),bar=part(h,'<nav class="ax-tabs"','</nav>');assert(!/data-act="ds-more"[^>]*class="on"/.test(bar)&&(bar.match(/class="on"/g)||[]).length===1,'only Overview is current')});
 await t('More sheet lists Orders, Hub, Disputes and Finance, ticks the current one, and navigates',async()=>{
   const x=boot();x.shell('admin/hub');x.A['ds-more']();
   assert.equal(x.calls.find(c=>c.startsWith('SHEET')),'SHEET [["Orders","receipt"],["Hub","check"],["Disputes","alert"],["Finance","wallet"]]');
   x.ctx.lastSheet.items[0].run();assert(x.calls.includes('GO /admin/orders'))});
 await t('Everneed Store workspace: no More tab, no Hub or Disputes entry',async()=>{
   const x=boot({store:{'ev-admin-ctx':'store'}}),h=x.shell('admin/store'),bar=part(h,'<nav class="ax-tabs"','</nav>');
   assert.deepEqual(labels(bar),['Overview','Products','Orders','Messages','Settings','Staff']);assert(!bar.includes('ds-more')&&!h.includes('href="/admin/hub"')&&!h.includes('href="/admin/disputes"'))});
 await t('Hub and Disputes are navigation only: the registry hands their routes to the existing loader and never shows an error for them',async()=>{
   const x=boot(),r=await x.V.admin(['hub']);assert(r.html.startsWith('PREV')&&r.html.includes('"hub"'));assert((await x.V.admin(['disputes','abc'])).html.startsWith('PREV'));
   assert.deepEqual(x.ctx.AdminSections.list(),['orders','hub','disputes','finance'])});
 await t('a section with no src and no render falls through to the existing handler instead of failing',async()=>{
   const x=boot();x.ctx.AdminSections.register({key:'later',title:'Later',nav:false});const r=await x.V.admin(['later']);assert(r.html.startsWith('PREV'))});
 console.log(pass+' passed');
})();
