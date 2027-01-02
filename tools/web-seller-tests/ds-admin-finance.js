// WEB-AD12/AD16 tests: read-only admin finance (ds-admin-finance.js) loaded through the admin section registry.
// Run from the repository root: node tools/web-seller-tests/ds-admin-finance.js   (set WEB_JS to test another scripts folder)
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const JS=process.env.WEB_JS||path.join(__dirname,'../../web/assets/js');
const read=f=>fs.readFileSync(path.join(JS,f),'utf8');
let pass=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const tick=()=>new Promise(r=>setTimeout(r,15));
const ESC=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DS={icon:n=>'<i:'+n+'>',chip:(l,t)=>'<chip '+(t||'')+'>'+l+'</chip>',skel:()=>'<skel>',
  empty:o=>'<empty>'+o.title+' | '+(o.text||'')+'</empty>',
  banner:(k,ti,x,a)=>'<banner '+k+'>'+ti+' | '+x+(a?' | '+a.act:'')+'</banner>',
  row:o=>'<row'+(o.tone?' '+o.tone:'')+(o.href?' href="'+ESC(o.href)+'"':'')+'><t>'+ESC(o.title)+'</t><s>'+ESC(o.sub||'')+'</s><e>'+(o.end||'')+'</e></row>'};
function boot(o){
  o=o||{};const calls=[],loads=[],anchors=[],els={};
  const V={admin:p=>Promise.resolve({layout:'admin',active:'prev',html:'PREV '+JSON.stringify(p),title:'Prev'})},A={};
  const Core={V,A,F:{},adminNav:{platform:[['admin','Overview','chart','/admin'],['inbox','Inbox','chat','/inbox',1]],store:[]},esc:ESC,
    money:n=>'N'+Number(n||0),when:x=>'W('+String(x).slice(0,10)+')',ago:()=>'ago',toast:(m,e)=>calls.push('TOAST '+(e?'E ':'')+m),
    me:()=>o.me===undefined?{role:'admin'}:o.me,adminCtx:()=>o.ctx||'platform'};
  const Supa={uid:()=>o.uid===undefined?'u1':o.uid,
    get(p){calls.push('GET '+p);const r=o.get?o.get(p):undefined;return r instanceof Error?Promise.reject(r):r&&typeof r.then==='function'?r:Promise.resolve(r===undefined?[]:r)},
    rpc(f,a){calls.push('RPC '+f+' '+JSON.stringify(a));return o.rpc?o.rpc(f,a):Promise.resolve(null)},
    insert(){calls.push('WRITE');return Promise.resolve(null)},patch(){calls.push('WRITE');return Promise.resolve(null)},patchBy(){calls.push('WRITE');return Promise.resolve(null)},fn(){calls.push('WRITE');return Promise.resolve(null)}};
  const ctx={Core,Supa,DS,CFG:{baseCurrency:'NGN'},Event:class{constructor(t){this.type=t}},dispatchEvent(e){calls.push('EVENT '+e.type)},console,Promise,Date,Number,String,Object,Array,JSON,Error,Intl,RegExp,Math,isFinite,parseInt,
    Blob,File,URL:{createObjectURL:()=> 'blob:x',revokeObjectURL(){}},navigator:{},encodeURIComponent,decodeURIComponent,
    setTimeout:(f,ms)=>{const h=setTimeout(f,ms);h.unref&&h.unref();return h},clearTimeout,
    document:{currentScript:null,addEventListener(){},getElementById:id=>els[id]||(els[id]={innerHTML:''}),querySelector:()=>null,querySelectorAll:()=>[],
      createElement:()=>{const a={click(){anchors.push(a)},parentNode:null};return a},body:{appendChild(a){a.parentNode=this},removeChild(a){a.parentNode=null}},
      head:{appendChild(s){loads.push(s.src);Promise.resolve().then(()=>{if(o.loadFail)return s.onerror();vm.runInContext(read(s.src.split('/').pop()),ctx);s.onload()})}}}};
  if(o.native)ctx.EV_NATIVE_SELLER=true;
  ctx.DS=Object.assign({},DS,{query:n=>new URLSearchParams(o.search||'').get(n)||''});
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('ds-admin-sections.js'),ctx);
  return{ctx,calls,loads,anchors,els,V,A,Core};
}
const SF='382b84b5-5bd9-4448-bd07-b0bada0121ca',TS='23a664c8-0dd8-4129-8025-c1c9cc4cbb9f';
const row=(o)=>Object.assign({id:1,store_id:SF,created_at:'2026-11-27T12:24:29Z',kind:'sale',status:'pending',amount:30000,currency:'NGN',order_id:'o1',seller_order_id:'so1',note:null},o);
const brief=(o)=>({store_id:o.store_id||SF,kind:o.kind||'sale',status:o.status||'pending',currency:o.currency||'NGN'});
const STORES=[{id:SF,name:'Shopflow'},{id:TS,name:'Testing'}];
const sget=(extra)=>p=>p.startsWith('stores?select=id,name')?STORES:extra(p);
const go=(x,p)=>x.V.admin(['finance'].concat(p||[]));

(async()=>{
 await t('seam: finance is declared in SECTIONS and sits in the More sheet with Orders, Hub and Disputes',async()=>{const x=boot();
   assert(x.ctx.AdminSections.list().includes('finance')&&x.ctx.AdminSections.list().includes('orders'));
   assert.deepEqual(x.Core.adminNav.platform.map(n=>n[0]),['admin','admin/orders','admin/hub','admin/disputes','admin/finance','inbox'],'Finance is a More entry before Inbox')});
 await t('seam: signed-out, non-admin and Everneed Store workspace use the existing admin pages',async()=>{
   for(const o of [{uid:null},{me:{role:'seller'}},{ctx:'store'}]){const x=boot(o);assert((await go(x)).html.startsWith('PREV'))}});
 await t('seam: the page file loads once, on first visit; an unknown sub-page redirects to the Balances tab',async()=>{
   const x=boot({get:sget(()=>[])});assert.equal(x.loads.length,0);await go(x);await go(x,['ledger']);assert.deepEqual(x.loads,['/assets/js/ds-admin-finance.js']);
   assert.deepEqual(await go(x,['nonsense']),{redirect:'/admin/finance'})});
 await t('read-only: only GETs and the store_balance RPC on every tab; never a write, record_payout or refund',async()=>{
   const x=boot({get:sget(p=>p.startsWith('ledger_entries?select=store_id')?[brief({})]:[]),rpc:()=>Promise.resolve(10)});
   await go(x);await go(x,['ledger']);await go(x,['ledger',SF]);await go(x,['payouts']);
   assert(x.calls.every(c=>c.startsWith('GET ')||c.startsWith('RPC store_balance ')),x.calls.join('|'));assert(!x.calls.includes('WRITE'));
   const src=read('ds-admin-finance.js');assert(!/Supa\.(insert|patch|patchBy|fn|rpcAnon)\b/.test(src));
   assert.deepEqual([...src.matchAll(/Supa\.rpc\("([a-z_]+)"/g)].map(m=>m[1]),['store_balance']);
   assert(!/data-act="[^"]*(payout|refund|record)/i.test(src.replace(/ds-fin-pmore/g,'')))});

 // ---------- Balances ----------
 const bget=(rows)=>sget(p=>p.startsWith('ledger_entries?select=store_id')?rows:[]);
 const SFROWS=[].concat(Array(5).fill(brief({kind:'sale'})),Array(5).fill(brief({kind:'commission'})),Array(2).fill(brief({kind:'refund',status:'available'})));
 const TSROWS=Array(4).fill(brief({store_id:TS,status:'pending'})).concat([brief({store_id:TS,status:'reversed'})]);
 await t('balances: per store the exact server balance, entry counts by status, link to that store\'s ledger',async()=>{
   const x=boot({get:bget(SFROWS.concat(TSROWS)),rpc:(f,a)=>Promise.resolve(a.p_store===SF?-870.97:0)});const r=await go(x),h=r.html;
   assert.equal(r.layout,'admin');assert.equal(r.active,'admin/finance');
   assert(h.includes('Legacy ledger, read only')&&h.includes('not bank balances')&&h.includes('cannot record payouts'));
   assert(h.includes('Shopflow')&&h.includes('12 entries: 10 pending, 2 available')&&h.includes('-₦870.97'),h);
   assert(h.includes('Testing')&&h.includes('5 entries: 4 pending, 1 reversed')&&h.includes('₦0'));
   assert(h.includes('href="/admin/finance/ledger/'+SF+'"')&&h.includes('Available (legacy)'));
   assert(x.calls.filter(c=>c.startsWith('GET ledger_entries')).every(c=>c.includes('limit=1000')))});
 await t('balances: a missing balance is "Not available", never 0 (null, failed call)',async()=>{
   for(const rpc of [()=>Promise.resolve(null),()=>Promise.reject(new Error('x'))]){const x=boot({get:bget(SFROWS),rpc});const h=(await go(x)).html;assert(h.includes('Not available')&&!h.includes('₦0'))}});
 await t('balances: a store with an other-currency entry, or a capped read, shows no balance and says why',async()=>{
   let x=boot({get:bget(SFROWS.concat([brief({currency:'USD'})])),rpc:()=>Promise.resolve(5)});let h=(await go(x)).html;
   assert(h.includes('More than one currency')&&h.includes('Not available')&&!h.includes('₦5'));
   x=boot({get:bget(Array(1000).fill(brief({}))),rpc:()=>Promise.resolve(5)});h=(await go(x)).html;
   assert(h.includes('Entry list is capped')&&h.includes('Not available')&&!h.includes('₦5'))});
 await t('balances: store names are escaped; an unknown name falls back to a short id; empty ledger is a calm empty state',async()=>{
   let x=boot({get:p=>p.startsWith('stores?')?[{id:SF,name:'<img src=x onerror=1>'}]:p.startsWith('ledger_entries?select=store_id')?[brief({}),brief({store_id:'abcdefghijklmnopqrstuv'})]:[],rpc:()=>Promise.resolve(1)});
   let h=(await go(x)).html;assert(!h.includes('<img src=x')&&h.includes('&lt;img')&&h.includes('Store abcdef…stuv'),h);
   x=boot({get:bget([])});h=(await go(x)).html;assert(h.includes('No ledger entries yet')&&!h.includes('<row'))});
 await t('balances: a load failure is a retryable error with no raw server text',async()=>{
   const x=boot({get:p=>p.startsWith('ledger_entries')?new Error('permission denied for table secret_thing'):[]});const h=(await go(x)).html;
   assert(h.includes('Finance could not load')&&h.includes('ds-sec-reload')&&h.includes('Check your connection')&&!h.includes('secret_thing'))});
 await t('balances: a 403 explains access instead of blaming the connection',async()=>{
   const e=new Error('forbidden');e.status=403;const h=(await go(boot({get:p=>p.startsWith('ledger_entries')?e:[]}))).html;assert(h.includes('platform admin')&&!h.includes('connection'))});

 // ---------- Ledger ----------
 const lget=(rows)=>sget(p=>p.startsWith('ledger_entries?select=id,')?rows(p):[]);
 await t('ledger: rows show store, kind, status chip, signed amount in their own currency, short order ref; notes escaped',async()=>{
   const rows=[row({id:1,kind:'refund',status:'available',amount:96.77,note:'Commission returned for refund 56683d97'}),row({id:2,kind:'refund',status:'available',amount:-967.74,seller_order_id:'a-very-long-order-identifier-123456'}),
     row({id:3,store_id:TS,kind:'commission',status:'reversed',amount:-100,note:'<img src=x onerror=1>'}),row({id:4,currency:'USD',amount:25,note:'Sale'})];
   const x=boot({get:lget(()=>rows)});const r=await go(x,['ledger']),h=r.html;
   assert.equal(r.active,'admin/finance');assert(h.includes('Legacy ledger, read only')&&!h.includes('<banner info>'),'compact notice, not the full banner');assert(h.includes('Shopflow')&&h.includes('Testing')&&h.includes('+₦96.77')&&h.includes('-₦967.74')&&h.includes('-₦100')&&h.includes('+US$25'));
   assert(h.includes('Available')&&h.includes('Reversed')&&h.includes('Pending'));assert(!h.includes('<img src=x')&&h.includes('&lt;img'));
   assert(h.includes('Order a-very…3456')&&!h.includes('a-very-long-order-identifier-123456'));assert(!/· Sale</.test(h),'a note repeating the kind is left out');
   assert(h.includes('Commission returned for refund 56683d97'),'a real note is kept');
   assert(x.calls.some(c=>c.includes('limit=51&offset=0'))&&!x.calls.some(c=>c.includes('status=eq.')))});
 await t('ledger: a store route filters server-side by that store and shows its name with a way back',async()=>{
   const x=boot({get:lget(()=>[row()])});const h=(await go(x,['ledger',SF])).html;
   assert(x.calls.some(c=>c.startsWith('GET ledger_entries?select=id,')&&c.includes('store_id=eq.'+SF)));assert(h.includes('Store: <b>Shopflow</b>')&&h.includes('href="/admin/finance/ledger"')&&h.includes('All stores'));
   const y=boot({get:lget(()=>[row()])});await go(y,['ledger','x&status=eq.paid']);assert(y.calls.some(c=>c.includes('store_id=eq.x%26status%3Deq.paid')),'the id is encoded, so it cannot add filters')});
 await t('ledger: status filter is server-side; an invalid status is ignored and makes no request',async()=>{
   const x=boot({get:lget(()=>[row()])});await go(x,['ledger',SF]);const before=x.calls.length,b=v=>({getAttribute:()=>v,classList:{toggle(){}},setAttribute(){}});
   x.A['ds-fin-f'](b('paid'));await tick();assert(x.calls.slice(before).some(c=>c.includes('store_id=eq.'+SF)&&c.includes('&status=eq.paid&order=')));
   const n=x.calls.length;x.A['ds-fin-f'](b('x&store_id=eq.other'));await tick();assert.equal(x.calls.length,n)});
 await t('ledger: honest empty states (nothing yet, nothing with this status) and a retryable filter error',async()=>{
   let x=boot({get:lget(()=>[])});assert((await go(x,['ledger'])).html.includes('No ledger entries yet'));
   x=boot({get:lget(()=>[])});await go(x,['ledger',SF]);assert((await go(boot({get:lget(()=>[])}),['ledger',SF])).html.includes('No entries for this store'));
   x=boot({get:lget(p=>p.includes('status=eq.paid')?new Error('secret'):[row()])});await go(x,['ledger']);
   x.A['ds-fin-f']({getAttribute:()=>'paid',classList:{toggle(){}},setAttribute(){}});await tick();const html=x.els['ds-fin-list'].innerHTML;
   assert(html.includes('Could not load entries')&&html.includes('ds-fin-retry')&&!html.includes('secret'));
   x=boot({get:lget(p=>p.includes('status=eq.reversed')?[]:[row()])});await go(x,['ledger']);x.A['ds-fin-f']({getAttribute:()=>'reversed',classList:{toggle(){}},setAttribute(){}});await tick();
   assert(x.els['ds-fin-list'].innerHTML.includes('Nothing here'))});
 await t('ledger: fetches 51 to know there is more; "Show more" appends the next page by offset',async()=>{
   const mk=(a,n)=>Array.from({length:n},(_,i)=>row({id:a+i}));
   const x=boot({get:lget(p=>p.includes('offset=0')?mk(1,51):mk(51,10))});const h=(await go(x,['ledger'])).html;assert(h.includes('data-act="ds-fin-more"'));
   x.A['ds-fin-more']({disabled:false});await tick();assert(x.calls.some(c=>c.includes('limit=51&offset=50')));
   const list=x.els['ds-fin-list'].innerHTML;assert.equal((list.match(/<row[ >]/g)||[]).length,60);assert(!list.includes('ds-fin-more'))});
 await t('ledger: a slow answer for an old filter never overwrites the newer one',async()=>{
   let release;const slow=new Promise(r=>{release=r});
   const x=boot({get:lget(p=>p.includes('status=eq.pending')?slow:p.includes('status=eq.paid')?[row({id:7,kind:'payout',status:'paid',amount:-1})]:[row()])});await go(x,['ledger']);
   const b=v=>({getAttribute:()=>v,classList:{toggle(){}},setAttribute(){}});x.A['ds-fin-f'](b('pending'));x.A['ds-fin-f'](b('paid'));await tick();
   release([row({id:8,amount:999,status:'pending'})]);await tick();const html=x.els['ds-fin-list'].innerHTML;assert(html.includes('Payout')&&!html.includes('999'))});
 await t('ledger: store names are looked up once and reused across filters',async()=>{
   const x=boot({get:lget(()=>[row()])});await go(x,['ledger']);x.A['ds-fin-f']({getAttribute:()=>'pending',classList:{toggle(){}},setAttribute(){}});await tick();
   assert.equal(x.calls.filter(c=>c.startsWith('GET stores?select=id,name')).length,1)});

 // ---------- Payouts ----------
 const pget=(rows)=>sget(p=>p.startsWith('payouts?')?rows(p):[]);
 await t('payouts: lists recorded payouts newest first with store, date, method, reference, period; says it is a manual record',async()=>{
   const rows=[{id:'p1',store_id:SF,amount:25000.5,currency:'NGN',reference:'BANK-REF-<b>1</b>',method:'bank_transfer',paid_at:'2026-11-30T10:00:00Z',period:'2026-11'}];
   const x=boot({get:pget(()=>rows)});const r=await go(x,['payouts']),h=r.html;
   assert.equal(r.active,'admin/finance');assert(x.calls.some(c=>c.includes('order=paid_at.desc,id.desc&limit=51&offset=0')));
   assert(h.includes('Shopflow')&&h.includes('₦25,000.50')&&h.includes('bank transfer')&&h.includes('2026-11')&&h.includes('Ref BANK-REF-&lt;b&gt;1&lt;/b&gt;')&&!h.includes('<b>1</b>'));
   assert(h.includes('not a provider-confirmed transfer')&&h.includes('Legacy ledger, read only')&&!h.includes('data-act="ds-fin-csv"'))});
 await t('payouts: none recorded is an honest empty state (and not a zero total); failure is retryable',async()=>{
   let h=(await go(boot({get:pget(()=>[])}),['payouts'])).html;assert(h.includes('No payouts recorded yet')&&h.includes('recorded by staff through the backend')&&!h.includes('₦0'));
   h=(await go(boot({get:p=>p.startsWith('payouts?')?new Error('secret'):[]}),['payouts'])).html;assert(h.includes('Finance could not load')&&h.includes('ds-sec-reload')&&!h.includes('secret'))});
 await t('payouts: paging by offset',async()=>{
   const mk=(a,n)=>Array.from({length:n},(_,i)=>({id:'p'+(a+i),store_id:SF,amount:1,currency:'NGN',reference:'r',method:'bank_transfer',paid_at:'2026-11-30T10:00:00Z',period:null}));
   const x=boot({get:pget(p=>p.includes('offset=0')?mk(1,51):mk(51,3))});assert((await go(x,['payouts'])).html.includes('ds-fin-pmore'));
   x.A['ds-fin-pmore']({});await tick();assert(x.calls.some(c=>c.includes('limit=51&offset=50')));assert.equal((x.els['ds-fin-plist'].innerHTML.match(/<row[ >]/g)||[]).length,53)});

 // ---------- CSV ----------
 await t('CSV: header with store, BOM, quotes/newlines escaped, formulas neutralised in text, numbers left numeric',async()=>{
   const x=boot({get:lget(()=>[])});await go(x,['ledger']);const csv=x.ctx.EVAdminFinance.csv([row({id:5,amount:-20000,note:'Payout "ref"\nline2'}),row({id:6,note:'=HYPERLINK("http://x")'}),row({id:7,note:'+1'})]);
   assert(csv.startsWith('\ufeffentry_id,store_id,store_name,created_at,kind,status,amount,currency,order_id,seller_order_id,note\r\n'));
   assert(csv.includes(',-20000,NGN,')&&!csv.includes("'-20000"));assert(csv.includes('"Payout ""ref""\nline2"'));
   assert(csv.includes(`"'=HYPERLINK(""http://x"")"`)&&csv.includes(",'+1\r\n")&&csv.endsWith('\r\n'))});
 await t('CSV export: store names included, pages of 500 for the current store and filter, capped at 5000 with an honest message',async()=>{
   const x=boot({get:lget(()=>Array.from({length:500},(_,i)=>row({id:i})))});await go(x,['ledger',SF]);
   x.A['ds-fin-csv']({disabled:false});await new Promise(r=>setTimeout(r,80));
   const pages=x.calls.filter(c=>c.includes('limit=500'));assert.equal(pages.length,10);assert(pages[9].includes('offset=4500')&&pages.every(c=>c.includes('store_id=eq.'+SF)));
   assert(x.calls.some(c=>c==='TOAST Exported the latest 5000 entries.'),x.calls.join('|'));assert.equal(x.anchors.length,1);
   assert(x.anchors[0].download.startsWith('everneed-ledger-'+SF+'-all-')&&x.anchors[0].download.endsWith('.csv'),x.anchors[0].download)});
 await t('CSV export: nothing to export, or a failing request, says so and downloads nothing; in the app without a share sheet it is honest',async()=>{
   let x=boot({get:lget(()=>[])});await go(x,['ledger']);x.A['ds-fin-csv']({});await tick();assert(x.calls.some(c=>c.startsWith('TOAST E There are no entries'))&&x.anchors.length===0);
   x=boot({get:lget(()=>[row()])});await go(x,['ledger']);x.ctx.Supa.get=()=>Promise.reject(new Error('secret'));x.A['ds-fin-csv']({});await tick();
   assert(x.calls.some(c=>c.startsWith('TOAST E Finance data could not load'))&&!x.calls.some(c=>c.includes('secret'))&&x.anchors.length===0);
   x=boot({native:true,get:lget(()=>[row()])});await go(x,['ledger']);x.A['ds-fin-csv']({});await tick();
   assert(x.calls.some(c=>c.startsWith('TOAST E Saving files is not available in the app yet'))&&!x.calls.some(c=>c.startsWith('TOAST Exported'))&&x.anchors.length===0)});
  await t('ledger: ?kind=commission preselects the commission filter server-side and says how it differs from overview revenue',async()=>{
   const x=boot({search:'?kind=commission',get:sget(p=>p.startsWith('ledger_entries')?[row({kind:'commission',amount:-2500})]:[])});
   const h=(await go(x,['ledger'])).html;
   assert(x.calls.some(c=>c.includes('kind=eq.commission')),'kind filter is in the query');
   assert(/data-act="ds-fin-k" data-id="commission" aria-pressed="true"/.test(h));
   assert(h.includes('may differ'),'honest note vs overview Platform revenue')});
console.log(pass+' passed');
})();
