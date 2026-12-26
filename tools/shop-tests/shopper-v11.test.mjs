// Shopper v11 thin tabs (js/shopper-v11.js): one icon per tab key, a fallback for unknown keys, and the rule that tab/badge
// animations play only when the active tab or the cart count changes. Offline. Run: node tools/shop-tests/shopper-v11.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const ctx={console,Object};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/shopper-v11.js','utf8'),ctx);
const V=ctx.ShopperV11;
const TABS=['home','shop','cart','me','set'];
await t('every tab key the shopper app uses has its own icon',()=>{for(const k of TABS){assert.ok(V.keys.includes(k),k);assert.match(V.icon(k),new RegExp('class="v11-ico v11-'+k+'"'))}});
await t('each tab icon is a thin outline with its own semantic part',()=>{
  const part={home:'v11-door',shop:'v11-awning',cart:'v11-wheel',me:'v11-smile',set:'v11-knob1'};
  for(const k of TABS){const s=V.icon(k);assert.match(s,/stroke-width="1\.7"/);assert.match(s,/fill="none"/);assert.ok(s.includes(part[k]),k+' lacks '+part[k])}
  assert.equal(new Set(TABS.map(V.icon)).size,TABS.length)});
await t('an unknown key falls back to the home icon, never an empty svg',()=>{const s=V.icon('nope');assert.ok(s.includes('v11-door'));assert.ok(s.startsWith('<svg'));assert.ok(s.includes('v11-nope'))});
await t('icons are decorative: hidden from assistive tech',()=>{for(const k of TABS)assert.match(V.icon(k),/aria-hidden="true"/)});
await t('first render of a tab plays its animation; the same tab re-rendered does not',()=>{
  assert.equal(V.flags(null,'home',null,0).go,true);assert.equal(V.flags('home','home',0,0).go,false)});
await t('switching tab plays it once; a view with no tab highlighted plays nothing',()=>{
  assert.equal(V.flags('home','shop',0,0).go,true);assert.equal(V.flags('shop',null,0,0).go,false)});
await t('badge pops only when the cart count changes, not on first paint or on a re-render',()=>{
  assert.equal(V.flags(null,'home',null,3).pop,false);assert.equal(V.flags('home','home',3,3).pop,false);
  assert.equal(V.flags('home','home',3,4).pop,true);assert.equal(V.flags('home','home',0,1).pop,true);assert.equal(V.flags('home','home',2,0).pop,true)});
console.log(`${pass} passed, ${fail} failed`);
