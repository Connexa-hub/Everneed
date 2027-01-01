// Boot watchdog (web/assets/js/boot.js): a slow first route must never leave the diagnostics
// panel sitting over a drawn page, and panel reloads are bounded. Offline fake DOM + fake timers.
// Run from repository root: node tools/shop-tests/boot-watchdog.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const src=fs.readFileSync('web/assets/js/boot.js','utf8');

function harness(opts={}){
  let now=1000000,timerId=0;const timers=new Map(),intervals=new Map(),listeners={},byId={};
  class El{
    constructor(tag){this.tagName=String(tag||'div').toUpperCase();this.children=[];this.style={};this.parentNode=null;this._text='';this._html='';this.id='';}
    set innerHTML(v){this._html=String(v);for(const m of this._html.matchAll(/id="(boot-[a-z])"/g)){const e=new El('button');e.id=m[1];byId[m[1]]=e;}}
    get innerHTML(){return this._html}
    set textContent(v){this._text=String(v)} get textContent(){return this._text}
    get innerText(){return this._text}
    setAttribute(){}
    appendChild(c){c.parentNode=this;this.children.push(c);if(c.id)byId[c.id]=c;return c}
    removeChild(c){this.children=this.children.filter(x=>x!==c);if(c.id&&byId[c.id]===c)delete byId[c.id];c.parentNode=null;return c}
    querySelector(){return null}
    getClientRects(){return[{}]}
  }
  const root=new El('div');root.id='root';byId.root=root;
  const body=new El('body');
  const store={...(opts.store||{})};
  let mutationCb=null,reloads=0;
  const ctx={
    console,JSON,Math,String,Error,Promise,
    Date:Object.assign(function(){return new Date(now)},{now:()=>now}),
    document:{body,hidden:false,getElementById:id=>byId[id]||null,createElement:tag=>new El(tag),
      addEventListener:(n,f)=>{listeners[n]=f}},
    location:{href:'https://staging.example/portal/apply',origin:'https://staging.example',pathname:'/portal/apply',
      reload(){reloads++}},
    navigator:{userAgent:'test',clipboard:{writeText:()=>Promise.resolve()}},
    sessionStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}},
    MutationObserver:class{constructor(cb){mutationCb=cb}observe(){}disconnect(){mutationCb=null}},
    setTimeout:(f,ms)=>{const id=++timerId;timers.set(id,{at:now+ms,f});return id},
    clearTimeout:id=>timers.delete(id),
    setInterval:(f,ms)=>{const id=++timerId;intervals.set(id,{at:now+ms,ms,f});return id},
    clearInterval:id=>intervals.delete(id),
    getSelection:()=>({removeAllRanges(){},addRange(){}}),
  };
  ctx.window=ctx;ctx.self=ctx;
  ctx.addEventListener=(n,f)=>{listeners[n]=f};
  for(const n of['CFG','Ico','Art','Supa','Theme','Mock'])ctx[n]={};
  ctx.Core={start:opts.coreStart||(()=>{})};
  vm.createContext(ctx);vm.runInContext(src,ctx);
  function advance(ms){
    const end=now+ms;
    for(;;){
      let next=null;
      for(const[id,x]of timers)if(x.at<=end&&(!next||x.at<next.at))next={id,...x,kind:'t'};
      for(const[id,x]of intervals)if(x.at<=end&&(!next||x.at<next.at))next={id,...x,kind:'i'};
      if(!next)break;
      now=next.at;
      if(next.kind==='t'){timers.delete(next.id);next.f()}
      else{const x=intervals.get(next.id);if(x){x.at=now+x.ms;next.f()}}
    }
    now=end;
  }
  function render(text){
    const d=new El('div');d.textContent=text;root.children=[d];root.textContent=text;
    if(mutationCb)mutationCb();
  }
  return{ctx,root,byId,store,advance,render,listeners,panel:()=>byId['boot-panel']||null,reloads:()=>reloads};
}
const PAGE='Create your store Step 1 of 4 Your store Continue';

t('slow route rendering at 3s never sees the panel (old 2.5s/6s checks)',()=>{
  const h=harness();h.ctx.Boot.start();h.advance(3000);h.render(PAGE);h.advance(10000);
  assert.equal(h.panel(),null,'no panel over drawn page')});
t('auth/setup text without main/section selectors counts as drawn',()=>{
  const h=harness();h.ctx.Boot.start();h.render('Create your account Let’s get started Continue');h.advance(15000);
  assert.equal(h.panel(),null)});
t('panel after grace auto-dismisses when content later draws',()=>{
  const h=harness();h.ctx.Boot.start();h.advance(9100);
  assert(h.panel(),'panel shown for blank page after grace');
  assert.match(h.panel().innerHTML,/Still loading Everneed/);
  h.render(PAGE);
  assert.equal(h.panel(),null,'panel removed on render, no reload needed')});
t('error before render does not stick once the page draws',()=>{
  const h=harness();h.ctx.Boot.start();
  h.listeners.error({target:h.ctx,message:'boom',filename:'/x.js',lineno:1});
  h.advance(1000);h.render(PAGE);h.advance(15000);
  assert.equal(h.panel(),null)});
t('keep waiting dismisses and suppresses, then rechecks if still blank',()=>{
  const h=harness();h.ctx.Boot.start();h.advance(9100);assert(h.panel());
  h.byId['boot-w'].onclick();assert.equal(h.panel(),null,'dismissed');
  h.advance(10000);assert.equal(h.panel(),null,'suppressed');
  h.advance(11000);assert(h.panel(),'reappears only if still blank after suppression');
  h.render(PAGE);assert.equal(h.panel(),null)});
t('panel reload is bounded at 3 per page',()=>{
  const store={en_boot_reloads:JSON.stringify({path:'/portal/apply',count:2,at:1000000})};
  const h=harness({store});h.ctx.Boot.start();h.advance(9100);assert(h.panel());
  assert(h.byId['boot-r'],'reload offered below cap');
  h.byId['boot-r'].onclick();assert.equal(h.reloads(),1);
  assert.equal(JSON.parse(store.en_boot_reloads).count,3,'count persisted');
  const capped=harness({store});capped.ctx.Boot.start();capped.advance(9100);
  assert(capped.panel(),'diagnostic still available at cap');
  assert.equal(capped.byId['boot-r'],undefined,'no reload button at cap — no loop');
  assert.match(capped.panel().innerHTML,/already been tried 3 times/)});
t('settling resets the reload count for the page',()=>{
  const store={en_boot_reloads:JSON.stringify({path:'/portal/apply',count:3,at:1000000})};
  const h=harness({store});h.ctx.Boot.start();h.render(PAGE);h.advance(1000);
  assert.equal(JSON.parse(store.en_boot_reloads).count,0)});
t('lone spinner/short text is not drawn',()=>{
  const h=harness();h.ctx.Boot.start();h.render('…');h.advance(9100);
  assert(h.panel(),'blank-ish page still diagnosed after grace')});
console.log(pass+' passed'+(fail?', '+fail+' failed':''));
