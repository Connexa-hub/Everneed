/* Seller variant manager (WEB-S25). Loaded on demand by ds-lazy.js for /portal/variants/<product id>.
   Writes go straight to `product_variants` (owner RLS + the product_variant_guard trigger; see docs/WORKFLOW/SELLER_VARIANT_WRITE_PATH_AUDIT.md):
   - create: insert (store_id is set by the server from the product)
   - edit: update of options, SKU, prices and flags. Stock on an existing variant is NEVER written directly: it goes through
     seller_adjust_variant_stock as a change with a reason, so a sale made while the screen is open is not overwritten.
   - archive / restore: active=false / true. This screen never deletes a row (the reserved-order delete guard is not on staging yet).
   Plan flag product_variants_enabled and the access gates (catalogue.edit, inventory.edit) disable the controls with a reason.
   Nothing here is mocked: every row is a real row, every save is confirmed by the server before the screen changes. */
(function(){
  var C=window.Core,D=window.DS,esc=C.esc,V=C.V,A=C.A,old=V.portal,MAX=60,NOPT=3;
  if(!D||!old)return;
  var S=null;
  var REASONS=["Restock","Stock count","Damaged","Returned","Other"];

  function unwrap(r){return Array.isArray(r)?r[0]:r}
  function num(v){v=String(v==null?"":v).trim();if(v==="")return null;if(!/^\d+(\.\d{1,2})?$/.test(v))return NaN;return Number(v)}
  function money(n){return C.money?C.money(n):"₦"+Number(n).toLocaleString()}
  function optText(v){var o=v&&v.option_values||{},k=Object.keys(o);return k.length?k.map(function(x){return o[x]}).join(" / "):"Default"}
  function optKey(o){var k=Object.keys(o||{}).sort();return k.map(function(x){return String(x).trim().toLowerCase()+"="+String(o[x]).trim().toLowerCase()}).join("|")}
  function canEdit(){return!(window.EVAccess&&EVAccess.gate("catalogue.edit",true)===false)}
  function canStock(){return!(window.EVAccess&&EVAccess.gate("inventory.edit",true)===false)}
  function why(){return window.EVAccess&&EVAccess.why?EVAccess.why():"Your role cannot do this."}
  function active(){return S.rows.filter(function(r){return r.active})}
  function errText(e){
    var m=String(e&&e.message||e||"");
    if(/product_variants_store_sku_key|duplicate key.*sku/i.test(m))return"That SKU is already used by another variant in your store.";
    if(/barcode/i.test(m)&&/duplicate/i.test(m))return"That barcode is already used in your store.";
    if(/cannot manage variants|row-level security|permission/i.test(m))return"You cannot manage variants for this store.";
    if(/negative/i.test(m))return"That would make stock negative.";
    return m&&m.length<160?m:"Could not save. Check your connection and try again.";
  }

  /* ---------- list ---------- */
  function rowOf(r){
    var bits=[];if(r.sku)bits.push("SKU "+r.sku);
    var on=r.sale_price!=null;bits.push(on?money(r.sale_price)+" (was "+money(r.price)+")":money(r.price));
    var chip="";
    if(!r.active)chip=D.chip("Archived","");
    else if(r.track_stock&&r.stock!=null){
      if(r.stock<=0&&!r.allow_backorder){bits.push("Sold out");chip=D.chip("Sold out","err")}
      else{bits.push(r.stock+" in stock");if(r.stock<=r.low_stock_threshold)chip=D.chip("Low","warn")}
    }else bits.push("Stock not counted");
    return D.row({icon:"layers",title:optText(r),sub:bits.join(" · "),end:chip,act:"dv-edit",id:r.id});
  }
  function listHtml(){
    var a=active(),z=S.rows.filter(function(r){return!r.active}),out="";
    if(!S.rows.length)return D.empty({icon:"layers",title:"No variants yet",text:"Add a variant for each size, colour or type that has its own price or stock. Shoppers will then choose one at checkout.",action:canEdit()?{label:"Add the first variant",act:"dv-add"}:null});
    out+='<div class="ds-rows">'+a.map(rowOf).join("")+"</div>";
    if(z.length)out+='<div class="ds-h"><h2>Archived</h2></div><div class="ds-rows">'+z.map(rowOf).join("")+"</div>";
    return out;
  }
  function paint(){var l=document.getElementById("dvl");if(l)l.innerHTML=listHtml();var b=document.getElementById("dvadd");if(b){b.disabled=!canEdit()||active().length>=MAX;b.title=canEdit()?(active().length>=MAX?"You can have up to "+MAX+" active variants.":""):why()}}
  function page(){
    var p=S.product,h='<a class="ds-back" href="/portal/product/'+esc(p.id)+'">'+D.icon("chevl",18)+"Back to the product</a>"
      +'<div class="sech"><h1 style="font-size:2.2rem">Variants</h1><button type="button" class="ds-btn s" id="dvadd" data-act="dv-add">'+D.icon("plus",18)+"Add variant</button></div>"
      +'<p class="lead">'+esc(p.name||"Product")+" · base price "+money(p.price)+"</p>";
    if(!canEdit())h+=D.banner("info","You can view variants, not change them",why());
    if(S.rows.some(function(r){return r.active}))h+=D.banner("info","Shoppers must choose a variant","While this product has an active variant, checkout asks for one. Archive every variant to sell the product without options.");
    return h+'<div id="dvl">'+listHtml()+"</div>";
  }

  /* ---------- add / edit sheet ---------- */
  function optRows(r){
    var o=(r&&r.option_values)||{},ks=Object.keys(o),names=ks.length?ks:(active()[0]?Object.keys(active()[0].option_values||{}):[]),h="";
    for(var i=0;i<NOPT;i++){
      var k=ks[i]!=null?ks[i]:(r?"":names[i]||""),val=ks[i]!=null?o[ks[i]]:"";
      h+='<div class="ds-fr"><label class="ds-fl">'+(i?"Option "+(i+1):"Option name")+'<input type="text" maxlength="30" data-on="'+i+'"'+(!r&&k?' data-pre="'+esc(k)+'"':"")+' value="'+esc(k)+'" placeholder="'+(["Colour","Size","Material"][i])+'"></label>'
        +'<label class="ds-fl">Value<input type="text" maxlength="40" data-ov="'+i+'" value="'+esc(val)+'" placeholder="'+(["Red","M","Cotton"][i])+'"></label></div>';
    }
    return h;
  }
  function field(label,id,val,o){o=o||{};return'<label class="ds-fl">'+label+'<input type="'+(o.t||"number")+'" id="'+id+'" '+(o.t==="text"?"maxlength=\"60\"":'min="0" step="'+(o.step||"any")+'" inputmode="'+(o.mode||"decimal")+'"')+' value="'+esc(val==null?"":val)+'"'+(o.dis?" disabled":"")+(o.ph?' placeholder="'+esc(o.ph)+'"':"")+"></label>"}
  function chipBtn(id,label,on){return'<button type="button" class="ds-chip'+(on?" on":"")+'" id="'+id+'" aria-pressed="'+(on?"true":"false")+'">'+label+"</button>"}
  function formHtml(r){
    var isNew=!r;
    return'<div class="ds-ch"><p class="ds-note" id="dverr" role="alert" style="color:var(--error,#b3261e)"></p>'
      +optRows(r)
      +field("SKU (optional)","dvsku",r&&r.sku||"",{t:"text"})
      +'<div class="ds-fr">'+field("Price (₦)","dvprice",r?r.price:"",{})+field("Compare-at (optional)","dvcmp",r&&r.compare_at_price!=null?r.compare_at_price:"",{})+"</div>"
      +field("Sale price (optional)","dvsale",r&&r.sale_price!=null?r.sale_price:"",{})
      +'<div class="ds-fr">'+chipBtn("dvtrack","Count stock",r?r.track_stock:true)+chipBtn("dvback","Allow orders when out of stock",r?r.allow_backorder:false)+"</div>"
      +'<div id="dvstockw">'+((isNew||(r.track_stock&&r.stock==null))?field(isNew?"Stock to start with":"Starting stock","dvstock",r&&r.stock!=null?r.stock:"",{step:"1",mode:"numeric"}):"")+"</div>"
      +field("Tell me when stock is at or below","dvlow",r?r.low_stock_threshold:5,{step:"1",mode:"numeric"})
      +(isNew?"":'<div class="ds-actions">'
        +'<button type="button" class="ds-btn o" data-x="stock"'+(r.track_stock&&canStock()?"":" disabled")+(canStock()?"":' title="'+esc(why())+'"')+">Change stock</button>"
        +'<button type="button" class="ds-btn o'+(r.active?" d":"")+'" data-x="arch">'+(r.active?"Archive":"Restore")+"</button></div>"
        +(r.track_stock?"":'<p class="ds-note">Turn on Count stock to change stock numbers.</p>'))
      +'<div class="ds-actions dv-act"><button type="button" class="ds-btn o" data-x="cancel">Cancel</button><button type="button" class="ds-btn" data-x="save">'+(isNew?"Add variant":"Save changes")+"</button></div>"
      +"</div>";
  }
  function readForm(b,r){
    var e=b.querySelector("#dverr"),opts={},i,bad=function(m,sel){e.textContent=m;var n=sel&&b.querySelector(sel);if(n)n.focus();return null};
    for(i=0;i<NOPT;i++){
      var k=(b.querySelector('[data-on="'+i+'"]').value||"").replace(/\s+/g," ").trim(),v=(b.querySelector('[data-ov="'+i+'"]').value||"").replace(/\s+/g," ").trim();
      if(!k&&!v)continue;
      /* a name filled in from the product's other variants, left without a value, is simply not used */
      if(k&&!v&&(b.querySelector('[data-on="'+i+'"]').getAttribute("data-pre")||"")===k)continue;
      if(!k||!v)return bad("Give each option both a name and a value.",'[data-'+(k?"ov":"on")+'="'+i+'"]');
      if(Object.keys(opts).some(function(x){return x.toLowerCase()===k.toLowerCase()}))return bad("Option names must be different.",'[data-on="'+i+'"]');
      opts[k]=v;
    }
    if(!Object.keys(opts).length)return bad("Add at least one option, for example Size and M.",'[data-on="0"]');
    var key=optKey(opts);
    if(S.rows.some(function(x){return x.active&&(!r||x.id!==r.id)&&optKey(x.option_values)===key}))return bad("An active variant with these options already exists.",'[data-ov="0"]');
    var price=num(b.querySelector("#dvprice").value);
    if(price==null||isNaN(price))return bad("Enter the price as a number, for example 4500.","#dvprice");
    var cmp=num(b.querySelector("#dvcmp").value),sale=num(b.querySelector("#dvsale").value);
    if(isNaN(cmp))return bad("Compare-at price must be a number.","#dvcmp");
    if(isNaN(sale))return bad("Sale price must be a number.","#dvsale");
    if(cmp!=null&&cmp<price)return bad("Compare-at price must be at least the price.","#dvcmp");
    if(sale!=null&&sale>=price)return bad("Sale price must be lower than the price.","#dvsale");
    var low=num(b.querySelector("#dvlow").value);if(low==null||isNaN(low)||low%1)return bad("Low-stock level must be a whole number, zero or more.","#dvlow");
    var track=b.querySelector("#dvtrack").getAttribute("aria-pressed")==="true",back=b.querySelector("#dvback").getAttribute("aria-pressed")==="true";
    var o={option_values:opts,sku:(b.querySelector("#dvsku").value||"").trim()||null,price:price,compare_at_price:cmp,sale_price:sale,track_stock:track,allow_backorder:back,low_stock_threshold:low};
    var st=b.querySelector("#dvstock");
    if(track&&st){var n=num(st.value);if(n==null||isNaN(n)||n%1)return bad("Stock must be a whole number, zero or more.","#dvstock");o.stock=n}
    if(!r&&!track)o.stock=null;
    return o;
  }
  function openForm(r){
    var sh=D.sheet({title:r?"Edit "+optText(r):"Add a variant",html:formHtml(r),snap:true}),b=sh.body;
    b.addEventListener("click",function(e){
      var t=e.target.closest("button");if(!t)return;
      if(t.id==="dvtrack"||t.id==="dvback"){var on=t.getAttribute("aria-pressed")!=="true";t.setAttribute("aria-pressed",on?"true":"false");t.classList.toggle("on",on);
        if(t.id==="dvtrack"){var w=b.querySelector("#dvstockw");if(on&&!b.querySelector("#dvstock")&&(!r||r.stock==null))w.innerHTML=field(r?"Starting stock":"Stock to start with","dvstock","",{step:"1",mode:"numeric"});if(!on)w.innerHTML=""}return}
      var x=t.getAttribute("data-x");if(!x)return;
      if(x==="cancel")return sh.close(null);
      if(x==="stock"){sh.close(null);return adjust(r)}
      if(x==="arch"){sh.close(null);return archive(r)}
      if(x==="save"){
        b.querySelector("#dverr").textContent="";
        var o=readForm(b,r);if(!o)return;
        if(!canEdit()){b.querySelector("#dverr").textContent=why();return}
        if(!r&&active().length>=MAX){b.querySelector("#dverr").textContent="You can have up to "+MAX+" active variants.";return}
        var all=b.querySelectorAll("button");Array.prototype.forEach.call(all,function(z){z.disabled=true});t.textContent="Saving";
        var p=r?Supa.patch("product_variants",r.id,o):Supa.insert("product_variants",Object.assign({product_id:S.product.id,active:true,position:S.rows.reduce(function(m,y){return Math.max(m,y.position||0)},0)+1},o));
        p.then(function(res){var row=unwrap(res);if(!row||!row.id)throw new Error("The server did not confirm the save.");
          if(r)S.rows=S.rows.map(function(y){return y.id===r.id?row:y});else S.rows.push(row);
          sh.close(null);paint();C.toast(r?"Variant saved":"Variant added")
        }).catch(function(err){Array.prototype.forEach.call(all,function(z){z.disabled=false});t.textContent=r?"Save changes":"Add variant";b.querySelector("#dverr").textContent=errText(err)});
      }
    });
  }

  /* ---------- stock change (RPC, with a reason) ---------- */
  function adjust(r){
    var sel="Restock";
    var sh=D.sheet({title:"Change stock · "+optText(r),html:'<div class="ds-ch"><p class="lead">In stock now: <b>'+Number(r.stock||0)+'</b>. Enter how many to add, or a minus number to remove.</p><p class="ds-note" id="dverr" role="alert" style="color:var(--error,#b3261e)"></p>'
      +field("Change (for example 10 or -2)","dvd","",{t:"text",ph:"10"}).replace('maxlength="60"','maxlength="8" inputmode="numeric"')
      +'<div class="ds-fr" role="group" aria-label="Reason">'+REASONS.map(function(x){return chipBtn("dvr-"+x.replace(/\W/g,""),x,x===sel)}).join("")+"</div>"
      +'<div class="ds-actions"><button type="button" class="ds-btn o" data-x="cancel">Cancel</button><button type="button" class="ds-btn" data-x="go">Apply</button></div></div>'}),b=sh.body;
    b.addEventListener("click",function(e){
      var t=e.target.closest("button");if(!t)return;
      if(/^dvr-/.test(t.id)){sel=t.textContent;Array.prototype.forEach.call(b.querySelectorAll('[id^="dvr-"]'),function(z){var on=z===t;z.classList.toggle("on",on);z.setAttribute("aria-pressed",on?"true":"false")});return}
      var x=t.getAttribute("data-x");if(x==="cancel")return sh.close(null);if(x!=="go")return;
      var raw=(b.querySelector("#dvd").value||"").trim(),er=b.querySelector("#dverr");
      if(!/^-?\d{1,6}$/.test(raw)||Number(raw)===0){er.textContent="Enter a whole number that is not zero.";return}
      var d=Number(raw);if(d<0&&!r.allow_backorder&&Number(r.stock||0)+d<0){er.textContent="That would make stock negative.";return}
      if(!canStock()){er.textContent=why();return}
      t.disabled=true;t.textContent="Applying";
      Supa.rpc("seller_adjust_variant_stock",{p_variant:r.id,p_quantity:d,p_reason:sel,p_reference:null}).then(function(res){
        var row=unwrap(res);if(!row||row.id==null)throw new Error("The server did not confirm the change.");
        S.rows=S.rows.map(function(y){return y.id===r.id?row:y});sh.close(null);paint();C.toast("Stock is now "+row.stock);
      }).catch(function(err){t.disabled=false;t.textContent="Apply";er.textContent=errText(err)});
    });
  }

  /* ---------- archive / restore ---------- */
  function archive(r){
    if(!canEdit()){C.toast(why(),true);return}
    var to=!r.active;
    if(to&&S.rows.some(function(x){return x.active&&x.id!==r.id&&optKey(x.option_values)===optKey(r.option_values)})){C.toast("An active variant with these options already exists.",true);return}
    if(to&&active().length>=MAX){C.toast("You can have up to "+MAX+" active variants.",true);return}
    var lastActive=!to&&active().length===1;
    D.confirm({title:(to?"Restore ":"Archive ")+optText(r)+"?",text:to?"Shoppers can choose it again.":(lastActive?"This is the last active variant. Shoppers will no longer be asked to choose one.":"Shoppers can no longer choose it. Past orders keep their details."),ok:to?"Restore":"Archive",danger:!to}).then(function(y){
      if(!y)return;
      Supa.patch("product_variants",r.id,{active:to}).then(function(res){var row=unwrap(res);if(!row||row.id==null)throw new Error("The server did not confirm the change.");
        S.rows=S.rows.map(function(x){return x.id===r.id?row:x});paint();C.toast(to?"Variant restored":"Variant archived")
      }).catch(function(err){C.toast(errText(err),true)});
    });
  }

  A["dv-add"]=function(){if(!canEdit()){C.toast(why(),true);return}openForm(null)};
  A["dv-edit"]=function(b){var id=b.getAttribute("data-id"),r=S&&S.rows.filter(function(x){return String(x.id)===id})[0];if(r)openForm(r)};
  A["dv-retry"]=function(){C.go(location.pathname)};

  /* ---------- route ---------- */
  V.portal=function(p){
    if(p[0]!=="variants"||!p[1])return old(p);
    var id=p[1],pre=window.EVAccess&&EVAccess.load?Promise.resolve(EVAccess.load()).catch(function(){}):Promise.resolve();
    var fail=function(t,x){return{layout:"portal",active:"portal/products",title:"Variants",html:'<a class="ds-back" href="/portal/products">'+D.icon("chevl",18)+"Back to products</a>"+D.banner("warning",t,x,{label:"Try again",act:"dv-retry"})}};
    return pre.then(function(){return Promise.all([
      Supa.get("products?select=id,name,price,store_id&id=eq."+encodeURIComponent(id)),
      Supa.get("product_variants?select=*&product_id=eq."+encodeURIComponent(id)+"&order=position.asc,created_at.asc"),
      Supa.rpc("seller_product_capabilities",{}).then(unwrap).catch(function(){return null})
    ])}).then(function(a){
      var pr=a[0]&&a[0][0];if(!pr)return fail("Product not found","It may have been removed, or it belongs to another store.");
      S={product:pr,rows:Array.isArray(a[1])?a[1]:[]};
      if(a[2]&&a[2].product_variants_enabled===false)return{layout:"portal",active:"portal/products",title:"Variants",html:'<a class="ds-back" href="/portal/product/'+esc(pr.id)+'">'+D.icon("chevl",18)+"Back to the product</a>"+D.gate({title:"Variants are not part of your plan",text:"Your current plan does not include variants. The product keeps its single price and stock.",action:{label:"See plans",href:"/portal/plans"}})};
      return{layout:"portal",active:"portal/products",title:"Variants",html:page(),after:paint};
    }).catch(function(){return fail("Could not load variants","Check your connection and try again.")});
  };
})();
