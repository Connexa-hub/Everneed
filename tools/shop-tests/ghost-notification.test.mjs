// Ghost notification after account creation/account switch.
// Run: node tools/shop-tests/ghost-notification.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.stack||e.message);process.exitCode=1}};
const read=p=>fs.readFileSync(p,'utf8');
const tick=()=>new Promise(r=>setTimeout(r,10));
function deferred(){let resolve,reject;const promise=new Promise((res,rej)=>{resolve=res;reject=rej});return{promise,resolve,reject}}

await t('notify: previous account response cannot create a ghost badge for a new user',async()=>{
  let uid='old-admin',me={id:'old-admin',role:'admin'};
  const calls=[],badge={textContent:'0',hidden:true,setAttribute(){}};
  const store=new Map();
  const ctx={console,Promise,JSON,Date,encodeURIComponent,setTimeout,clearTimeout,setInterval:()=>1,
    sessionStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,v)},
    document:{title:'Everneed',hidden:false,body:{classList:{add(){},remove(){}}},
      querySelectorAll:s=>s==='.ax-badge'?[badge]:[],getElementById:()=>null,addEventListener(){}},
    MutationObserver:class{observe(){}},
    Core:{A:{},esc:s=>String(s),me:()=>me,toast(){},ago:()=>'now'},
    AX:{icon:()=>'i'},
    Supa:{uid:()=>uid,get:q=>{const d=deferred();calls.push({q,...d});return d.promise},patch:()=>Promise.resolve()}};
  ctx.window=ctx;ctx.window.addEventListener=()=>{};vm.createContext(ctx);
  vm.runInContext(read('web/assets/js/notify.js'),ctx);
  assert.equal(calls.length,2,'old account fetch started');
  assert.match(calls[0].q,/user_id=eq\.old-admin/);
  assert.match(calls[1].q,/admin_unread=eq\.true/);

  // New account is signed in while the previous profile object is still cached.
  uid='new-user';
  const refresh=ctx.Notify.refresh();
  assert.equal(calls.length,4,'new account fetch is not blocked by old in-flight fetch');
  assert.match(calls[2].q,/notifications\?select=\*&user_id=eq\.new-user/);
  assert.match(calls[3].q,/conversation_members\?select=conversation_id,unread&user_id=eq\.new-user/,
    'stale admin profile must not query admin_unread for the new user');
  assert.ok(!calls.slice(2).some(c=>c.q.includes('admin_unread')));

  // Previous account resolves late with unread data: this was the ghost.
  calls[0].resolve([{id:'old-note',user_id:'old-admin',title:'Old',read_at:null,created_at:new Date().toISOString()}]);
  calls[1].resolve([{id:'old-conv',kind:'support',last_preview:'Old message',last_message_at:new Date().toISOString()}]);
  await tick();
  assert.equal(ctx.Notify.counts().messages,0);assert.equal(ctx.Notify.counts().updates,0); // field-wise: counts() object is from the vm realm, deepEqual prototype check fails
  assert.equal(badge.hidden,true);
  assert.equal(badge.textContent,'0');
  assert.equal(ctx.document.title,'Everneed');

  calls[2].resolve([]);calls[3].resolve([]);await refresh;await tick();
  assert.equal(ctx.Notify.counts().messages,0);assert.equal(ctx.Notify.counts().updates,0); // field-wise: counts() object is from the vm realm, deepEqual prototype check fails
  assert.ok(store.has('en_seen:new-user'),'seen cache is scoped to the new user');
  assert.ok(!store.has('en_seen'),'unscoped seen cache is not written');

  // Defence in depth: even a wrong row in a response is filtered out.
  const again=ctx.Notify.refresh();
  calls[4].resolve([{id:'other',user_id:'someone-else',title:'Ghost',read_at:null,created_at:new Date().toISOString()}]);
  calls[5].resolve([]);await again;await tick();
  assert.equal(ctx.Notify.counts().messages,0);assert.equal(ctx.Notify.counts().updates,0); // field-wise: counts() object is from the vm realm, deepEqual prototype check fails
});

await t('seller notifications: stale page response cannot append previous account rows',async()=>{
  let uid='old-user';const calls=[],list={innerHTML:''},all={hidden:true};
  const ctx={console,Promise,JSON,Date,encodeURIComponent,setTimeout,clearTimeout,
    document:{getElementById:id=>id==='ncl'?list:id==='ncall'?all:null,addEventListener(){}},
    Core:{A:{},V:{portal:()=>({})},esc:s=>String(s),ago:()=>'now',toast(){}},
    DS:{seg:()=>'seg',banner:(a,b,c)=>b,empty:o=>o.title,skel:()=>'loading',chip:t=>t,
      row:o=>'<div>'+o.title+'</div>'},
    Supa:{uid:()=>uid,get:q=>{const d=deferred();calls.push({q,...d});return d.promise},patch:()=>Promise.resolve()}};
  ctx.window=ctx;vm.createContext(ctx);
  vm.runInContext(read('web/assets/js/ds-notifications.js'),ctx);
  const first=await ctx.Core.V.portal(['notifications']);first.after();
  assert.match(calls[0].q,/user_id=eq\.old-user/);
  uid='new-user';
  const second=await ctx.Core.V.portal(['notifications']);second.after();
  assert.equal(calls.length,2,'new account fetch starts despite old page fetch');
  assert.match(calls[1].q,/user_id=eq\.new-user/);
  calls[0].resolve([{id:'old',user_id:'old-user',kind:'message',title:'Old ghost',body:'',read_at:null,created_at:new Date().toISOString()}]);
  await tick();assert.ok(!list.innerHTML.includes('Old ghost'));
  calls[1].resolve([]);await tick();
  assert.match(list.innerHTML,/No notifications yet/);
});

await t('no welcome/seed notification is created by signup; RLS and queries stay own-scoped',async()=>{
  const baseline=read('supabase/migrations/000_baseline.sql');
  const signup=baseline.slice(baseline.indexOf('create function public.on_signup'),baseline.indexOf('alter table public.profiles enable row level security'));
  assert.match(signup,/insert into public\.profiles/);
  assert.ok(!/notifications/.test(signup),'signup trigger creates profile only');
  assert.match(read('supabase/migrations/006_marketplace_rls.sql'),
    /create policy "notifications own" on public\.notifications for select to authenticated using \(user_id = auth\.uid\(\) or public\.is_admin\(\)\)/);
  for(const f of ['web/assets/js/notify.js','web/assets/js/ds-notifications.js']){
    const s=read(f);
    assert.match(s,/notifications\?select=\*&user_id=eq\./,f+' scopes by uid');
    assert.match(s,/gen!==[NS]\.gen/,f+' discards stale account responses');
    assert.match(s,/user_id===(myUid|Supa\.uid\(\))/,f+' filters returned rows to current uid');
  }
});
console.log(pass+' passed, '+fail+' failed');
