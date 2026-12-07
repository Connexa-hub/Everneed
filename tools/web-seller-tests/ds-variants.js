// Tests for the seller variant manager (ds-variants.js, WEB-S25). Run from the repository root: node tools/web-seller-tests/ds-variants.js
// Stubbed Supabase only: these prove the screen's rules and exact writes, not a signed-in run on staging.
const {make,J,vm}=require('./harness');const assert=require('assert');let pass=0,fail=0;
const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const tick=()=>new Promise(r=>setTimeout(r,10));
const VR=(id,o)=>Object.assign({id,product_id:'p1',store_id:'s1',sku:null,option_values:{Size:id},price:5000,compare_at_price:null,sale_price:null,stock:10,track_stock:true,allow_backorder:false,low_stock_threshold:5,active:true,position:1},o||{});
function setup(o){
  o=o||{};const x=make({});const writes=[];let sheet=null;
  const D={row:r=>'ROW['+r.title+'|'+r.sub+'|'+(r.end||'')+'|'+r.act+':'+r.id+']',chip:l=>'CHIP '+l,empty:r=>'EMPTY '+r.title,banner:(k,t,tx)=>'BANNER '+t+' '+(tx||''),gate:g=>'GATE '+g.title,icon:()=>'',
    confirm:()=>Promise.resolve(o.confirm!==false),sheet:s=>{
      const f={};const mk=(id,v,extra)=>Object.assign({id,value:v==null?'':String(v),attrs:{},getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v},classList:{toggle(){}},focus(){},textContent:'',innerHTML:''},extra||{});
      let h;const body={listeners:[],addEventListener(e,fn){if(e==='click')this.listeners.push(fn)},querySelector(sel){return f[sel]||null},querySelectorAll(){return []}};
      sheet={title:s.title,html:s.html,f,body,mk,closed:false,close(){this.closed=true},
        click(btn){const b=Object.assign({},btn);body.listeners.forEach(fn=>fn({target:{closest:()=>b}}))}};return sheet}};
  x.ctx.window=x.ctx;x.ctx.DS=D;x.ctx.Core.V.portal=p=>Promise.resolve({html:'plain:'+p[0]});x.ctx.Core.go=()=>{};
  x.ctx.Core.esc=s=>String(s==null?'':s);
  x.ctx.document={getElementById:()=>null,addEventListener(){},querySelector:()=>null};
  if(o.access)x.ctx.EVAccess={load:()=>Promise.resolve(),gate:g=>o.access[g]===undefined?true:o.access[g],why:()=>'Your role cannot do this.'};
  x.ctx.Supa.get=q=>q.startsWith('products?')?Promise.resolve(o.product===null?[]:[{id:'p1',name:'Tee',price:5000,store_id:'s1'}]):Promise.resolve(o.rows||[]);
  x.ctx.Supa.rpc=(f,a)=>{writes.push('RPC '+f+' '+JSON.stringify(a));if(f==='seller_product_capabilities')return o.caps?Promise.resolve(o.caps):Promise.reject(new Error('x'));
    if(f==='seller_adjust_variant_stock')return o.rpcFail?Promise.reject(new Error('This adjustment would make stock negative.')):Promise.resolve(VR('M',{stock:10+a.p_quantity}));return Promise.resolve(null)};
  x.ctx.Supa.insert=(tb,b)=>{writes.push('INSERT '+tb+' '+JSON.stringify(b));return o.writeFail?Promise.reject(new Error('duplicate key value violates unique constraint "product_variants_store_sku_key"')):Promise.resolve([Object.assign({id:'new1',active:true},b)])};
  x.ctx.Supa.patch=(tb,id,b)=>{writes.push('PATCH '+tb+' '+id+' '+JSON.stringify(b));return o.writeFail?Promise.reject(new Error('boom')):Promise.resolve([Object.assign(VR(id),b)])};
  vm.runInContext(J('ds-variants.js'),x.ctx);return Object.assign(x,{writes,sheet:()=>sheet});
}
const open=async x=>{const r=await x.ctx.Core.V.portal(['variants','p1']);r.after&&r.after();return r};
function fill(sh,v){const m=sh.mk;const set=(k,val)=>{sh.f[k]=m(k,val)};
  ['0','1','2'].forEach(i=>{sh.f['[data-on="'+i+'"]']=m('on'+i,(v.on||[])[i]);sh.f['[data-ov="'+i+'"]']=m('ov'+i,(v.ov||[])[i])});
  set('#dvsku',v.sku);set('#dvprice',v.price);set('#dvcmp',v.cmp);set('#dvsale',v.sale);set('#dvlow',v.low==null?5:v.low);set('#dvstock',v.stock);set('#dverr','');
  sh.f['#dvtrack']=m('dvtrack',null,{attrs:{'aria-pressed':v.track===false?'false':'true'}});sh.f['#dvback']=m('dvback',null,{attrs:{'aria-pressed':'false'}});if(v.stock===undefined)delete sh.f['#dvstock'];}
(async()=>{
 await t('other portal pages are untouched',async()=>{const x=setup();assert.equal((await x.ctx.Core.V.portal(['orders'])).html,'plain:orders')});
 await t('lists the real rows: archived apart, low and sold out marked, price and stock shown',async()=>{
   const x=setup({rows:[VR('S',{stock:3}),VR('M',{stock:0}),VR('L',{active:false})]});const r=await open(x);
   assert(r.html.includes('ROW[S|₦5,000 · 3 in stock|CHIP Low'));assert(/ROW\[M\|[^|]*Sold out\|CHIP Sold out/.test(r.html));assert(r.html.includes('Archived'));assert(r.html.includes('Shoppers must choose a variant'))});
 await t('no variants: honest empty state; a missing product is a message, not a blank page',async()=>{
   let r=await open(setup());assert(r.html.includes('EMPTY No variants yet'));assert(!r.html.includes('Shoppers must choose'));
   r=await open(setup({product:null}));assert(r.html.includes('BANNER Product not found'))});
 await t('plan without variants shows the gate and no controls; a failed capability call does not block',async()=>{
   let r=await open(setup({caps:{product_variants_enabled:false}}));assert(r.html.includes('GATE Variants are not part')&&!r.html.includes('dv-add'));
   r=await open(setup());assert(r.html.includes('dv-add')||r.html.includes('EMPTY'))});
 await t('add: needs an option, a valid price and a lower sale price; duplicates are refused before any write',async()=>{
   const x=setup({rows:[VR('M')]});await open(x);x.ctx.Core.A['dv-add']();const sh=x.sheet();
   const save=()=>sh.click({getAttribute:k=>k==='data-x'?'save':null,id:''});
   fill(sh,{price:'5000',stock:'5'});save();assert(/at least one option/.test(sh.f['#dverr'].textContent));
   fill(sh,{on:['Size'],ov:['M'],price:'5000',stock:'5'});save();assert(/already exists/.test(sh.f['#dverr'].textContent));
   fill(sh,{on:['Size'],ov:['L'],price:'abc',stock:'5'});save();assert(/price as a number/.test(sh.f['#dverr'].textContent));
   fill(sh,{on:['Size'],ov:['L'],price:'5000',sale:'5000',stock:'5'});save();assert(/lower than the price/.test(sh.f['#dverr'].textContent));
   fill(sh,{on:['Size'],ov:['L'],price:'5000',cmp:'4000',stock:'5'});save();assert(/at least the price/.test(sh.f['#dverr'].textContent));
   assert.equal(x.writes.filter(w=>/INSERT|PATCH/.test(w)).length,0)});
 await t('add: inserts product_id and the form values, never store_id; success is shown only after the server returns the row',async()=>{
   const x=setup();await open(x);x.ctx.Core.A['dv-add']();const sh=x.sheet();fill(sh,{on:['Size','Colour'],ov:['M','Red'],sku:'TEE-M-R',price:'4500',cmp:'6000',sale:'4000',stock:'12'});
   sh.click({getAttribute:k=>k==='data-x'?'save':null,id:''});await tick();
   const w=x.writes.find(z=>z.startsWith('INSERT'));assert(w&&w.startsWith('INSERT product_variants'));const b=JSON.parse(w.slice(w.indexOf('{')));
   assert.equal(b.product_id,'p1');assert(!('store_id' in b));assert.deepEqual(b.option_values,{Size:'M',Colour:'Red'});assert.equal(b.price,4500);assert.equal(b.sale_price,4000);assert.equal(b.stock,12);assert.equal(b.sku,'TEE-M-R');assert(sh.closed);
   assert(x.calls.some(c=>/TOAST Variant added/.test(c)))});
 await t('add: a server refusal (duplicate SKU) is shown in the sheet, which stays open; nothing is announced as saved',async()=>{
   const x=setup({writeFail:true});await open(x);x.ctx.Core.A['dv-add']();const sh=x.sheet();fill(sh,{on:['Size'],ov:['M'],sku:'A',price:'1000',stock:'1'});
   sh.click({getAttribute:k=>k==='data-x'?'save':null,id:''});await tick();
   assert(!sh.closed);assert(/SKU is already used/.test(sh.f['#dverr'].textContent));assert(!x.calls.some(c=>/TOAST Variant added/.test(c)))});
 await t('edit: the update never carries stock (stock changes go through the RPC)',async()=>{
   const x=setup({rows:[VR('M')]});await open(x);x.ctx.Core.A['dv-edit']({getAttribute:()=>'M'});const sh=x.sheet();
   fill(sh,{on:['Size'],ov:['M'],price:'5500',stock:undefined});sh.click({getAttribute:k=>k==='data-x'?'save':null,id:''});await tick();
   const w=x.writes.find(z=>z.startsWith('PATCH'));const b=JSON.parse(w.slice(w.indexOf('{')));assert(!('stock' in b));assert.equal(b.price,5500);assert(sh.closed)});
 await t('stock change: calls seller_adjust_variant_stock with a signed amount and a reason, never a direct write; a refusal is shown',async()=>{
   let x=setup({rows:[VR('M')]});await open(x);x.ctx.Core.A['dv-edit']({getAttribute:()=>'M'});let sh=x.sheet();sh.click({getAttribute:k=>k==='data-x'?'stock':null,id:''});sh=x.sheet();
   sh.f['#dvd']=sh.mk('dvd','-3');sh.f['#dverr']=sh.mk('dverr','');sh.click({getAttribute:k=>k==='data-x'?'go':null,id:''});await tick();
   assert(x.writes.some(w=>/RPC seller_adjust_variant_stock/.test(w)&&/"p_quantity":-3/.test(w)&&/"p_reason":"Restock"/.test(w)));assert(!x.writes.some(w=>/^PATCH/.test(w)));
   x=setup({rows:[VR('M')],rpcFail:true});await open(x);x.ctx.Core.A['dv-edit']({getAttribute:()=>'M'});sh=x.sheet();sh.click({getAttribute:k=>k==='data-x'?'stock':null,id:''});sh=x.sheet();
   sh.f['#dvd']=sh.mk('dvd','-3');sh.f['#dverr']=sh.mk('dverr','');sh.click({getAttribute:k=>k==='data-x'?'go':null,id:''});await tick();assert(/negative/.test(sh.f['#dverr'].textContent)&&!sh.closed)});
 await t('stock change refuses zero, text and an amount that would go below zero before calling the server',async()=>{
   const x=setup({rows:[VR('M',{stock:2})]});await open(x);x.ctx.Core.A['dv-edit']({getAttribute:()=>'M'});let sh=x.sheet();sh.click({getAttribute:k=>k==='data-x'?'stock':null,id:''});sh=x.sheet();sh.f['#dverr']=sh.mk('dverr','');
   for(const v of['0','abc','-5']){sh.f['#dvd']=sh.mk('dvd',v);sh.click({getAttribute:k=>k==='data-x'?'go':null,id:''});assert(sh.f['#dverr'].textContent,v)}
   assert(!x.writes.some(w=>/seller_adjust/.test(w)))});
 await t('archive and restore: only active is patched; there is no delete call; a refusal is reported',async()=>{
   const x=setup({rows:[VR('M')]});await open(x);x.ctx.Core.A['dv-edit']({getAttribute:()=>'M'});const sh=x.sheet();sh.click({getAttribute:k=>k==='data-x'?'arch':null,id:''});await tick();
   assert(x.writes.some(w=>w==='PATCH product_variants M {"active":false}'));assert(!('del' in x.ctx.Supa)&&!('delete' in x.ctx.Supa));
   const y=setup({rows:[VR('M')],writeFail:true});await open(y);y.ctx.Core.A['dv-edit']({getAttribute:()=>'M'});y.sheet().click({getAttribute:k=>k==='data-x'?'arch':null,id:''});await tick();assert(y.calls.some(c=>/TOAST E /.test(c)))});
 await t('access: a role without catalogue.edit sees the reason and cannot add or archive; without inventory.edit the stock button is disabled',async()=>{
   const x=setup({rows:[VR('M')],access:{'catalogue.edit':false}});const r=await open(x);assert(r.html.includes('Your role cannot do this.'));
   x.ctx.Core.A['dv-add']();assert(x.sheet()===null);assert(x.calls.some(c=>/TOAST E Your role/.test(c)));
   const y=setup({rows:[VR('M')],access:{'inventory.edit':false}});await open(y);y.ctx.Core.A['dv-edit']({getAttribute:()=>'M'});assert(/data-x="stock" disabled/.test(y.sheet().html))});
 await t('add: option names suggested from the other variants are skipped when left without a value',async()=>{
   const x=setup({rows:[VR('M',{option_values:{Colour:'Red',Size:'M'}})]});await open(x);x.ctx.Core.A['dv-add']();const sh=x.sheet();
   assert(/data-pre="Colour"/.test(sh.html)&&/data-pre="Size"/.test(sh.html));
   fill(sh,{on:['Colour','Size'],ov:['Blue',''],price:'1000',stock:'1'});sh.f['[data-on="1"]'].attrs['data-pre']='Size';
   sh.click({getAttribute:k=>k==='data-x'?'save':null,id:''});await tick();
   const w=x.writes.find(z=>z.startsWith('INSERT'));assert(w&&JSON.parse(w.slice(w.indexOf('{'))).option_values.Size===undefined)});
 console.log(pass+' passed, '+fail+' failed')})();
