// Vercel staging deployment (vercel.json + shared/config.js host selection). Offline.
// Run: node tools/shop-tests/vercel-staging.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const cfg=JSON.parse(fs.readFileSync('vercel.json','utf8'));
await t('vercel.json is valid JSON with one SPA rewrite to /index.html',()=>{
  assert.equal(cfg.rewrites.length,1);assert.equal(cfg.rewrites[0].destination,'/index.html')});
await t('rewrite covers app routes but excludes assets, auth confirm, icons and .well-known',()=>{
  const src=cfg.rewrites[0].source;assert(src.startsWith('/(')&&src.endsWith(')'),'path-to-regexp group');
  const re=new RegExp('^'+src+'$');
  for(const p of ['/','/shop','/sign-in','/seller/orders/42'])assert(re.test(p),'rewrites '+p);
  for(const p of ['/assets/js/app.js','/auth/confirm','/auth/confirm/','/favicon.svg','/og-image.svg','/.well-known/assetlinks.json'])
    assert(!re.test(p),'excludes '+p)});
await t('headers replicate web/_headers exactly',()=>{
  const want={};let cur=null;
  for(const line of fs.readFileSync('web/_headers','utf8').split('\n')){
    if(!line.trim())continue;
    if(!line.startsWith(' ')){cur=line.trim();want[cur]={}}
    else{const i=line.indexOf(':');want[cur][line.slice(0,i).trim()]=line.slice(i+1).trim()}}
  const map={'/(.*)':'/*','/index.html':'/index.html','/assets/(.*)':'/assets/*'};
  assert.equal(cfg.headers.length,Object.keys(want).length,'same rule count');
  for(const rule of cfg.headers){
    const key=map[rule.source];assert(key,'known source '+rule.source);
    const got={};for(const h of rule.headers)got[h.key]=h.value;
    assert.deepEqual(got,want[key],'headers for '+key)}});
const configSrc=fs.readFileSync('shared/config.js','utf8');
function envFor(host){
  const ctx={console,location:{hostname:host},document:{getElementById:()=>({}),body:null,addEventListener(){}}};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(configSrc,ctx);return ctx.CFG.env}
await t('staging hosts select staging, including the Vercel staging project',()=>{
  for(const h of ['staging.connexahub.dpdns.org','web-portal.everneed.pages.dev','localhost','127.0.0.1',
    'everneed-staging.vercel.app','everneed-staging-git-web-portal-team.vercel.app','everneed-staging-abc123-team.vercel.app'])
    assert.equal(envFor(h),'staging',h)});
await t('production and unknown hosts stay live',()=>{
  for(const h of ['everneed.pages.dev','connexahub.dpdns.org','everneed.connexahub.dpdns.org',
    'everneed.vercel.app','unknown.vercel.app','everneed-stagingx.vercel.app','fakeeverneed-staging.vercel.app',
    'everneed-staging.evil.example','staging.evil.example',''])
    assert.equal(envFor(h),'live',h||'(empty)')});
await t('unversioned assets revalidate so staging cannot pin stale JS',()=>{
  const rule=cfg.headers.find(r=>r.source==='/assets/(.*)');
  assert.equal(rule.headers.find(h=>h.key==='Cache-Control').value,'no-cache');
  assert(fs.readFileSync('web/_headers','utf8').includes('/assets/*\n  Cache-Control: no-cache'))});
console.log(pass+' passed'+(fail?', '+fail+' failed':''));
