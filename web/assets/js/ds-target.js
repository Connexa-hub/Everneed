/* Approved seller/admin target 2026-12-26 sheets: Search, Operations, rich Settings, Quick sale.
   Loaded on demand via EVLazy.target() (ds-lazy.js) so first load stays in budget.
   Registers the real ds-ops/ds-set/ds-quick actions over the stubs in ds-app.js. */
(function(){
  var X=window.EVTargetCtx;if(!X)return;
  var A=X.A,C=X.C,D=X.D,doc=X.doc,esc=X.esc,enc=X.enc,overlay=X.overlay,skel=X.skel,tic=X.tic,getST=X.getST,setST=X.setST,RK=X.RK;
  /* ---------- search ---------- */
    function recent(){try{return JSON.parse(localStorage.getItem(RK)||"[]").slice(0,6)}catch(e){return[]}}
    var SD={tab:"all",q:"",prods:null,orders:null,busy:false};
    function paintSearch(el){
      var body=el.querySelector(".ds-sres"),q=SD.q.trim().toLowerCase();
      if(!q){var r=recent();body.innerHTML=r.length?'<p class="ds-sh">Recent searches</p>'+r.map(function(x){return'<button type="button" class="ds-sr" data-act="ds-srec" data-q="'+esc(x)+'">'+D.icon("clock",18)+"<span>"+esc(x)+"</span></button>"}).join("")+'<button type="button" class="ds-btn s o" data-act="ds-sclr">Clear recent</button>':D.empty({icon:"search",title:"No recent searches",text:"Search your products and orders."});return}
      if(SD.busy){body.innerHTML=skel();return}
      var P=(SD.tab==="orders"||SD.tab==="customers"||SD.tab==="settings"?[]:(SD.prods||[]).filter(function(x){return String(x.name||"").toLowerCase().indexOf(q)>-1})),
          O=(SD.tab==="products"||SD.tab==="settings"?[]:(SD.orders||[]).filter(function(o){return(String(o.customer_name||"")+" "+(o.customer_city||"")+" "+(o.order_id||"")).toLowerCase().indexOf(q)>-1}));
      var SET=[["Store profile","/portal/settings/profile"],["Opening hours","/portal/settings/hours"],["Returns and exchanges","/portal/settings/returns"],["Delivery and pickup","/portal/settings/delivery"],["Payout account","/portal/settings/payout"],["Plan","/portal/plan"],["Verification","/portal/verification"],["Appearance","/portal/appearance"],["Account","/me"]].filter(function(x){return x[0].toLowerCase().indexOf(q)>-1});
      var h=((SD.tab==="all"||SD.tab==="settings")&&SET.length?'<p class="ds-sh">Settings</p>'+SET.map(function(x){return'<a class="ds-sr" href="'+x[1]+'" data-q="'+esc(SD.q)+'"><span class="ds-ico">'+tic("gear")+'</span><span><b>'+x[0]+"</b></span></a>"}).join(""):"")
        +(P.length?'<p class="ds-sh">Products</p>'+P.slice(0,8).map(function(x){return'<a class="ds-sr" href="/portal/product/'+enc(x.id)+'" data-q="'+esc(SD.q)+'">'+(D.sellerThumb?D.sellerThumb(x,"s"):"")+"<span><b>"+esc(x.name)+"</b><small>"+esc(String(x.status||"").replace(/_/g," "))+"</small></span></a>"}).join(""):"")
        +(O.length?'<p class="ds-sh">Orders</p>'+O.slice(0,8).map(function(o){return'<a class="ds-sr" href="/portal/orders" data-ord="1" data-q="'+esc(SD.q)+'"><span class="ds-ico">'+D.icon("receipt",20)+"</span><span><b>"+esc(o.customer_name||"Customer")+" · "+C.money(o.subtotal)+"</b><small>"+esc(C.ago(o.created_at))+(o.customer_city?" · "+esc(o.customer_city):"")+"</small></span></a>"}).join(""):"");
      body.innerHTML=h||D.empty({icon:"search",title:"No results found",text:"Nothing in your products or orders matches that."});
    }
    A["ds-asearch"]=function(){
      SD.q="";SD.tab="all";
      var o=overlay("ds-as","Search",'<div class="ds-sbar"><label class="ds-sin">'+D.icon("search",20)+'<input type="search" data-dsq placeholder="Search" aria-label="Search products and orders" autocomplete="off" enterkeyhint="search"></label><button type="button" class="ds-mb" data-x aria-label="Close search">'+D.icon("x",22)+"</button></div>"
        +'<div class="ds-chips" role="group" aria-label="Search in">'+[["all","All"],["orders","Orders"],["products","Products"],["customers","Customers"],["settings","Settings"]].map(function(t){return'<button type="button" class="ds-chip'+(t[0]==="all"?" on":"")+'" data-act="ds-stab" data-id="'+t[0]+'" aria-pressed="'+(t[0]==="all")+'">'+t[1]+"</button>"}).join("")+'</div><div class="ds-sres" aria-live="polite"></div>');
      paintSearch(o.el);var i=o.el.querySelector("input");if(i)i.focus();
      if(SD.prods&&SD.orders)return;
      SD.busy=true;
      Promise.all([getST()?Supa.get("products?select=id,name,col,status,img,images&store_id=eq."+enc(getST().id)):Promise.resolve([]).then(function(){return Supa.get("stores?select=id&owner_id=eq."+enc(Supa.uid())).then(function(r){return r&&r[0]?Supa.get("products?select=id,name,col,status,img,images&store_id=eq."+enc(r[0].id)):[]})}),
        Supa.rpc("my_seller_orders",{}).then(function(r){return r&&r.data!==undefined?r.data:r}).catch(function(){return[]})]).then(function(a){SD.prods=a[0]||[];SD.orders=Array.isArray(a[1])?a[1]:[]}).catch(function(){SD.prods=[];SD.orders=[]}).then(function(){SD.busy=false;var e=doc.querySelector(".ds-as");if(e)paintSearch(e)});
    };
    doc.addEventListener("input",function(e){var t=e.target;if(t&&t.hasAttribute&&t.hasAttribute("data-dsq")){SD.q=t.value;var e2=doc.querySelector(".ds-as");if(e2)paintSearch(e2)}});
    A["ds-stab"]=function(b){SD.tab=b.getAttribute("data-id");Array.prototype.forEach.call(doc.querySelectorAll(".ds-as .ds-chip"),function(c){var on=c===b;c.classList.toggle("on",on);c.setAttribute("aria-pressed",String(on))});var e=doc.querySelector(".ds-as");if(e)paintSearch(e)};
    A["ds-srec"]=function(b){SD.q=b.getAttribute("data-q");var e=doc.querySelector(".ds-as"),i=e&&e.querySelector("input");if(i){i.value=SD.q;i.focus()}if(e)paintSearch(e)};
    A["ds-sclr"]=function(){try{localStorage.removeItem(RK)}catch(e){}var e=doc.querySelector(".ds-as");if(e)paintSearch(e)};
  /* ---------- approved target 2026-12-26: operations, rich settings, quick sale ---------- */
    function sheet(title,inner){
      var o=overlay("ds-as ds-tgt",title,'<div class="ds-sbar"><h2 class="ds-tgt-h">'+esc(title)+'</h2><button type="button" class="ds-mb" data-x aria-label="Close">'+D.icon("x",22)+"</button></div>"+inner);
      var b=o.el.querySelector("[data-x]");if(b)b.focus();return o;
    }
    function row(ic,title,sub,href,act){
      var inner='<span class="ds-ico">'+tic(ic)+'</span><span><b>'+esc(title)+"</b>"+(sub?"<small>"+esc(sub)+"</small>":"")+"</span>";
      return href?'<a class="ds-sr" href="'+href+'">'+inner+"</a>":'<button type="button" class="ds-sr" data-act="'+act+'">'+inner+"</button>";
    }
    A["ds-ops"]=function(){
      var o=sheet("Operations",'<div class="ds-sres" data-ops>'+skel()+"</div>");
      var done=function(html){var e=o.el.querySelector("[data-ops]");if(e)e.innerHTML=html};
      var base=row("box","Collections","Group products in the product editor","/portal/products")
        +row("hub","Inventory","Stock and variants on every product","/portal/products")
        +row("receipt","Purchase orders","Not available yet — no supplier ordering on Everneed yet",null,"ds-soon")
        +row("cart","Transfers","Not available yet — one store, no stock transfers yet",null,"ds-soon")
        +row("clip","Stock counts","Count from Inventory on each product","/portal/products")
        +row("wallet","Gift cards","Not available yet",null,"ds-soon")
        +row("search","Scan","Use search on Products by name or SKU","/portal/products");
      if(!getST()){done(base);return}
      Supa.get("products?select=id,name,status,stock,sizes,stocks&store_id=eq."+enc(getST().id)).then(function(l){
        l=l||[];var low=l.filter(function(x){return x.stock!=null&&Number(x.stock)<=5}).length;
        done('<p class="ds-sh">'+l.length+" products · "+low+" low on stock</p>"+base);
      }).catch(function(){done(base)});
    };
    A["ds-soon"]=function(){if(D.toast)D.toast("Not available yet. Nothing was changed.",{kind:"warn"})};
    A["ds-set"]=function(){
      var items=[["Store profile","Name, logo, cover, colour, contact","/portal/settings/profile","store"],
        ["Opening hours","Days and times you are open","/portal/settings/hours","clock"],
        ["Returns and exchanges","Your return rules in plain words","/portal/settings/returns","receipt"],
        ["Delivery and pickup","Preparation, pickup, delivery areas","/portal/settings/delivery","cart"],
        ["Payout account","Where earnings are paid","/portal/settings/payout","wallet"],
        ["Plan and billing","Your seller plan","/portal/plan","crown"],
        ["Verification","Store verification status","/portal/verification","shield"],
        ["Notifications","Order and message alerts","/portal/notifications","bell"],
        ["Appearance","Theme and accent","/portal/appearance","moon"],
        ["Account","Your Everneed account","/me","user"]];
      sheet("Settings",'<label class="ds-sin ds-tgt-q">'+tic("search")+'<input type="search" data-setq placeholder="Search settings" aria-label="Search settings"></label><div class="ds-sres" data-setlist>'
        +items.map(function(x){return '<span data-setrow="'+esc(x[0].toLowerCase())+'">'+row(x[3],x[0],x[1],x[2])+"</span>"}).join("")+"</div>");
    };
    doc.addEventListener("input",function(e){
      var t=e.target;if(!t||!t.hasAttribute||!t.hasAttribute("data-setq"))return;
      var q=t.value.trim().toLowerCase();
      Array.prototype.forEach.call(doc.querySelectorAll("[data-setrow]"),function(r){r.hidden=q&&r.getAttribute("data-setrow").indexOf(q)<0});
    });
    A["ds-quick"]=function(){
      var o=sheet("Quick sale",'<p class="ds-tgt-sub">Pick a live product to share its product link with a customer in front of you.</p><div class="ds-sres" data-quick>'+skel()+"</div>");
      var done=function(html){var e=o.el.querySelector("[data-quick]");if(e)e.innerHTML=html};
      var loadP=function(id){return Supa.get("products?select=id,name,price,status,img,images&store_id=eq."+enc(id)+"&status=eq.published")};
      (getST()?loadP(getST().id):Supa.get("stores?select=id,slug&owner_id=eq."+enc(Supa.uid())).then(function(r){setST(r&&r[0]||getST());return getST()?loadP(getST().id):[]}))
      .then(function(l){
        l=l||[];
        if(!l.length){done(D.empty({icon:"box",title:"No live products yet",text:"Quick sale needs a published product. Add one and send it for review.",action:{label:"Add product",href:"/portal/product/new"}}));return}
        done(l.map(function(x){
          return'<button type="button" class="ds-sr ds-quick-row" data-act="ds-quick-share" data-id="'+esc(x.id)+'" data-name="'+esc(x.name)+'">'
            +(D.sellerThumb?D.sellerThumb(x,"s"):"")+'<span><b>'+esc(x.name)+"</b><small>"+C.money(x.price)+" · tap to share product link</small></span></button>";
        }).join(""));
      }).catch(function(){done(D.empty({icon:"errc",title:"Could not load products",text:"Check your connection and try again."}))});
    };
    A["ds-quick-share"]=function(b){
      var slug=getST()&&getST().slug;
      if(!slug){if(D.toast)D.toast("Your store has no public link yet",{kind:"warn"});return}
      /* Public store page at the site root (never under the seller bundle base), slug and product encoded. */
      var url=(CFG.publicOrigin||location.origin)+"/store/"+enc(slug)+"?product="+enc(b.getAttribute("data-id"));
      var data={title:b.getAttribute("data-name"),text:b.getAttribute("data-name")+" on Everneed",url:url};
      var copy=function(){if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){if(D.toast)D.toast("Product link copied")},function(){if(D.toast)D.toast(url)});else if(D.toast)D.toast(url)};
      if(navigator.share)navigator.share(data).catch(function(e){if(!e||e.name!=="AbortError")copy()});
      else copy();
    };
  A["ds-aset"]=function(){
    var items=[["Plan limits","Seller plan limits and entitlements","/admin/sellers/plans","crown"],
      ["Verification cases","Seller verification rules and checks","/admin/sellers/verification","shield"],
      ["Stores and plans","Every store card, plan and subscription","/admin/sellers/stores","store"],
      ["Appearance","Theme and accent for the admin platform","/admin/appearance","moon"],
      ["Waitlist","Early-access signups","/admin/waitlist","users"],
      ["Everneed Store","Official store products, orders, messages, staff","/admin/store","box"],
      ["Everneed Store settings","Profile, organisation, hours, returns, delivery","/admin/store/settings","gear"],
      ["Account","Your Everneed account","/me","user"]];
    sheet("Platform settings",'<label class="ds-sin ds-tgt-q">'+tic("search")+'<input type="search" data-setq placeholder="Search settings" aria-label="Search platform settings"></label><div class="ds-sres" data-setlist>'
      +items.map(function(x){return '<span data-setrow="'+esc(x[0].toLowerCase())+'">'+row(x[3],x[0],x[1],x[2])+"</span>"}).join("")+"</div>");
  };
})();
