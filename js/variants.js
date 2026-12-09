/* Buyer product variants (lazy-loaded; read-only, never writes).
   Active product_variants rows are adapted onto the product fields the shopper UI already understands (sizes, stocks, axes),
   so option chips, the cart key (productId~label), edit, quantity limits and sold-out chips keep working. Per-option prices and
   ids ride along (vbase, vold, vid) so totals and the checkout payload use the selected variant. */
window.Variants=(function(){
  var COLS="id,product_id,sku,option_values,price,sale_price,sale_starts_at,sale_ends_at,stock,track_stock,allow_backorder";
  var built={},asked={},wait=null;
  var clean=function(v){return String(v==null?"":v).replace(/[~|]/g," ").replace(/\s+/g," ").trim()};
  var rank=function(k){k=String(k).toLowerCase();return/colou?r/.test(k)?0:/size/.test(k)?2:1};
  function axesOf(list){var seen={};list.forEach(function(v){Object.keys(v.option_values||{}).forEach(function(k){seen[k]=1})});return Object.keys(seen).sort(function(a,b){return rank(a)-rank(b)||(a<b?-1:a>b?1:0)})}
  /* Same rule as the server (checkout-pricing.ts effectiveUnitPrice): the sale price applies inside its window. */
  function eff(v,now){var p=Number(v.price),sp=v.sale_price==null?null:Number(v.sale_price);
    if(sp!=null&&isFinite(sp)){var a=v.sale_starts_at?Date.parse(v.sale_starts_at):null,b=v.sale_ends_at?Date.parse(v.sale_ends_at):null;if((a==null||(isFinite(a)&&a<=now))&&(b==null||(isFinite(b)&&b>now)))return{price:sp,was:p}}
    return{price:p,was:0}}
  function build(list,now){
    var axes=axesOf(list),used={},o={axes:axes,labels:[],vid:{},vbase:{},vold:{},stocks:{},min:Infinity,allOut:true};
    list.slice().sort(function(a,b){return String(a.sku||a.id)<String(b.sku||b.id)?-1:1}).forEach(function(v,i){
      var ov=v.option_values||{},l=axes.map(function(k){return clean(ov[k])}).filter(Boolean).join("-")||clean(v.sku)||"Option "+(i+1),n=l,j=2;
      while(used[n]){n=l+" ("+(clean(v.sku)||j)+")";j++}l=n;used[l]=1;
      var e=eff(v,now),tracked=!!v.track_stock&&v.stock!=null&&!v.allow_backorder;
      o.labels.push(l);o.vid[l]=v.id;o.vbase[l]=e.price;o.vold[l]=e.was;if(e.price<o.min)o.min=e.price;
      if(tracked){o.stocks[l]=Number(v.stock);if(Number(v.stock)>0)o.allOut=false}else o.allOut=false});
    if(!isFinite(o.min))o.min=0;return o}
  function applyTo(p){var b=built[p.id];if(!b)return;
    p.sizes=b.labels.slice();p.axes=b.axes.slice();p.stocks=b.stocks;p.vid=b.vid;p.vbase=b.vbase;p.vold=b.vold;p.vloaded=true;p.price=b.min;p.old=0;p.stock=b.allOut?0:null}
  function apply(){if(!window.S)return;S.products().forEach(applyTo)}
  /* Load variants for these product ids (once each). Resolves true when something new was applied. */
  /* Resolves true when something new was applied, false when nothing changed (including a SUCCESSFUL empty answer: a
     legacy product without variants). REJECTS when the lookup failed, so checkout can stop instead of guessing.
     asked[id] holds the in-flight request, so a second caller waits for it instead of seeing "already asked" and moving on. */
  function ensure(ids){
    ids=(ids||[]).filter(function(id,i,a){return id&&a.indexOf(id)===i});
    if(!window.Supa||!Supa.on())return Promise.resolve(false);
    var need=ids.filter(function(id){return!asked[id]}),waits=ids.filter(function(id){return asked[id]&&asked[id].then}).map(function(id){return asked[id]}),p;
    if(need.length){
      var q="/rest/v1/product_variants?select="+COLS+"&active=eq.true&product_id=in.("+need.map(encodeURIComponent).join(",")+")";
      p=Supa.q(q,"GET",true).then(function(rows){var by={};(rows||[]).forEach(function(r){(by[r.product_id]=by[r.product_id]||[]).push(r)});
        need.forEach(function(id){built[id]=by[id]?build(by[id],Date.now()):null});apply();return need.some(function(id){return!!built[id]})},
        function(e){need.forEach(function(id){if(asked[id]===p)delete asked[id]});if(window.A&&A.netErr)A.netErr(e);throw e});
      need.forEach(function(id){asked[id]=p});waits.push(p)}
    return Promise.all(waits).then(function(r){return r.some(Boolean)})}
  /* Product page: show the selected option's price (or "From" the lowest while none is chosen). */
  function paint(){var c=A.cur();if(c[0]!=="p")return;var p=A.byId(c[1]);if(!p||!p.vbase)return;var el=document.querySelector(".pd .pr");if(!el)return;
    var l=window.Shop?Shop.size(p.id):"",hit=l&&p.vbase[l]!=null,vals=Object.keys(p.vbase).map(function(k){return p.vbase[k]}),varies=vals.some(function(x){return x!==vals[0]});
    if(hit){var b=p.vbase[l],w=p.vold[l];el.innerHTML=A.fmt(Ctx.conv(b))+(w>b?" <s>"+A.fmt(Ctx.conv(w))+"</s>":"")}
    else el.innerHTML=(varies?"From ":"")+A.fmt(p.price)}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('[data-act="oc"],[data-act="os"],[data-act="ov"]');if(a)setTimeout(paint,0)});
  return{ensure:ensure,apply:apply,paint:paint,has:function(id){return!!built[id]},loaded:function(id){return!!asked[id]},_build:build,_eff:eff};
})();
