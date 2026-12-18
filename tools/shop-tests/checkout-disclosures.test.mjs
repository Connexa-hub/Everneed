// Review sheet discloses the seller per item, that the total includes delivery, and where refund rules live. Offline. Run: node tools/shop-tests/checkout-disclosures.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const src=fs.readFileSync('js/app.js','utf8');
const grab=n=>{const i=src.indexOf('function '+n+'(');assert(i>=0,n+' exists');const j=src.indexOf('\nfunction ',i+5);return src.slice(i,j<0?undefined:j)};
function env(terms,stores){const ctx={S:{storeById:id=>stores[id]||null},esc:x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),ctx:()=>({terms})};
  vm.createContext(ctx);vm.runInContext(grab('sellerOf')+grab('payNote').replace(/\n$/,'')+';',ctx);return ctx}
await t('seller name comes from the store; unknown store shows nothing',()=>{const x=env('',{s1:{name:'Ada Crafts'}});assert.equal(x.sellerOf({store_id:'s1'}),'Ada Crafts');assert.equal(x.sellerOf({store_id:'zz'}),'');assert.equal(x.sellerOf({}),'')});
await t('payment note says the total includes delivery and mentions refund rules',()=>{const h=env('',{}).payNote();assert(/including delivery, is the full amount/.test(h));assert(/Refund and dispute rules are in the Terms/.test(h));assert(!/<a /.test(h),'no link when no Terms url is configured')});
await t('Terms link appears only when the country config has one, and is escaped',()=>{const h=env('https://x.test/terms?a=1&b="2',{}).payNote();assert(/<a href="https:\/\/x\.test\/terms\?a=1&amp;b=&quot;2"/.test(h))});
await t('Review sheet calls payNote right after Total and itemsHtml shows Sold by',()=>{assert(src.includes("<b>Total</b><b>'+fmt(t.total)+'</b></div>'+payNote()+'<form data-form=\"order\""));assert(src.includes('" · Sold by "'))});
console.log(pass+' passed');
