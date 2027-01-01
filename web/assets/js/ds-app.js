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
      return Supa.get("store_subscriptions?select=status,current_period_end,grace_until&store_id=eq."+enc(ST.id)).then(function(x){SUB=x&&x[0]||null;pill()});
    }).catch(function(){});
  }
  function pill(){
    var el=doc.querySelector(".ds-ap");if(!el)return;
    var eff=D.subscriptionEffectiveStatus?D.subscriptionEffectiveStatus(SUB):(SUB&&SUB.status);
    var b=el.querySelector("b"),i=el.querySelector("i");
    if(eff==="trialing"&&SUB.current_period_end){
      var d=Math.ceil((new Date(SUB.current_period_end)-Date.now())/864e5);
      if(d<0){el.hidden=true;return}
      el.hidden=false;if(b)b.textContent="Pick a plan";i.textContent=d+(d===1?" day left":" days left");return;
    }
    if(eff==="past_due"){
      var g=D.subscriptionGraceUntil(SUB),gd=g?Math.ceil((new Date(g)-Date.now())/864e5):0;
      el.hidden=false;if(b)b.textContent="Plan ended";i.textContent="Grace: "+Math.max(gd,0)+(gd===1?" day left":" days left");return;
    }
    if(eff==="expired"||eff==="cancelled"){
      el.hidden=false;if(b)b.textContent="Pick a plan";i.textContent=eff==="cancelled"?"Cancelled":"Expired";return;
    }
    el.hidden=true;
  }
  function cur(a){a=String(a||"");return a==="portal"?"home":a==="portal/orders"?"orders":a.indexOf("portal/product")===0?"products":a==="inbox"?"msg":""}
  /* Admin: Platform reaches everything, the Everneed Store workspace reaches only the store (same rule as ds-admin.js). */
  var KIND="portal",ST3=[["Overview","/admin/store","chart"],["Products","/admin/store/products","box"],["Orders","/admin/store/orders","receipt"],["Messages","/admin/store/messages","chat"],["Store settings","/admin/store/settings","gear"],["Staff","/admin/store/staff","users"]];
  if(window.setInterval)window.setInterval(function(){if(html.classList.contains("ds-lock")&&!doc.querySelector(".ds-am,.ds-as,.ds-sheet,.ds-modal")){html.classList.remove("ds-lock");doc.body&&doc.body.classList.remove("ax-lock")}},1000);
  function ctx(){return C.adminCtx?C.adminCtx():"platform"}
  function adm(){return ctx()==="store"?{tabs:ST3.slice(0,3),msg:"/admin/store/messages",items:ST3.concat([["Account","/me","user"]])}
    :{tabs:[["Overview","/admin","chart"],["Sellers","/admin/sellers","store"],["Review","/admin/review","clip"]],msg:"/inbox",items:[["Overview","/admin","chart"],["Orders","/admin/orders","receipt"],["Sellers","/admin/sellers","store"],["Review","/admin/review","clip"],["Finance","/admin/finance","wallet"],["Hub","/admin/hub","truck"],["Disputes","/admin/disputes","alert"],["Everneed Store","/admin/store","store",ST3.map(function(x){return[x[0],x[1]]})],["Waitlist","/admin/waitlist","users"],["Settings","/admin/appearance","gear",null,"ds-aset"],["Inbox","/inbox","chat"],["Account","/me","user"]]}}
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
      return'<div class="ax ds-appsh-w" data-kind="admin" data-ctx="'+ctx()+'"><header class="ds-ah"><a class="ds-av" href="/me" aria-label="Account and settings">'+(D.meAvatar?D.meAvatar(me):esc(initial(me.name||me.email)))+'</a>'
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
    return'<div class="ax ds-appsh-w" data-kind="portal"><header class="ds-ah"><a class="ds-av" href="/me" aria-label="Account and settings">'+(D.meAvatar?D.meAvatar(me):esc(initial(me&&(me.name||me.email))))+'</a>'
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

  function remember(q){try{var l=JSON.parse(localStorage.getItem(RK)||"[]").filter(function(x){return x!==q});l.unshift(q);localStorage.setItem(RK,JSON.stringify(l.slice(0,6)))}catch(x){}}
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

  /* Approved target sheets load on demand (ds-target.js via ds-lazy.js) to stay in the eager budget. */
  window.EVTargetCtx={A:A,C:C,D:D,doc:doc,esc:esc,enc:enc,overlay:overlay,skel:function(){return'<div class="ds-sk" aria-hidden="true">'+"<i></i>".repeat(4)+"</div>"},tic:tic,RK:RK,remember:remember,
    getST:function(){return ST},setST:function(v){ST=v}};
  ["ds-ops","ds-set","ds-quick","ds-asearch","ds-aset"].forEach(function(n){
    var stub=function(b){var self=this;
      if(!(window.EVLazy&&EVLazy.target)){if(D.toast)D.toast("Could not load. Check your connection and try again.",{kind:"warn"});return}
      EVLazy.target().then(function(){if(A[n]&&A[n]!==stub)A[n].call(self,b)},function(){if(D.toast)D.toast("Could not load. Check your connection and try again.",{kind:"warn"})});
    };A[n]=stub;
  });
})();
