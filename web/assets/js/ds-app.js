/* App-style seller shell (phone). Floating bottom bar, store header, full-screen menu and search.
   Switched on with ?shell=app (remembered, ?shell=web turns it off) or inside the native app, on phone-width screens only.
   It only changes the frame around the existing seller screens; every screen, number and action still comes from the live
   data code in ds-seller.js and workspace.js. Nothing here is mock data. */
(function(){
  var C=window.Core,D=window.DS,AX=window.AX;if(!C||!D||!AX||!AX.shell)return;
  var A=C.A,esc=C.esc,enc=encodeURIComponent,doc=document,html=doc.documentElement,KEY="ev-shell",RK="ev-recent";
  var V9=0,V9CUR="";
  function hasLazy(){return window.EVLazy&&EVLazy.sellerV9}
  function v9swap(){var o=doc.querySelector(".ds-ab[data-v9]");if(!o||!window.SellerV9)return;var w=doc.createElement("div");w.innerHTML=SellerV9.tabBar(V9CUR);o.parentNode.replaceChild(w.firstChild,o);SellerV9.bind()}
  function v9show(){V9=2;var o=doc.querySelector(".ds-ab[data-v9]");if(o){o.removeAttribute("data-v9");o.style.visibility=""}}
  function v9load(c){V9CUR=c;if(window.SellerV9||V9||!hasLazy())return;V9=1;EVLazy.sellerV9().then(v9swap,v9show)}
  function on(){
    try{
      var m=/[?&]shell=(app|web)\b/.exec(location.search);if(m)localStorage.setItem(KEY,m[1]);
      var f=window.EV_NATIVE_SELLER===true||localStorage.getItem(KEY)==="app"||!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
      return f&&matchMedia("(max-width:700px)").matches;
    }catch(e){return false}
  }
  var ST=null,SUB=null;
  function initial(s){return(String(s||"E").trim().charAt(0)||"E").toUpperCase()}
  function brand(){
    var n=ST&&ST.name||"My store";
    return'<span class="ds-stl">'+(ST&&ST.logo_url?'<img alt="" src="'+esc(ST.logo_url)+'">':esc(initial(n)))+'</span><b>'+esc(n)+"</b>";
  }
  function load(){
    if(!window.Supa||!Supa.uid||!Supa.uid())return;
    Supa.get("stores?select=id,name,logo_url&owner_id=eq."+enc(Supa.uid())).then(function(r){
      ST=r&&r[0]||null;var el=doc.querySelector(".ds-st");if(el)el.innerHTML=brand();
      if(!ST)return;
      return Supa.get("store_subscriptions?select=status,current_period_end&store_id=eq."+enc(ST.id)).then(function(x){SUB=x&&x[0]||null;pill()});
    }).catch(function(){});
  }
  function pill(){
    var el=doc.querySelector(".ds-ap");if(!el)return;
    var d=SUB&&SUB.status==="trialing"&&SUB.current_period_end?Math.ceil((new Date(SUB.current_period_end)-Date.now())/864e5):null;
    if(d==null||d<0){el.hidden=true;return}
    el.hidden=false;el.querySelector("i").textContent=d+(d===1?" day left":" days left");
  }
  function cur(a){a=String(a||"");return a==="portal"?"home":a==="portal/orders"?"orders":a.indexOf("portal/product")===0?"products":a==="inbox"?"msg":""}
  /* Admin: Platform reaches everything, the Everneed Store workspace reaches only the store (same rule as ds-admin.js). */
  var KIND="portal",ST3=[["Overview","/admin/store","chart"],["Products","/admin/store/products","box"],["Orders","/admin/store/orders","receipt"],["Messages","/admin/store/messages","chat"],["Staff","/admin/store/staff","users"]];
  function ctx(){return C.adminCtx?C.adminCtx():"platform"}
  function adm(){return ctx()==="store"?{tabs:ST3.slice(0,3),msg:"/admin/store/messages",items:ST3.concat([["Account","/me","user"]])}
    :{tabs:[["Overview","/admin","chart"],["Sellers","/admin/sellers","store"],["Review","/admin/review","clip"]],msg:"/inbox",items:[["Overview","/admin","chart"],["Sellers","/admin/sellers","store"],["Review","/admin/review","clip"],["Everneed Store","/admin/store","store",ST3.map(function(x){return[x[0],x[1]]})],["Inbox","/inbox","chat"],["Account","/me","user"]]}}
  function items(){var l=KIND==="admin"?adm().items:ITEMS;return window.EV_NATIVE_SELLER?[["Shop","/","bag",null,"ds-ashop"]].concat(l):l}
  function acur(a,h){a=String(a||"");if(ctx()==="store")return a.indexOf("admin/store")===0&&("/"+a)===h?"on":"";return h==="/admin"?(a==="admin"?"on":""):(a.indexOf(h.slice(1))===0?"on":"")}
  function tic(n){return window.SellerV9?SellerV9.icon(n):D.icon(n,24)}
  var prev=AX.shell;
  AX.shell=function(kind,active,inner,me){
    var isA=kind==="admin"&&me&&me.role==="admin",app=(kind==="portal"||isA)&&on();html.classList.toggle("ds-appsh",app);
    if(!app)return prev.apply(this,arguments);KIND=isA?"admin":"portal";
    if(!doc.querySelector(".ds-am,.ds-as,.ds-sheet")){html.classList.remove("ds-lock");doc.body&&doc.body.classList.remove("ax-lock")}
    if(isA&&!window.SellerV9&&hasLazy()&&!V9){V9=1;EVLazy.sellerV9().then(function(){C.go(C.path(),true)},function(){V9=2})}
    if(isA){
      var M=adm(),st=ctx()==="store";setTimeout(function(){},0);
      if(String(active||"")!=="admin")inner=String(inner).replace(/<h1 class="ds-title">([^<]*)<\/h1>/,function(m,t){return'<h1 class="ds-title"><button type="button" class="ds-ts" data-act="ds-asw" aria-haspopup="dialog">'+t+D.icon("chevd",18)+"</button></h1>"});
      return'<div class="ax ds-appsh-w" data-kind="admin" data-ctx="'+ctx()+'"><header class="ds-ah"><a class="ds-av" href="/me" aria-label="Account and settings">'+esc(initial(me.name||me.email))+'</a>'
        +'<button type="button" class="ds-st" data-act="ds-ctx" aria-haspopup="dialog">'+D.icon(st?"store":"globe",22)+"<b>"+(st?"Everneed Store":"Platform")+"</b>"+D.icon("chevd",18)+"</button>"+AX.bell()+"</header>"
        +'<section class="main" id="main">'+inner+"</section>"
        +'<nav class="ds-ab" aria-label="Admin navigation"><button type="button" class="ds-abc" data-act="ds-ctx" aria-label="Switch workspace">'+D.icon(st?"store":"globe",24)+"</button>"
        +'<div class="ds-abp ds-abp-lab">'+M.tabs.map(function(t){return'<a href="'+t[1]+'"'+(acur(active,t[1])?' class="on" aria-current="page"':"")+' aria-label="'+t[0]+'">'+tic(t[2])+'<span>'+t[0]+"</span></a>"}).join("")
        +'<button type="button" data-act="ds-amenu" aria-label="Menu" aria-haspopup="dialog">'+tic("more")+'<span>Menu</span></button></div>'
        +'<a class="ds-abc'+(acur(active,M.msg)?" on":"")+'" href="'+M.msg+'" aria-label="'+(st?"Messages":"Inbox")+'">'+tic("chat")+'<span class="nbd" hidden>0</span></a></nav></div>';
    }
    var c=cur(active),focus=String(active||"").indexOf("portal/product")===0&&/^\/portal\/product\//.test(C.path());
    function it(k,href,icon,label){return'<a href="'+href+'"'+(c===k?' class="on" aria-current="page"':"")+' aria-label="'+label+'">'+D.icon(icon,24)+"</a>"}
    function legacyBar(c){return'<nav class="ds-ab"'+(hasLazy()&&V9!==2?' data-v9 style="visibility:hidden"':"")+' aria-label="Seller navigation"><button type="button" class="ds-abc" data-act="ds-asearch" aria-label="Search">'+D.icon("search",24)+"</button>"
      +'<div class="ds-abp">'+it("home","/portal","home","Home")+it("orders","/portal/orders","receipt","Orders")+it("products","/portal/products","box","Products")
      +'<button type="button" data-act="ds-amenu" aria-label="Menu" aria-haspopup="dialog">'+D.icon("menu",24)+"</button></div>"
      +'<a class="ds-abc'+(c==="msg"?" on":"")+'" href="/inbox" aria-label="Messages">'+D.icon("chat",24)+'<span class="nbd" hidden>0</span></a></nav>'}
    setTimeout(load,0);if(window.SellerV9)SellerV9.bind();
    if(String(active||"")!=="portal")inner=String(inner).replace(/<h1 class="ds-title">([^<]*)<\/h1>/,function(m,t){return'<h1 class="ds-title"><button type="button" class="ds-ts" data-act="ds-asw" aria-haspopup="dialog">'+t+D.icon("chevd",18)+"</button></h1>"});
    return'<div class="ax ds-appsh-w" data-kind="portal"><header class="ds-ah"><a class="ds-av" href="/me" aria-label="Account and settings">'+esc(initial(me&&(me.name||me.email)))+'</a>'
      +'<a class="ds-st" href="/portal" aria-label="Store home">'+brand()+"</a>"+AX.bell()+"</header>"
      +'<section class="main" id="main">'+inner+"</section>"
      +(focus?"":'<a class="ds-ap" href="/portal/plan" hidden><b>Pick a plan</b><i></i></a>'
      +(window.SellerV9?SellerV9.tabBar(c):(v9load(c),legacyBar(c))))+"</div>";
  };

  /* ---------- full-screen menu ---------- */
  var ITEMS=[["Overview","/portal","home"],["Orders","/portal/orders","receipt"],["Products","/portal/products","box",[["All products","/portal/products"],["Add product","/portal/product/new"],["Collections","/portal/products"],["Inventory","/portal/products"]]],["Operations","/portal/products","hub",null,"ds-ops"],["Quick sale","/portal/orders","wallet",null,"ds-quick"],["Messages","/inbox","chat"],["Earnings","/portal/earnings","wallet"],["Notifications","/portal/notifications","bell"],["Settings","/portal/settings","gear",null,"ds-set"],["Plan","/portal/plan","crown"],["Verification","/portal/verification","shield"],["Appearance","/portal/appearance","moon"],["Account","/me","user"]];
  A["ds-asw"]=function(){D.actions({title:"Go to",items:items().map(function(i){return{label:i[0],icon:i[2],run:function(){C.go(i[1])}}})})};
  function overlay(cls,label,inner){
    var el=doc.createElement("div");el.className=cls;el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label",label);el.innerHTML=inner;
    var last=doc.activeElement,root=doc.getElementById("root");doc.body.appendChild(el);html.classList.add("ds-lock");if(root)root.setAttribute("inert","");
    function close(){if(!el.parentNode)return;el.remove();html.classList.remove("ds-lock");if(root)root.removeAttribute("inert");doc.removeEventListener("keydown",key);if(last&&last.focus&&doc.body.contains(last))last.focus()}
    function key(e){if(e.key==="Escape")close()}
    doc.addEventListener("keydown",key);
    el.addEventListener("click",function(e){if(e.target.closest("[data-x]")||e.target.closest("a[href]"))close()});
    return{el:el,close:close};
  }
  A["ds-amenu"]=function(){
    var rows=items().map(function(i,n){
      var kids=i[3],ic=tic(i[2]);
      if(i[4])return'<button type="button" class="ds-mi sv9-mi" data-act="'+i[4]+'">'+ic+"<b>"+i[0]+"</b></button>";
      if(!kids)return'<a class="ds-mi sv9-mi" href="'+i[1]+'">'+ic+"<b>"+i[0]+"</b></a>";
      return'<button type="button" class="ds-mi sv9-mi" data-act="ds-mg" aria-expanded="false" aria-controls="ds-mg'+n+'">'+ic+"<b>"+i[0]+'</b><span class="ds-chv">'+D.icon("chevd",20)+'</span></button><div class="ds-mk" id="ds-mg'+n+'" hidden>'
        +kids.map(function(k){return'<a href="'+k[1]+'">'+k[0]+"</a>"}).join("")+"</div>";
    }).join("");
    var o=overlay("ds-am","Menu",'<nav class="ds-ml" aria-label=\""+(KIND==="admin"?"Admin menu":"Seller menu")+"\"">'+rows+'</nav><div class="ds-mf"><a class="ds-mb" href="'+(KIND==="admin"?"/me":"/portal/settings")+'" aria-label="Settings">'+D.icon("gear",22)+'</a>'+(KIND==="admin"?'<button type="button" class="ds-mpill" data-act="ds-ctx" data-x>'+D.icon(ctx()==="store"?"store":"globe",20)+" Switch workspace</button>":'<button type="button" class="ds-mpill ds-mpill-gold" data-act="ds-quick" data-x>'+tic("wallet")+" Quick sale</button>")+(KIND==="admin"?"":'<button type="button" class="ds-mb" data-act="ds-asearch" data-x aria-label="Search products and orders">'+(window.SellerV9?SellerV9.icon("search"):D.icon("search",22))+"</button>")+'<button type="button" class="ds-mb" data-x aria-label="Close menu">'+D.icon("x",22)+"</button></div>");
    var f=o.el.querySelector("a,button");if(f)f.focus();
  };
  A["ds-ashop"]=function(){var x=doc.querySelector(".ds-am [data-x]");if(x)x.click();window.EVSeller.exit("")};
  window.EVSeller.back=function(){var e=doc.querySelector(".ds-am,.ds-as"),x=e&&e.querySelector("[data-x]");if(x){x.click();return true}return false};
  A["ds-mg"]=function(b){var k=doc.getElementById(b.getAttribute("aria-controls")),open=b.getAttribute("aria-expanded")!=="true";b.setAttribute("aria-expanded",String(open));if(k)k.hidden=!open};

  /* ---------- search ---------- */
  function recent(){try{return JSON.parse(localStorage.getItem(RK)||"[]").slice(0,6)}catch(e){return[]}}
  function remember(q){try{var l=recent().filter(function(x){return x!==q});l.unshift(q);localStorage.setItem(RK,JSON.stringify(l.slice(0,6)))}catch(e){}}
  var SD={tab:"all",q:"",prods:null,orders:null,busy:false};
  function skel(){return'<div class="ds-sk" aria-hidden="true">'+"<i></i>".repeat(4)+"</div>"}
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
    Promise.all([ST?Supa.get("products?select=id,name,col,status,img,images&store_id=eq."+enc(ST.id)):Promise.resolve([]).then(function(){return Supa.get("stores?select=id&owner_id=eq."+enc(Supa.uid())).then(function(r){return r&&r[0]?Supa.get("products?select=id,name,col,status,img,images&store_id=eq."+enc(r[0].id)):[]})}),
      Supa.rpc("my_seller_orders",{}).then(function(r){return r&&r.data!==undefined?r.data:r}).catch(function(){return[]})]).then(function(a){SD.prods=a[0]||[];SD.orders=Array.isArray(a[1])?a[1]:[]}).catch(function(){SD.prods=[];SD.orders=[]}).then(function(){SD.busy=false;var e=doc.querySelector(".ds-as");if(e)paintSearch(e)});
  };
  doc.addEventListener("input",function(e){var t=e.target;if(t&&t.hasAttribute&&t.hasAttribute("data-dsq")){SD.q=t.value;var e2=doc.querySelector(".ds-as");if(e2)paintSearch(e2)}});
  A["ds-stab"]=function(b){SD.tab=b.getAttribute("data-id");Array.prototype.forEach.call(doc.querySelectorAll(".ds-as .ds-chip"),function(c){var on=c===b;c.classList.toggle("on",on);c.setAttribute("aria-pressed",String(on))});var e=doc.querySelector(".ds-as");if(e)paintSearch(e)};
  A["ds-srec"]=function(b){SD.q=b.getAttribute("data-q");var e=doc.querySelector(".ds-as"),i=e&&e.querySelector("input");if(i){i.value=SD.q;i.focus()}if(e)paintSearch(e)};
  A["ds-sclr"]=function(){try{localStorage.removeItem(RK)}catch(e){}var e=doc.querySelector(".ds-as");if(e)paintSearch(e)};
  doc.addEventListener("click",function(e){var r=e.target.closest&&e.target.closest(".ds-as a.ds-sr[data-q]");if(r){remember(r.getAttribute("data-q"));try{sessionStorage.setItem("ev-oq",r.hasAttribute("data-ord")?r.getAttribute("data-q"):"")}catch(x){}}},true);
  /* Android Back inside the app (X2-04). Order: close an open overlay; at the seller's first screen go back to the shopping side; otherwise one step back.
     The plugin only exists in the native app, so on the website this does nothing. Starting points are the screens the bottom bar opens at the top level. */
  var HOMES={"/":1,"/portal":1,"/admin":1,"/admin/store":1};
  function androidBack(){
    if(window.EVSeller.back())return;
    if(HOMES[C.path()]||history.length<=1){window.EVSeller.exit("");return}
    history.back();
  }
  window.EVSeller.androidBack=androidBack;
  try{var AP=window.EV_NATIVE_SELLER===true&&window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App;if(AP&&AP.addListener)AP.addListener("backButton",androidBack)}catch(e){}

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
    if(!ST){done(base);return}
    Supa.get("products?select=id,name,status,stock,sizes,stocks&store_id=eq."+enc(ST.id)).then(function(l){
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
    (ST?loadP(ST.id):Supa.get("stores?select=id,slug&owner_id=eq."+enc(Supa.uid())).then(function(r){ST=r&&r[0]||ST;return ST?loadP(ST.id):[]}))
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
    var url=location.origin+(window.EV_BASE?"/store/":"/store/")+(ST&&ST.slug?ST.slug:"")+"?product="+enc(b.getAttribute("data-id"));
    var data={title:b.getAttribute("data-name"),text:b.getAttribute("data-name")+" on Everneed",url:url};
    if(navigator.share)navigator.share(data).catch(function(){});
    else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){if(D.toast)D.toast("Product link copied")});
    else if(D.toast)D.toast(url);
  };
})();
