/* Loads heavy or preview-only screens on demand so the first load stays small. Placed where ds-editor.js used to be in index.html.
   - upload.js (the photo uploader, EVUpload): loaded together with ds-editor.js and settings.js, the only screens that upload photos (about 3.5 KB gzipped).
   - ds-editor.js: only when a product editor page (/portal/product/…) opens (about 8 KB gzipped).
   - settings.js: only when a store settings page (/portal/settings/… or /admin/store/settings/…) opens (about 10 KB gzipped).
   - ds-notifications.js: only when the notifications page (/portal/notifications) opens.
   - ds-earnings.js: the read-only seller earnings and ledger page, only when /portal/earnings opens.
   - ds-hub.js: the live hub board, only for /admin/hub (WEB-AD09).
   - ds-team.js: the team/staff PREVIEW (sample data), only with the flag ?proto=roles (remembered for the tab, ?proto=off clears it).
   - app-handoff.js + app-handoff.css: the public /shop page (WEB-M10), only when /shop opens.
   - auth-showcase.js + auth-showcase.css: the sign-in/create-account showcase, only when an auth page opens.
   - how.js: How it works, only when /how-it-works opens.
   - kb.js: help articles, only when the support page or chat-widget search needs them.
   If a file cannot be loaded the normal page still opens. Files load from the same folder as this script (works under /seller/assets/). */
(function(){
  var C=window.Core;if(!C||!C.V||!C.V.portal)return;
  var me=document.currentScript&&document.currentScript.src,base=me?me.replace(/ds-lazy\.js.*$/,""):"/assets/js/",got={},pend={};
  function proto(){try{if(/[?&]proto=(1|on|roles)\b/.test(location.search))sessionStorage.setItem("ev-proto","1");if(/[?&]proto=off\b/.test(location.search))sessionStorage.removeItem("ev-proto");return sessionStorage.getItem("ev-proto")==="1"}catch(e){return false}}
  proto(); /* read the flag once at load, before the router rewrites the address */
  function load(f){
    if(got[f])return Promise.resolve();if(pend[f])return pend[f];
    var deps=(DEPS[f]||[]).filter(function(d){return!got[d]}).map(load);
    return pend[f]=Promise.all(deps).catch(function(){}).then(function(){return new Promise(function(ok,no){var s=document.createElement("script");s.src=base+f;s.onload=function(){got[f]=1;ok()};s.onerror=function(){delete pend[f];no(new Error(f))};document.head.appendChild(s)})});
  }
  function need(kind,p){
    if(!p)return"";
    if(kind==="portal"){if(p[0]==="product")return"ds-editor.js";if(p[0]==="settings")return"settings.js";if(p[0]==="notifications")return"ds-notifications.js";if(p[0]==="earnings")return"ds-earnings.js";if(p[0]==="team"&&proto())return"ds-team.js"}
    if(kind==="admin"&&p[0]==="hub")return"ds-hub.js";
    if(kind==="admin"&&p[0]==="store"&&p[1]==="settings")return"settings.js"; /* Everneed Store settings, same screens as seller settings */
    if(kind==="admin"&&p[0]==="disputes")return"ds-disputes.js"; /* WEB-AD11: read-only admin page */
    if(kind==="admin"&&proto()){if(p[0]==="staff")return"ds-team.js";if(p[0]==="dispatch")return"ds-dispatch.js"}
    return"";
  }
  var DEPS={"ds-editor.js":["upload.js"],"settings.js":["upload.js"]}; /* files that must be present before these run */
  ["portal","admin"].forEach(function(k){
    var old=C.V[k];if(!old)return;
    C.V[k]=function(p){
      var f=need(k,p);if(!f||got[f])return old(p);
      return load(f).then(function(){return C.V[k](p)},function(){return old(p)});
    };
  });
  /* Public /shop (WEB-M10): the app handoff page and its stylesheet load only when /shop opens. If either file fails, the plain /shop page opens. */
  function loadCss(f){
    if(got[f])return Promise.resolve();if(pend[f])return pend[f];
    return pend[f]=new Promise(function(ok,no){var l=document.createElement("link");l.rel="stylesheet";l.href=base.replace(/js\/$/,"css/")+f;l.onload=function(){got[f]=1;ok()};l.onerror=function(){delete pend[f];no(new Error(f))};document.head.appendChild(l)});
  }
  var shop=C.V.shop;
  if(typeof shop==="function")C.V.shop=function(){
    var a=arguments;
    if(got["app-handoff.js"])return shop.apply(this,a);
    return Promise.all([loadCss("app-handoff.css"),load("app-handoff.js")]).then(function(){return C.V.shop.apply(null,a)},function(){return shop.apply(null,a)});
  };
  /* Sign-in / create-account showcase: load only when an auth page opens. auth-showcase.js wraps Core.V.login
     itself once loaded, so the next call goes straight to the wrapped view; on failure the plain auth page opens. */
  var login=C.V.login;
  if(typeof login==="function")C.V.login=function(){
    var a=arguments;
    if(got["auth-showcase.js"])return login.apply(this,a);
    return Promise.all([loadCss("auth-showcase.css"),load("auth-showcase.js")]).then(function(){return C.V.login.apply(null,a)},function(){return login.apply(null,a)});
  };
  /* How it works loads on demand; plain summary on failure. */
  var how=null;
  C.V["how-it-works"]=function(){
    var a=arguments;
    if(how)return how.apply(this,a);
    return load("how.js").then(function(){how=C.V["how-it-works"];return how.apply(null,a)},function(){
      return{layout:"pub",active:"how-it-works",title:"How it works",html:'<section class="sec"><div class="w"><h1>How Everneed works</h1><p class="lead">Shoppers use the mobile app. Sellers run their stores with the same account.</p><div class="row"><a class="btn" href="/shop">Get the app</a><a class="btn o" href="/create-account">Create account</a></div></div></section>'};
    });
  };
  /* Help articles load on demand; the support page still opens without them. */
  ["support","help"].forEach(function(k){
    var old=C.V[k];if(typeof old!=="function")return;
    C.V[k]=function(){var a=arguments;if(got["kb.js"])return old.apply(this,a);
      return load("kb.js").then(function(){return old.apply(null,a)},function(){return old.apply(null,a)})};
  });
  window.EVLazy={kb:function(){return load("kb.js")},sellerV9:function(){return Promise.all([loadCss("seller-v9.css"),load("seller-v9.js")])},notifications:function(){return load("ds-notifications.js")},settings:function(){return load("settings.js")},editor:function(){return load("ds-editor.js")},earnings:function(){return load("ds-earnings.js")},team:function(){return load("ds-team.js")},dispatch:function(){return load("ds-dispatch.js")},hub:function(){return load("ds-hub.js")},target:function(){return Promise.all([loadCss("ds-target.css"),load("ds-target.js")])}};
})();
