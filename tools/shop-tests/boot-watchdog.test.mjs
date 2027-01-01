// Boot (web/assets/js/boot.js): no diagnostics/reload overlay ever reaches users;
// failures are console-only. Run: node tools/shop-tests/boot-watchdog.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message);process.exitCode=1}};
const src=fs.readFileSync('web/assets/js/boot.js','utf8');
function harness(opts={}){
  const listeners={},logs=[];let domTouched=0,reloads=0,starts=0;
  const ctx={console:{warn:(...a)=>logs.push(a.join(' '))},String,Error,
    document:{body:{appendChild(){domTouched++}},createElement(){domTouched++;return{}},getElementById(){domTouched++;return null}},
    location:{reload(){reloads++}}};
  ctx.window=ctx;ctx.addEventListener=(n,f)=>{listeners[n]=f};
  if(!opts.noCore)ctx.Core={start:opts.coreStart||(()=>{starts++})};
  vm.createContext(ctx);vm.runInContext(src,ctx);
  return{ctx,listeners,logs,dom:()=>domTouched,reloads:()=>reloads,starts:()=>starts};
}
t('source has no panel, DOM writes, reload or copy-details UI',()=>{
  assert.ok(!/boot-panel|createElement|innerHTML|appendChild|location\.reload|Copy details|diagnostics/i.test(src))});
t('Boot.start starts Core once, touches no DOM',()=>{
  const h=harness();h.ctx.Boot.start();h.ctx.Boot.start();
  assert.equal(h.starts(),1);assert.equal(h.dom(),0);assert.equal(h.reloads(),0)});
t('missing Core logs to console only, no overlay',()=>{
  const h=harness({noCore:true});h.ctx.Boot.start();
  assert.match(h.logs.join(' '),/Core did not load/);assert.equal(h.dom(),0);assert.equal(h.reloads(),0)});
t('script/load/promise errors are console-only',()=>{
  const h=harness();h.ctx.Boot.start();
  h.listeners.error({target:h.ctx,message:'boom',lineno:3});
  h.listeners.error({target:{tagName:'SCRIPT',src:'/x.js'}});
  h.listeners.unhandledrejection({reason:new Error('nope')});
  assert.equal(h.logs.length,3);assert.equal(h.dom(),0);assert.equal(h.reloads(),0)});
t('Core.start throwing is caught and logged, no overlay',()=>{
  const h=harness({coreStart:()=>{throw new Error('start fail')}});h.ctx.Boot.start();
  assert.match(h.logs.join(' '),/start fail/);assert.equal(h.dom(),0)});
t('budget stays 225',()=>{
  assert.equal(JSON.parse(fs.readFileSync('tools/qa/budget.json','utf8')).eagerGzipKB,225)});
console.log(pass+' passed, '+fail+' failed');
