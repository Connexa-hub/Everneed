// Tests for the seller app shell v9 frame (web/assets/js/seller-v9.js). Run from the repository root: node tools/web-seller-tests/seller-v9.js
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');let pass=0,fail=0;
const t=(n,f)=>{try{f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const ctx={document:{addEventListener(){},querySelector:()=>null}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../../web/assets/js/seller-v9.js'),'utf8'),ctx);
const V=ctx.SellerV9;
t('tab bar: Home, Orders, floating plus, Products, Messages, pull tab; current tab marked',()=>{
  const h=V.tabBar('orders');
  assert(h.includes('href="/portal"')&&h.includes('href="/portal/orders" aria-current="page"')&&h.includes('href="/portal/products"')&&h.includes('href="/inbox"'));
  assert(h.includes('sv9-plus')&&h.includes('data-act="sv9-fan"')&&h.includes('data-act="ds-amenu"')&&h.includes('sv9-pull'));
  assert.equal((h.match(/aria-current="page"/g)||[]).length,1)});
t('Messages is current for the inbox',()=>{assert(V.tabBar('msg').includes('href="/inbox" aria-current="page"'))});
t('quick actions only link to real seller routes (no dead links)',()=>{
  const h=V.tabBar('home');['/portal/product/new','/portal/earnings','/portal/settings'].forEach(r=>assert(h.includes('href="'+r+'"'),r))});
t('More list reaches every portal section',()=>{
  const l=V.MORE.map(r=>r[1]);['/portal','/portal/orders','/portal/products','/portal/product/new','/inbox','/portal/earnings','/portal/notifications','/portal/settings','/portal/plan','/portal/verification','/portal/appearance','/me'].forEach(r=>assert(l.includes(r),r))});
t('icon names used by the menu and switcher resolve (old and new names), unknown falls back',()=>{
  ['home','orders','receipt','products','box','messages','chat','wallet','bell','store','crown','shield','moon','account','user','gear','bag'].forEach(n=>assert(V.icon(n).includes('sv9-ic'),n));
  assert(V.icon('nope').includes('ic-more'))});
t('icons are decorative (aria-hidden) and use currentColor',()=>{assert(V.icon('home').includes('aria-hidden="true"')&&V.icon('home').includes('currentColor'))});
t('thin shopper icons + quick sale fan (2026-12-26 target)',()=>{assert(V.icon('home').includes('stroke-width="1.7"'));assert(V.tabBar('home').includes('data-act="ds-quick"'));assert(V.tabBar('home').includes('Quick sale'))});
console.log(pass+' passed, '+fail+' failed');
