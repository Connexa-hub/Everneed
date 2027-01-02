/* Restyled public pages: Sell, Pricing, Support center, About, public store page, store chat landing. Loaded after site.js, so these replace the earlier simple versions. */
(function(){
  var C=Core,V=C.V,A=C.A,esc=C.esc,$=C.$,ic=Ico.svg;
  function pub(html,active,title,after){return{layout:"pub",html:html,active:active||"",title:title||"",after:function(){Mock.init(document);reveal();if(after)after()}}}
  function reveal(){var els=document.querySelectorAll(".rv");if(!("IntersectionObserver" in window)){els.forEach(function(e){e.classList.add("in")});return}
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}})},{threshold:.12});els.forEach(function(e){io.observe(e)})}
  function phone(s){return'<div class="phwrap"><div class="phone" data-screen="'+s+'"><div class="scr"></div></div></div>'}
  function hero(pill,h1,lead,cta){return'<section class="h-hero night" style="padding-bottom:72px"><div class="w"><div class="hero-copy"><span class="pillx"><i></i>'+pill+'</span><h1 class="h1x" style="font-size:clamp(2.5rem,7vw,4.8rem)">'+h1+'</h1><p class="lead">'+lead+'</p>'+(cta?'<div class="row cta">'+cta+"</div>":"")+"</div></div></section>"}
  function band(t,p,btn){return'<section class="sx alt"><div class="w"><div class="band rv"><h2 class="h2x" style="max-width:none;margin:auto">'+t+"</h2><p>"+p+"</p>"+btn+"</div></div></section>"}
  function ticks(a){return'<ul class="ticks">'+a.map(function(t){return'<li><span class="itile">'+ic(t[0],20)+"</span><div><b>"+t[1]+"</b><span>"+t[2]+"</span></div></li>"}).join("")+"</ul>"}
  function fmt(m){m=+m;if(!m)return"";if(m<60)return m+" minutes";if(m===60)return"1 hour";return Math.round(m/60)+" hours"}
  /* ---------- Sell ---------- */
  function demo(){var n=new Date().toISOString(),M=[{kind:"text",sender_role:"buyer",body:"Is the shea butter available? Can I pay you directly instead?",created_at:n},{kind:"shield",body:"Keep payment and delivery inside Everneed. Paying or arranging delivery outside the app removes buyer protection and the delivery-code safeguard."},{kind:"text",sender_role:"seller",body:"Yes it is! Please order in the app so you are covered.",created_at:n,own:1},{kind:"order_card",body:"Order EN-1042: out for delivery (seller: ready)"},{kind:"text",sender_role:"buyer",body:"The rider is here, code \u2022\u2022\u2022\u2022",created_at:n},{kind:"shield",body:"For your safety we hid a 4-digit number. Never share your delivery code in chat. Give it only when your items arrive."}];
    return'<div class="chatdemo" aria-label="Example chat"><div class="tl" style="padding:6px">'+M.map(function(m){return Chat.bub(m,!!m.own)}).join("")+"</div></div>"}
  V.sell=function(){var strip=["palm","shea","strip","serum","soap"].map(function(k,i){return'<img alt="" src="'+Art.product(k)+'" style="width:112px;height:112px;border-radius:26px;box-shadow:var(--shadow-2);transform:translateY('+(i%2?14:0)+'px) rotate('+(i-2)*2+'deg)">'}).join("");
    return pub(hero("For sellers","Sell with a store that runs itself.","Apply once. We review you, you go live, and your storefront, orders, delivery codes and earnings are handled in one place.",'<a class="btn" href="#/login/new">Open your store'+ic("arrow",18,2)+'</a><a class="btn o" href="#/pricing">See plans</a>')
      +'<div class="w" style="display:flex;gap:14px;justify-content:center;margin:-34px auto 0;flex-wrap:wrap;position:relative">'+strip+"</div>"
      +'<section class="sx"><div class="w">'
      +'<div class="prow2 rv" style="margin-top:0"><div><h2 class="h2x">A storefront that sells for you.</h2><p class="lead">Your name, cover, colours and link. Every product is reviewed before it goes live, so shoppers trust what they see.</p>'+ticks([["store","Your own store page","Share one link anywhere."],["shield","Reviewed listings","Approved by the Everneed team before shoppers see them."],["heart","Followers","Shoppers follow stores they like."]])+"</div>"+phone("store")+"</div>"
      +'<div class="prow2 rev rv"><div><h2 class="h2x">Orders that run themselves.</h2><p class="lead">Each order shows only your items. Accept, get ready, and hand over to the Everneed hub or deliver yourself.</p>'+ticks([["bag","Split by seller","One cart can hold many stores."],["truck","Hub or direct delivery","You choose the areas you cover."],["lock","Delivery codes","A four-digit code confirms every hand-over."]])+"</div>"+phone("orders")+"</div>"
      +'<div class="prow2 rv"><div><h2 class="h2x">Money you can trace.</h2><p class="lead">Every sale and commission is written to a ledger. Earnings release after the holding period, then go to your bank account.</p>'+ticks([["receipt","A ledger you can read","Sales, commission and refunds in one list."],["clock","Clear release dates","See what is pending and what is released."],["bank","Payouts to your bank","Recorded every time we pay you."]])+"</div>"+phone("earn")+"</div>"
      +"</div></section>"
      +'<section class="sx alt"><div class="w"><div class="prow2 rev rv" style="margin-top:0"><div><span class="pillx"><i></i>Everneed Shield</span><h2 class="h2x" style="margin-top:16px">Chats that protect both sides.</h2><p class="lead">Customers can message your store, and Everneed watches the conversation for risk, so you are never stuck dealing with a dispute alone.</p>'
      +ticks([["shield","Delivery codes stay private","Four-digit codes are hidden the moment someone types them."],["alert","Off-app payments flagged","Both sides are warned and Everneed is told."],["users","Everneed steps in automatically","Refund, fraud and abuse topics bring in a person."],["box","Instant order answers","Where is my order? Answered from live order status."]])+"</div>"+demo()+"</div></div></section>"
      +band("Ready to sell?","Create your seller account and start your application today.",'<a class="btn" href="#/login/new">Open your store'+ic("arrow",18,2)+"</a>"),"sell","Sell")};
  /* ---------- Pricing ---------- */
  function planCards(P,sla,failed){
    var mid=-1;P.forEach(function(p,i){if(String(p.name).toLowerCase()==="growth")mid=i});if(mid<0&&P.length===3)mid=1;
    return P.length?P.map(function(p,i){var k=String(p.name).toLowerCase(),f=Array.isArray(p.features)?p.features:[],m=fmt(sla[k]);
      return'<div class="card plan'+(i===mid?" pop":"")+'">'+(i===mid?'<span class="tagp">Most popular</span>':"")+"<h3>"+esc(p.name)+'</h3><div class="amt">'+C.money(p.price)+" <small>/ "+esc(p.period==="monthly"?"month":p.period||"month")+"</small></div>"
        +'<ul>'+f.map(function(x){return"<li>"+ic("check",18)+esc(x)+"</li>"}).join("")+(m?"<li>"+ic("check",18)+"Support replies within "+m+"</li>":"")+"<li>"+ic("check",18)+"Everneed Shield on every chat</li></ul>"+(m?'<div class="sla">'+ic("clock",18)+"Reply target: "+m+"</div>":"")+'<a class="btn'+(i===mid?"":" o")+'" href="#/login/new">Open your store</a></div>'}).join("")
      :(failed?'<div class="empty" style="grid-column:1/-1" role="alert"><b>We could not load the plans</b><p>Check your connection and try again.</p><button type="button" class="btn o" data-act="plansretry">Try again</button></div>'
        :'<div class="empty" style="grid-column:1/-1"><b>Plans are being finalised</b><p>Join early access and we will tell you first.</p></div>')}
  /* The page draws at once with a placeholder; plans fill in when the read answers, so a slow network never leaves a blank screen. */
  function loadPlans(){var box=document.getElementById("plans-grid");if(!box)return;var failed=false;
    box.setAttribute("aria-busy","true");
    var catalogue=Supa.rpcAnon("seller_plan_catalog",{}).then(function(rows){
      if(!Array.isArray(rows))throw new Error("The public plan catalogue is unavailable.");
      return rows.map(function(p){return Object.assign({},p,{period:p.billing_period})});
    }).catch(function(){failed=true;return[]});
    Promise.all([catalogue,Supa.rpcAnon("support_sla_public").catch(function(){return{}})]).then(function(a){
      var g=document.getElementById("plans-grid");if(!g)return;g.innerHTML=planCards(a[0]||[],a[1]||{},failed);g.removeAttribute("aria-busy");C.fixLinks(g)})}
  A.plansretry=function(){var g=document.getElementById("plans-grid");if(g)g.innerHTML=SK;loadPlans()};
  var SK='<div class="card plan" aria-hidden="true" style="min-height:240px;opacity:.6"></div><div class="card plan" aria-hidden="true" style="min-height:240px;opacity:.6"></div><div class="card plan" aria-hidden="true" style="min-height:240px;opacity:.6"></div>';
  V.pricing=function(){
    return pub(hero("Plans","Simple plans for every seller.","A monthly store plan plus commission on each sale. Higher plans lower your commission and get faster support.")+'<section class="sx" style="padding-top:0"><div class="w"><div class="plans" id="plans-grid" role="region" aria-label="Plans" style="margin-top:-24px;position:relative">'+SK+'</div><div class="note rv" style="margin-top:32px"><span>'+ic("info",20)+' <b>Prices are in Naira.</b>Plans are set by the Everneed team and update here automatically. Commission applies only when you sell.</span></div></div></section>'
      +band("Not sure which plan?","Ask us. A real person will help you choose.",'<button class="btn" data-act="chat">'+ic("chat",18)+"Chat with us</button>"),"pricing","Plans",loadPlans)};
  /* ---------- Legal pages: placeholder identity until the owner supplies the registered details ---------- */
  var PH={name:"[Registered company name: to be supplied by the owner]",reg:"[CAC registration number: to be supplied by the owner]",addr:"[Registered office address: to be supplied by the owner]",mail:"[Support email: to be supplied by the owner]",phone:"[Support phone: to be supplied by the owner]"};
  function legal(key,title,lead,secs){
    var body=secs.map(function(x){return"<h2 style=\"margin:28px 0 8px;font-size:1.25rem;font-weight:600\">"+esc(x[0])+"</h2><p>"+esc(x[1])+"</p>"}).join("");
    var who="<h2 style=\"margin:28px 0 8px;font-size:1.25rem;font-weight:600\">Who we are</h2><p>Everneed is operated by "+esc(PH.name)+", "+esc(PH.reg)+". Registered office: "+esc(PH.addr)+". Contact: "+esc(PH.mail)+", "+esc(PH.phone)+".</p>";
    return pub(hero("Legal",title,lead)+'<section class="sx" style="padding-top:24px"><div class="w" style="max-width:760px"><div class="note" role="note"><span>'+ic("info",20)+' <b>Draft for staging.</b>The bracketed details are placeholders. This text has not been reviewed by a lawyer and is not final until the owner supplies the company details and approves it.</span></div>'+who+body+'<p class="m" style="margin-top:32px">Last updated: draft, not yet in force.</p></div></section>',key,title)}
  V.terms=function(){return legal("terms","Terms of use","The rules for using Everneed as a shopper or a seller.",[
    ["Using Everneed","Everneed is a marketplace where independent sellers list products and shoppers order them in the Everneed app. You must give accurate details and keep your sign-in secure."],
    ["Orders and payment","Payments are taken through our payment provider. An order is confirmed only after payment succeeds. Delivery charges, where they apply, are shown before you pay."],
    ["Sellers","Sellers are responsible for their listings, stock, prices and fulfilment. Plan fees and commission are shown on the Plans page and on your seller account."],
    ["Refunds and disputes","If something goes wrong with an order, you can raise a dispute in the app. [Refund and dispute rules: to be confirmed by the owner.]"],
    ["Changes","We may update these terms. [Notice period and governing law: to be confirmed by the owner.]"]])};
  V.privacy=function(){return legal("privacy","Privacy policy","What we collect, why we collect it and the choices you have.",[
    ["What we collect","Account details you give us, such as your name and sign-in email, your orders, delivery addresses and chat messages with sellers and support."],
    ["How we use it","To run your account, process orders and payments, deliver your purchases, keep chats safe and give support."],
    ["Who we share it with","Sellers see what they need to fulfil an order. Our payment and hosting providers process data for us. [Full list of providers: to be confirmed by the owner.]"],
    ["Your choices","You can ask to see, correct or delete your data. [Contact route and retention periods: to be confirmed by the owner.]"]])};
  /* ---------- Support center ---------- */
  var CATI={"Getting started":"home","Selling":"store","Delivery and orders":"truck","Payouts and plans":"cash","Safety":"shield","Account":"me"};
  function arts(cat,q){if(typeof KB==="undefined")return'<div class="empty"><b>Help articles could not load</b><p>Start a chat and a person will help.</p></div>';var l=q?KBSearch(q,12):KB.filter(function(a){return!cat||a[0]===cat});return l.length?l.map(function(a){return"<details><summary>"+esc(a[1])+"</summary><p>"+esc(a[2])+"</p></details>"}).join(""):'<div class="empty"><b>No articles found</b><p>Start a chat and a person will help.</p></div>'}
  V.support=function(){var cats=Object.keys(CATI),cat="";
    return pub('<section class="h-hero night" style="padding-bottom:64px"><div class="w"><div class="help-hero"><span class="pillx"><i class="live" style="background:var(--success)"></i>Support is online</span><h1 class="h1x" style="font-size:clamp(2.4rem,6vw,4.2rem)">How can we help?</h1><label class="cws">'+ic("search",20)+'<input id="hq" placeholder="Search help articles" aria-label="Search help articles"></label></div></div></section>'
      +'<section class="sx" style="padding-top:48px"><div class="w"><div class="topics" id="hc">'+cats.map(function(c){return'<button data-hc="'+esc(c)+'"><span class="itile">'+ic(CATI[c],22)+"</span>"+c+"</button>"}).join("")+'</div><div id="ha" style="margin-top:28px;max-width:820px">'+arts("","")+"</div></div></section>"
      +'<section class="sx alt"><div class="w"><h2 class="h2x rv">Still need help?</h2><div class="contact rv" style="margin-top:28px"><div class="card"><span class="itile">'+ic("chat",24)+'</span><h3>Live chat</h3><p>Talk to a person now. Visitors can chat without an account; chats are not saved.</p><button class="btn" data-act="chat">Start live chat</button></div>'
      +'<div class="card"><span class="itile">'+ic("mail",24)+'</span><h3>Your conversations</h3><p>Signed-in members keep every message, with full history, here and in the app.</p><a class="btn o" href="#/inbox">Open messages</a></div>'
      +'<div class="card"><span class="itile">'+ic("bell",24)+'</span><h3>Early access</h3><p>Not open in your country yet? Join the list and we write once, when it is.</p><a class="btn o" href="#/early-access">Join the list</a></div></div></div></section>',"help","Support",function(){
      var q=$("#hq"),A2=$("#ha");q.addEventListener("input",function(){cat="";document.querySelectorAll("[data-hc]").forEach(function(b){b.classList.remove("on")});A2.innerHTML=arts("",q.value.trim().length>2?q.value:"")});
      $("#hc").addEventListener("click",function(e){var b=e.target.closest("[data-hc]");if(!b)return;var c=b.getAttribute("data-hc");cat=cat===c?"":c;document.querySelectorAll("[data-hc]").forEach(function(x){x.classList.toggle("on",x===b&&!!cat)});q.value="";A2.innerHTML=arts(cat,"")})})};
  V.help=V.support;V.messages=function(){return{redirect:"#/inbox"}};
  /* ---------- About ---------- */
  V.about=function(){var vals=[["store","Small sellers, real businesses","Every seller gets their own store, a fair ledger and tools that used to need a developer."],["shield","Trust built in","Reviewed listings, delivery codes and Everneed Shield protect buyers and sellers alike."],["truck","Delivery that proves itself","Every order ends with a code shared at the door, so everyone knows it arrived."]];
    return pub(hero("About Everneed","A marketplace that treats small sellers like real businesses.","We are building the rails for local commerce: storefronts, orders, delivery and payouts that work together, in the Everneed app for shoppers and on the web for sellers.",'<a class="btn" href="#/login/new">Open your store'+ic("arrow",18,2)+'</a><a class="btn o" href="#/early-access">Get early access</a>')
      +'<div class="w" style="margin-top:-24px;position:relative"><img alt="" src="'+Art.cover()+'" style="width:100%;max-height:300px;object-fit:cover;border-radius:var(--r-sheet);box-shadow:var(--shadow-2)"></div>'
      +'<section class="sx"><div class="w"><h2 class="h2x rv">What we believe</h2><div class="vals">'+vals.map(function(v){return'<div class="fc rv"><span class="itile">'+ic(v[0],24)+"</span><h3>"+v[1]+"</h3><p>"+v[2]+"</p></div>"}).join("")+"</div></div></section>"
      +'<section class="sx alt"><div class="w split"><div class="rv"><h2 class="h2x">Where we are going.</h2><p class="lead">We open country by country, so every launch has sellers, support and delivery ready.</p></div><ul class="tline rv"><li><b>Pre-launch</b><span>Early access, seller applications and store reviews.</span></li><li><b>Launch</b><span>The Everneed app opens to shoppers in the first country.</span></li><li><b>Growth</b><span>More categories, more countries, more ways to sell.</span></li></ul></div></section>'
      +band("Join us early","Sellers who apply now are reviewed first.",'<a class="btn" href="#/login/new">Open your store'+ic("arrow",18,2)+"</a>"),"about","About")};
  /* ---------- Public store page: /store/<store-slug> (View store, quick-sale and share links land here) ---------- */
  var enc=encodeURIComponent;
  function dec(s){try{return decodeURIComponent(s||"")}catch(e){return s||""}}
  function storeUrl(slug){return (CFG.publicOrigin||location.origin)+"/store/"+enc(slug)}
  function cover(s){var st=s.cover_url?' style="background-image:url(\''+esc(s.cover_url).replace(/'/g,"%27")+'\')"':(s.accent&&/^#[0-9a-f]{3,8}$/i.test(s.accent)?' style="--ds-accent:'+esc(s.accent)+'"':"");
    return'<div class="ds-cover'+(s.cover_url?"":" tint")+'"'+st+"></div>"}
  function logo(s){return'<span class="ds-logo" style="width:60px;height:60px">'+(s.logo_url?'<img alt="" loading="lazy" src="'+esc(s.logo_url)+'">':esc((String(s.name||"?").trim().charAt(0)||"?").toUpperCase()))+"</span>"}
  function prodCard(x,picked){
    var im=x.images&&x.images.length?x.images[0]:(x.img||"");
    return'<article class="ds-card pad0"'+(picked?' id="shared-product" aria-label="Shared product"':"")+'>'
      +'<div class="ds-cover'+(im?"":" tint")+'"'+(im?' style="height:140px;background-image:url(\''+esc(im).replace(/'/g,"%27")+'\')"':' style="height:140px"')+"></div>"
      +'<div class="ds-body">'+(picked?'<span class="pill info">'+(window.DS?DS.icon("share",12):ic("arrow",12))+"Shared product</span>":"")
      +'<h3 class="ds-name" style="margin-top:8px">'+esc(x.name)+'</h3>'
      +(x.col?'<p class="ds-meta">'+esc(x.col)+"</p>":"")
      +(x.descr?'<p class="ds-meta" style="margin-top:6px">'+esc(String(x.descr).slice(0,140))+"</p>":"")
      +'<div class="ds-top" style="margin-top:10px"><b>'+C.money(x.price)+"</b>"
      +(x.stock!=null?'<span class="pill'+(Number(x.stock)>0?" ok":"")+'">'+(Number(x.stock)>0?"In stock":"Sold out")+"</span>":"")
      +"</div></div></article>"}
  V.store=function(p){var slug=dec(p&&p[0]);if(!slug)return{redirect:"/"};
    var picked="";try{picked=new URLSearchParams(location.search||"").get("product")||""}catch(e){}
    return Supa.get("stores?slug=eq."+enc(slug)+"&status=eq.approved&select=id,name,slug,tagline,about,logo_url,cover_url,accent,city,state,categories,is_official&limit=1").catch(function(){return[]}).then(function(rows){
      var s=rows&&rows[0];
      if(!s)return pub('<section class="sec"><div class="w">'+C.empty("Store not found","This store may not be live yet, or the link may be incomplete. Check the link, or continue to Everneed.")+'<div class="row" style="margin-top:16px"><a class="btn" href="/">Go to Everneed</a><a class="btn o" href="/sell">Sell on Everneed</a></div></div></section>',"","Store");
      return Promise.all([
        Supa.get("products?select=id,name,col,price,img,images,descr,stock&store_id=eq."+enc(s.id)+"&status=eq.published&order=at.desc&limit=60").catch(function(){return[]}),
        Supa.rpcAnon("store_reply_stats").catch(function(){return[]})
      ]).then(function(a){
        var prods=a[0]||[],st=(a[1]||[]).filter(function(x){return x.store_id===s.id})[0],
          rt=st?"Usually replies in about "+fmt(Math.max(1,st.median_minutes)):"New to chat: replies as soon as they can",
          cats=(s.categories||[]).slice(0,6);
        if(picked)prods=prods.slice().sort(function(x,y){return String(y.id)===picked?1:String(x.id)===picked?-1:0});
        var head='<article class="ds-card pad0 ds-storehead rv">'+cover(s)+'<div class="ds-body"><div class="ds-top">'+logo(s)
          +'<div class="row" style="margin:0"><span class="pill ok">'+ic("check",12,2.2)+(s.is_official?"Official store":"Verified store")+"</span></div></div>"
          +'<h1 class="ds-name" style="font-size:var(--ds-t-xl)">'+esc(s.name)+"</h1>"
          +(s.tagline?'<p class="ds-meta">'+esc(s.tagline)+"</p>":"")
          +'<div class="row" style="margin:14px 0">'
          +(s.city?'<span class="pill">'+ic("pin",12)+esc(s.city+(s.state?", "+s.state:""))+"</span>":"")
          +'<span class="pill info">'+ic("clock",12)+esc(rt)+"</span>"
          +cats.map(function(c){return'<span class="pill">'+esc(c)+"</span>"}).join("")+"</div>"
          +(s.about?'<p class="m">'+esc(s.about)+"</p>":"")
          +'<div class="ds-acts"><button type="button" class="btn" data-act="storechat" data-id="'+esc(s.id)+'">'+ic("chat",18)+'Message this store</button>'
          +'<button type="button" class="btn o" data-act="sharestore" data-slug="'+esc(s.slug||slug)+'" data-name="'+esc(s.name)+'">'+(window.DS?DS.icon("share",18):ic("arrow",18))+"Share store</button></div>"
          +'<p class="sm" style="margin-top:12px">Chats are saved to your account. Everneed Shield watches every conversation, and shoppers buy and pay in the Everneed app.</p>'
          +"</div></article>";
        var grid=prods.length?'<div class="ds-h"><h2>Products</h2></div><div class="ds-grid c3">'
            +prods.map(function(x){return prodCard(x,String(x.id)===picked)}).join("")+"</div>"
          :'<div class="empty"><b>No live products yet</b><p>Message this store and they can tell you what is coming.</p></div>';
        return pub('<section class="sec"><div class="w">'+head+grid+"</div></section>","",s.name);
      })})};
  /* Share a store anywhere: native share sheet where the device offers one, copy the public link otherwise.
     Registered here so the public page, seller home and admin store cards all use the same action. */
  A.sharestore=function(b){
    var slug=b.getAttribute("data-slug"),name=b.getAttribute("data-name")||"this store";
    if(!slug){C.toast("This store has no public link yet",true);return}
    var url=storeUrl(slug),data={title:name,text:name+" on Everneed",url:url};
    var copy=function(){(navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(function(){C.toast("Store link copied")},function(){C.toast(url)})};
    if(navigator.share)navigator.share(data).catch(function(e){if(!e||e.name!=="AbortError")copy()});
    else copy();
  };
  /* ---------- Store chat landing: /chat/<store-slug> ---------- */
  V.chat=function(p){var slug=dec(p&&p[0]);if(!slug)return{redirect:"/"};
    return Promise.all([Supa.get("stores?slug=eq."+enc(slug)+"&status=eq.approved&select=id,name,slug,tagline,logo_url,cover_url,city,state,categories&limit=1").catch(function(){return[]}),Supa.rpcAnon("store_reply_stats").catch(function(){return[]})]).then(function(a){var s=a[0]&&a[0][0];
      if(!s)return pub('<section class="sec"><div class="w">'+C.empty("Store not found","This store may not be live yet, or the link may be incomplete. Check the link, or continue to Everneed.")+'<div class="row" style="margin-top:16px"><a class="btn" href="/">Go to Everneed</a><a class="btn o" href="/sell">Sell on Everneed</a></div></div></section>',"","Store");
      var st=(a[1]||[]).filter(function(x){return x.store_id===s.id})[0],rt=st?"Usually replies in about "+fmt(Math.max(1,st.median_minutes)):"New to chat: replies as soon as they can";
      return pub(
        '<section class="sec"><div class="w"><div class="card storec rv"><div class="cvr"><img alt="" src="'+esc(s.cover_url||Art.cover())+'"></div><div class="bd3"><img class="sav2" alt="" src="'+esc(s.logo_url||Art.col((s.categories||[])[0]||s.name))+'"><h1 style="font-size:2rem;margin-top:12px">'+esc(s.name)+'</h1><p class="m">'+esc(s.tagline||"")+'</p><div class="row" style="margin:14px 0"><span class="pill ok">'+ic("check",12,2.2)+'Verified store</span>'+
        (s.city?'<span class="pill">'+ic("pin",12)+esc(s.city+(s.state?", "+s.state:""))+'</span>':"")+
        '<span class="pill info">'+ic("clock",12)+esc(rt)+'</span></div><button class="btn wide" data-act="storechat" data-id="'+esc(s.id)+'">'+ic("chat",18)+'Message this store</button>'
        +'<div class="row" style="margin-top:10px"><a class="btn o" href="/store/'+enc(s.slug||slug)+'">'+ic("store",18)+'View store</a><button type="button" class="btn o" data-act="sharestore" data-slug="'+esc(s.slug||slug)+'" data-name="'+esc(s.name)+'">'+(window.DS?DS.icon("share",18):ic("arrow",18))+'Share store</button></div>'
        +'<p class="sm" style="margin-top:12px">Chats are saved to your account. Everneed Shield watches every conversation, and shoppers buy and pay in the Everneed app.</p></div></div></div></section>',
        "",s.name
      )})};
  A.storechat=function(b){if(!Supa.uid()){C.toast("Create a free account to message this store");C.go("/create-account");return}b.disabled=true;
    Supa.rpc("chat_start",{p_kind:"store",p_store:b.getAttribute("data-id")}).then(function(id){C.go("/inbox/"+enc(id))}).catch(function(e){b.disabled=false;C.toast(e.message,true)})};
  A.copylink=function(b){var l=b.getAttribute("data-l");(navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(function(){C.toast("Link copied")},function(){C.toast(l)})};
  /* Sellers get their store chat link on the Messages page: the real /chat/<slug> path, slug encoded. */
  var oi=V.inbox;V.inbox=function(p){return Promise.resolve(oi(p)).then(function(r){if(!r||r.redirect||r.layout!=="portal")return r;
    return Supa.get("stores?owner_id=eq."+enc(Supa.uid())+"&select=slug,status&limit=1").then(function(s){var sl=s&&s[0]&&s[0].slug;if(!sl)return r;var l=(CFG.publicOrigin||location.origin)+"/chat/"+enc(sl);
      r.html=r.html.replace('<div class="ibx"','<div class="note" style="align-items:center;flex-wrap:wrap"><span>'+ic("chat",20)+' <b>Your store chat link</b>Share it so customers can message you. Shoppers in the app can message you from your store page.</span><button class="btn s" data-act="copylink" data-l="'+esc(l)+'">'+ic("edit",14)+"Copy link</button></div><div class=\"ibx\"");return r},function(){return r})})};
})();
