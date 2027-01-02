/* Marketing pages, sign in, early access. */
(function(){
  var C=Core,esc=C.esc,V=C.V,A=C.A,F=C.F,wlWidget=null,activeAuth=null;
  function pub(html,active,title){return{layout:"pub",html:html,active:active,title:title}}
  var TOOLS=[["Your own storefront","A store page with your name, cover, colour and link. Share it anywhere."],["Reviewed listings","Every product is checked before it goes live, so shoppers trust what they see."],["Orders that split by seller","One cart can hold many sellers. You only see and handle your own part."],["Hub or direct delivery","Hand items to the Everneed hub, or deliver yourself in the areas you choose."],["A ledger you can read","Every sale and commission is recorded. Earnings release after the holding period."],["Messages from Everneed","Approvals, change requests and payout news land in your dashboard."]];
  V.home=function(){return pub(`
<section class="hero night"><div class="w hg"><div>
<h1>Open a store. Let Everneed handle the rest.</h1>
<p class="lead">Storefront, order tools, delivery and payouts in one place. Shoppers find you in the Everneed app.</p>
<div class="row" style="margin-top:28px"><a class="btn" href="/create-account">Open your store</a><a class="btn o" href="/pricing">See plans</a></div>
<p class="sm" style="margin-top:14px">Free to apply. You pay commission only when you sell.</p></div>
<div class="mock" aria-hidden="true"><div class="shd"><div class="av"></div><div><b>Ada’s Pantry</b><br><span class="pill ok">Live</span></div></div>
<div class="kpis" style="margin:0"><div><b>24</b><small>Live products</small></div><div><b>3</b><small>In review</small></div></div>
<div class="rw"><span><b>Palm oil 1L</b><small>Order accepted</small></span><span class="pill info">Preparing</span></div><div class="rw"><span><b>Shea butter</b><small>Ready for hub</small></span><span class="pill ok">Ready</span></div></div>
</div></section>
<section class="sec"><div class="w"><div class="stats"><div><b>6 steps</b><small>to apply, saved as you go</small></div><div><b>2 ways</b><small>to deliver: hub or direct</small></div><div><b>Every sale</b><small>written to your ledger</small></div><div><b>6 countries</b><small>with local currency</small></div></div></div></section>
<section class="sec alt"><div class="w"><h2 style="max-width:20ch">Everything a seller needs</h2><div class="g3">${TOOLS.map(function(t){return'<div class="card"><h3>'+t[0]+"</h3><p>"+t[1]+"</p></div>"}).join("")}</div></div></section>
<section class="sec"><div class="w split"><div><h2>Apply in six steps</h2><p class="lead">Stop anytime and carry on later. We review your store and your first products, then you go live.</p>
<ol class="steps"><li><div><b>Your store</b><br><small>Name, tagline, logo and cover</small></div></li><li><div><b>About and location</b><br><small>Categories, state and city</small></div></li><li><div><b>Pickup and delivery</b><br><small>Where items are kept and areas you cover</small></div></li><li><div><b>Payout</b><br><small>The bank account for your earnings</small></div></li><li><div><b>Business and agreement</b><br><small>Details for review</small></div></li></ol></div>
<div class="card"><h3>Shoppers use the app</h3><p>Buyers browse, pay and track deliveries in the Everneed app, with a delivery code that proves each order arrived. Your website tools are for running the store.</p><div class="row" style="margin-top:18px"><a class="btn" href="/early-access">Get early access</a></div></div></div></section>
<section class="sec alt"><div class="w"><h2>Questions</h2><div style="margin-top:20px;max-width:760px">${FAQ()}</div></div></section>
<section class="sec"><div class="w"><div class="band"><h2>Ready to sell?</h2><p>Create your seller account and start your application today.</p><a class="btn" href="/create-account">Open your store</a></div></div></section>`,"","")};
  function FAQ(){return[["Can shoppers buy on the website?","Not at launch. Shoppers use the Everneed app. The website is for sellers and the Everneed team."],["How long does review take?","An admin reviews every store and product. If something needs fixing you see the reason in your dashboard and can resubmit."],["When do I get paid?","Earnings release after a holding period that protects buyers, then payouts go to your bank account."],["What does it cost?","See Plans. New stores get a free trial, and commission applies only when you sell."]].map(function(q){return"<details><summary>"+q[0]+"</summary><p>"+q[1]+"</p></details>"}).join("")}
  V.sell=function(){if(C.me())return{redirect:"/portal"};return pub('<section class="sec"><div class="w"><h1>Sell on Everneed</h1><p class="lead">Apply once. We review, you go live, and you manage products, orders and earnings from your portal.</p><div class="g3"><div class="card"><h3>1. Apply</h3><p>Six short steps, saved as you go.</p></div><div class="card"><h3>2. Get reviewed</h3><p>Approval, or a clear note on what to change.</p></div><div class="card"><h3>3. Sell and get paid</h3><p>Accept orders, hand over for delivery, watch earnings release.</p></div></div><div class="row" style="margin-top:28px"><a class="btn" href="/create-account">Open your store</a><a class="btn o" href="/pricing">See plans</a></div></div></section>',"sell","Sell")};
  V.pricing=function(){return Supa.get("store_plans?select=*").then(function(p){return p||[]},function(){return[]}).then(function(p){
    var cards=p.length?p.map(function(x,i){var price=x.price!=null?x.price:x.price_ngn!=null?x.price_ngn:x.monthly_price;return'<div class="card"><h3>'+esc(x.name||"Plan")+'</h3><p style="font:700 1.8rem var(--font-display);color:var(--text-1)">'+(price!=null?esc(C.money(price))+' <small>/ month</small>':"Free trial")+"</p><p>"+esc(x.description||"Store, products and orders")+'</p><a class="btn s" style="margin-top:16px" href="/create-account">Open your store</a></div>'}).join("")
      :["Starter","Growth","Pro"].map(function(n){return'<div class="card"><h3>'+n+'</h3><p style="font:700 1.5rem var(--font-display);color:var(--text-1)">Announced at launch</p><p>Storefront, product and order tools, ledger and payouts.</p><a class="btn s" style="margin-top:16px" href="/early-access">Get early access</a></div>'}).join("");
    return pub('<section class="sec"><div class="w"><h1>Plans</h1><p class="lead">A store rental plus commission on each sale. Plan prices are managed by the Everneed team and appear here automatically.</p><div class="g3">'+cards+"</div></div></section>","pricing","Plans")})};
  V.help=function(){return pub('<section class="sec"><div class="w"><h1>Help</h1><div style="margin-top:24px;max-width:760px">'+FAQ()+"</div></div></section>","help","Help")};
  V.about=function(){return pub('<section class="sec"><div class="w"><h1>About Everneed</h1><p class="lead">Everneed is a marketplace that treats small sellers like real businesses: their own store, a fair ledger and a delivery process shoppers can trust.</p></div></section>',"about","About")};
  V.appearance=function(){return pub('<section class="sec"><div class="w" style="max-width:760px"><h1 style="font-size:clamp(2rem,5vw,3rem)">Theme and colour</h1><p class="lead">Same modes and palettes as the app.</p><div id="apprw" style="margin-top:24px">'+C.appearance()+"</div></div></section>","","Theme")};
  V["early-access"]=function(){var page=pub('<section class="sec"><div class="w split"><div><h1 style="font-size:clamp(2.2rem,5vw,3.6rem)">Get early access</h1><p class="lead">Tell us who you are and where. We write once, when your country opens.</p></div><div class="card"><form data-form="wl"><label class="lb">Name<input name="name" autocomplete="name"></label><label class="lb">Email<input type="email" name="email" required autocomplete="email"></label><label class="lb">I want to<select name="role"><option value="seller">Sell</option><option value="shopper">Shop</option><option value="both">Both</option></select></label><label class="lb">Country<select name="country">'+Object.keys(CFG.countries).map(function(k){return'<option value="'+k+'">'+CFG.countries[k]+"</option>"}).join("")+'</select></label><label class="lb">What would you sell or buy?<input name="interest" placeholder="Groceries, skincare..."></label>'+(CFG.env==="staging"?'<div id="wl-turnstile" style="margin-top:14px"></div>':"")+'<button class="btn wide" style="margin-top:18px">Join the list</button></form><div id="wlmsg"></div></div></div></section>',"","Early access");page.after=function(){var sel=document.querySelector('[data-form="wl"] select[name="country"]');if(sel&&window.Geo)Geo.detect().then(function(g){if(g.country&&sel.querySelector('option[value="'+g.country+'"]'))sel.value=g.country});if(CFG.env!=="staging")return;wlWidget=null;Turnstile.mount(document.getElementById("wl-turnstile"),"waitlist").then(function(w){wlWidget=w}).catch(function(){C.toast("Security check could not load. Please refresh and try again.",true)})};return page};
  F.wl=function(f,d){var b=f.querySelector("button"),req,args={p_email:d.email,p_name:d.name||null,p_role:d.role,p_country:d.country,p_interest:d.interest||null,p_source:"website"};if(CFG.env==="staging"){try{if(!wlWidget)throw new Error("Security check is still loading");args.token=wlWidget.take()}catch(e){b.disabled=false;C.toast(e.message,true);return}req=Supa.fn("public-forms",Object.assign({action:"waitlist"},args))}else req=Supa.rpcAnon("join_waitlist",args);b.disabled=true;
    req.then(function(){if(wlWidget)wlWidget.reset();document.getElementById("wlmsg").innerHTML='<div class="note"><span><b>You’re on the list.</b>We’ll email you when your country opens.</span></div>';f.reset();b.disabled=false})
    .catch(function(e){if(wlWidget)wlWidget.reset();b.disabled=false;C.toast(e.message||"Could not join the list. Please try again.",true)})};
  /* Unified Everneed account access: welcoming shopping story + progressive account steps. */
  function roleRoute(profile){
    var role=String(profile&&profile.role||"customer").toLowerCase();
    if(role==="admin")return "/admin";
    if(role==="merchant"||role==="seller")return "/portal";
    return "/account";
  }
  function googleIcon(){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.72-.06-1.42-.18-2.09H12v3.96h5.38a4.6 4.6 0 0 1-2 3.02v2.47h3.24c1.9-1.75 2.98-4.33 2.98-7.36z"/><path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.41l-3.24-2.47c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.06v2.55A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.41 13.96a6 6 0 0 1 0-3.92V7.49H3.06a10 10 0 0 0 0 9.02z"/><path fill="#EA4335" d="M12 5.92c1.47 0 2.78.5 3.82 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.94 5.49l3.35 2.55C7.2 7.68 9.4 5.92 12 5.92z"/></svg>'}
  function socialOptions(){
    var providers=[["google","Google"],["apple","Apple"],["facebook","Facebook"],["tiktok","TikTok"]];
    return '<div class="auth-social" aria-label="Other sign-in options">'+providers.map(function(p){
      var icon=p[0]==="google"?googleIcon():p[0]==="tiktok"?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.4 2.2 1.8 3.6 4.1 3.8v3c-1.6 0-3-.5-4.1-1.3v6.3c0 3.4-2.4 5.7-5.6 5.7A5.5 5.5 0 0 1 5.5 15c0-3.2 2.7-5.6 6-5.4v3.1c-1.5-.3-2.9.7-2.9 2.3 0 1.4 1 2.4 2.4 2.4 1.5 0 2.5-1.1 2.5-2.9V3h3.1Z"/></svg>':p[0]==="apple"?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.37 12.2c.02 2.18 1.91 2.9 1.93 2.91-.02.05-.3 1.03-.99 2.04-.6.88-1.22 1.75-2.2 1.77-.96.02-1.27-.57-2.37-.57s-1.45.55-2.36.59c-.95.04-1.68-.95-2.29-1.82-1.25-1.8-2.2-5.08-.92-7.3.64-1.1 1.78-1.8 3.02-1.82.94-.02 1.83.63 2.4.63.58 0 1.66-.78 2.8-.67.48.02 1.84.19 2.71 1.46-.07.04-1.62.95-1.6 2.78M14.53 6.77c.5-.6.83-1.44.74-2.27-.72.03-1.6.48-2.12 1.08-.47.54-.88 1.4-.77 2.22.8.06 1.64-.4 2.15-1.03"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.6-1.56h1.7V3.14c-.3-.04-1.34-.14-2.55-.14-2.52 0-4.25 1.54-4.25 4.38V9.6H7.15v3.2H10V21z"/></svg>';
      return '<button type="button" class="auth-social-button is-unavailable" data-auth-provider="'+p[0]+'" aria-disabled="true"><span class="auth-social-icon">'+icon+'</span><span>'+p[1]+'</span></button>';
    }).join("")+'</div>';
  }
  /* Pending email-code step survives minimising to the mailbox, tab discard and
     reload: only flow metadata is kept (email, flow, resend/expiry timing),
     never the code, password or any token. Short expiry matches the code. */
  var PENDING_KEY="en_pending_auth_code",PENDING_MS=10*60*1000;
  function pendingSave(state,up){
    if(!state||!state.verifying||!state.email)return;
    try{localStorage.setItem(PENDING_KEY,JSON.stringify({v:1,email:state.email,flow:state.flow,up:!!up,coolUntil:state.coolUntil||0,expiresAt:Date.now()+PENDING_MS}))}catch(e){}
  }
  function pendingClear(){try{localStorage.removeItem(PENDING_KEY)}catch(e){}}
  function pendingLoad(){
    try{
      var raw=localStorage.getItem(PENDING_KEY);if(!raw)return null;
      var d=JSON.parse(raw);
      if(!d||d.v!==1||!d.email||["recovery","email","signup"].indexOf(d.flow)<0||!(d.expiresAt>Date.now())){pendingClear();return null}
      return d;
    }catch(e){return null}
  }
  function authPage(up){
    var steps=up?["Your details","Email address","Password","Review details"]:["Email address","How to continue","Password"];
    var state={step:0,name:"",email:"",pw:"",pw2:"",verifying:false,flow:"signup",ts:null,coolUntil:0,route:null,provider:null,looking:false};
    if(Supa.uid())pendingClear();
    else{var pending=pendingLoad();if(pending){state.email=pending.email;state.flow=pending.flow;state.coolUntil=pending.coolUntil||0;state.verifying=true;state.step=0}}
    function input(label,type,placeholder,autocomplete,value,attrs){
      var field='<input id="auth-current" type="'+type+'" value="'+esc(value||"")+'" placeholder="'+placeholder+'" autocomplete="'+autocomplete+'" '+(type==="email"?'inputmode="email"':'')+' '+(attrs||"")+' required>';
      if(type==="password")field='<div class="auth-password-control">'+field+'<button type="button" class="auth-eye" data-auth-eye aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/></svg></button></div>';
      return '<label class="auth-field"><span>'+label+'</span>'+field+'</label>';
    }
    function productItems(){return [
        ["serum","Skincare","https://img.magnific.com/premium-psd/golden-serum-dropper-bottle-skincare-beauty-products_84443-66236.jpg?q=80&semt=ais_hybrid&w=740"],
        ["audio","Electronics","https://images.rawpixel.com/image_png_800/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDI0LTA5L3Jhd3BpeGVsb2ZmaWNlNl9pbWFnZV9vZl9hX21vZGVybl93aXJlbGVzc19ibGFja19oZWFkcGhvbmVfbWluaV9lYzY2MDgzZS04ZTZjLTRmMjEtOTc3Ny05YTg2YzdmMzQ2ZmYucG5n.png"],
        ["watch","Accessories","https://images.rawpixel.com/image_800/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDIzLTA5L3NtYWxsZGVzaWduY29tcGFueTAxX21lbnNfd2F0Y2hfaXNvbGF0ZWRfd2hpdGVfYmFja2dyb3VuZF81NmQwNmEzMS01YWRkLTRlZjYtOGY1My01MjY5NDg0NmVjMWFfMS5qcGc.jpg"],
        ["sneaker","Fashion","https://productshotai.app/images/productshot/free-image-tools/remove-background/workbench/default-after.webp"]
      ]}
    function productWave(){
      var items=productItems();
      return '<div class="auth-product-showcase"><h1 class="auth-showcase-title">Everyday finds</h1><div class="auth-product-wave" aria-label="Real product showcase"><svg class="auth-wave-connector" viewBox="0 0 900 120" preserveAspectRatio="none" aria-hidden="true"><path d="M8 62 C110 62 120 12 225 12 S340 108 450 108 S565 12 675 12 S790 62 892 62"/></svg>'+items.map(function(x,i){return '<div class="auth-product-tile product-'+x[0]+'"><div class="auth-product-art"><img src="'+x[2]+'" alt="'+x[1]+' product" loading="eager" decoding="async"></div><span class="auth-product-tag">'+x[1]+'</span></div>'}).join("")+'</div></div>';
    }
    function panel(){
      if(state.flow==="newpw")return '<div class="auth-step"><h2>Choose a new password.</h2>'+input("New password","password","At least 8 characters","new-password","")+'<div class="auth-step-actions"><span></span><button class="btn auth-primary" type="submit">Save password</button></div></div>';
      if(state.verifying){
        return '<div class="auth-progress"><div class="auth-progress-top"><span>Email confirmation</span><span>VERIFY</span></div><div class="auth-progress-track"><i style="width:100%"></i></div></div>'
          +'<div class="auth-step"><span class="auth-step-kicker">ONE LAST STEP</span><h2>Check your inbox.</h2><p class="auth-intro">'+(state.flow==="recovery"?"If <strong>"+esc(state.email)+"</strong> has an account, we sent a code to it. Enter it to choose a new password.":"We sent a code to <strong>"+esc(state.email)+"</strong>. Enter it to continue.")+'</p>'
          +input("6-digit email code","text","Enter confirmation code","one-time-code","","inputmode=\"numeric\" maxlength=\"6\" pattern=\"[0-9]{6}\"")
          +'<div class="auth-step-actions"><button class="btn o" type="button" data-auth-back>Back</button><button class="btn auth-primary" type="submit">Confirm email <span aria-hidden="true">→</span></button></div>'
          +'<div class="auth-resend-row"><span>No code?</span><button type="button" class="auth-text-button" data-auth-resend'+(Date.now()<state.coolUntil?" disabled":"")+'>Resend code'+(Date.now()<state.coolUntil?" ("+Math.ceil((state.coolUntil-Date.now())/1000)+"s)":"")+'</button></div>'+(state.flow==="signup"?'<p class="auth-verify-note">Already have an account with this email? Continue with Google below, or set a password for the same account instead.</p><div class="auth-resend-row"><button type="button" class="auth-text-button" data-auth-set-password>Set a password instead (we email a code first)</button></div>':"")+'<p class="auth-verify-note">Check spam too.</p></div>';
      }
      if(!up&&state.step===1){
        var names={google:"Google",apple:"Apple",facebook:"Facebook",tiktok:"TikTok"};
        var pname=names[state.provider]||"Google";
        var strip=productItems();
        var head=state.route==="unknown"
          ?'<div class="ac-g"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></div><h2>We could not find <em>that email</em></h2><p class="ac-copy">There is no Everneed account for <strong>'+esc(state.email)+'</strong> yet. Create your account, or go back and check the email address.</p>'
          :'<div class="ac-g">'+googleIcon()+'</div><h2>Your account uses <em>'+pname+'</em></h2><p class="ac-copy">You created your Everneed account with '+pname+', so continue with '+pname+' or create a password for the same account.</p>';
        var actions=state.route==="unknown"
          ?'<a class="ac-button" href="/create-account"><span></span><span>Create an account</span><span aria-hidden="true">→</span></a><button type="button" class="ac-button" data-auth-back><span></span><span>Try another email</span><span aria-hidden="true">→</span></button>'
          :'<button type="button" class="ac-button" data-auth-provider-choice><span class="ac-button-g">'+googleIcon()+'</span><span>Continue with '+pname+'</span><span aria-hidden="true">→</span></button><button type="button" class="ac-button" data-auth-set-password><span></span><span>Create a password instead</span><span aria-hidden="true">→</span></button>';
        return '<div class="ac-screen">'
          +'<button type="button" class="ac-back" data-auth-back aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>'
          +'<div class="ac-brand"><img src="/favicon.svg" alt="" width="44" height="44"><span><b>everneed</b><small>by Connexa</small></span></div>'
          +'<div class="ac-card">'+head
          +'<div class="ac" role="group" aria-label="How to continue">'+actions+'</div>'
          +(state.route==="unknown"?"":'<div class="ac-info"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span><b>We’ll email you a code first</b><small>For your security, we’ll send a one-time verification code to your email before you continue.</small></span></div>'
          +'<div class="ac-steps"><span><i><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></i>Check inbox</span><span><i>•••</i>Enter code</span><span><i><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg></i>You’re in</span></div>'
          +'<div class="ac-alt"><button type="button" class="auth-text-button" data-auth-password>I have a password</button><button type="button" class="auth-text-button" data-auth-code>Email me a sign-in code instead</button></div>')
          +'</div>'
          +'<div class="ac-strip" aria-hidden="true">'+strip.map(function(x){return '<img src="'+x[2]+'" alt="" loading="lazy" decoding="async">'}).join("")+'</div>'
          +'<p class="ac-foot">everneed <span>by Connexa</span></p></div>';
      }
      var i=state.step,content="",hint="";
      if(up){
        if(i===0){content=input("Your name","text","Full name","name",state.name);hint="Let’s start with the name you use."}
        if(i===1){content=input("Email address","email","you@example.com","email",state.email);hint="We’ll send a one-time confirmation code to this address."}
        if(i===2){content=input("Create a password","password","At least 8 characters","new-password",state.pw);hint="Use at least 8 characters and keep it private."}
        if(i===3){content='<div class="auth-review-row"><span>Name</span><b>'+esc(state.name)+'</b></div><div class="auth-review-row"><span>Email</span><b>'+esc(state.email)+'</b></div><div class="auth-review-row"><span>Password</span><b>••••••••</b></div>';hint="Review your details before creating your account."}
      }else{
        if(i===0){content=input("Email address","email","you@example.com","email",state.email);hint="Use the email address connected to your Everneed account."}
        if(i===2){content=input("Password","password","Enter your password","current-password",state.pw)+'<div class="auth-resend-row"><button type="button" class="auth-text-button" data-auth-forgot>Forgot your password?</button><button type="button" class="auth-text-button" data-auth-code>Email me a sign-in code instead</button></div>';hint="Your Everneed account works for shopping and selling."}
      }
      var last=i===steps.length-1;
      return '<div class="auth-progress"><div class="auth-progress-top"><span>'+steps[i]+'</span><span>'+String(i+1).padStart(2,"0")+' / '+String(steps.length).padStart(2,"0")+'</span></div><div class="auth-progress-track"><i style="width:'+((i+1)/steps.length*100)+'%"></i></div></div>'
        +'<div class="auth-step"><span class="auth-step-kicker">'+(up?"CREATE YOUR ACCOUNT":"YOUR EVERNEED ACCOUNT")+'</span><h2>'+(up?["Let’s get started.","Where should we reach you?","Secure your account.","Everything look right?"][i]:["Welcome back.","How do you want to continue?","Enter your password."][i])+'</h2><p class="auth-intro">'+hint+'</p>'+content
        +'<div class="auth-step-actions">'+(i>0?'<button class="btn o" type="button" data-auth-back>Back</button>':'<span class="auth-action-spacer" aria-hidden="true"></span>')
        +(last?'<button class="btn auth-primary" type="submit">'+(up?"Create account":"Sign in")+' <span aria-hidden="true">→</span></button>':(!up&&i===1?'<span class="auth-action-spacer" aria-hidden="true"></span>':'<button class="btn auth-primary" type="button" data-auth-next>Continue <span aria-hidden="true">→</span></button>'))+'</div></div>';
    }
    var switcher=up?'Already have an account? <a href="/sign-in">Sign in</a>':'New to Everneed? <a href="/create-account">Create an account</a>';
    var form='<form class="auth-form" data-form="auth" data-mode="'+(up?"up":"in")+'" novalidate>'
      +'<input type="hidden" name="name"><input type="hidden" name="email"><input type="hidden" name="pw"><input type="hidden" name="pw2"><input type="hidden" name="otp">'
      +'<div id="auth-stage" aria-live="polite">'+panel()+'</div>'+(CFG.env==="staging"&&CFG.turnstileSitekey?'<div id="auth-turnstile"></div>':"")+'</form>';
    var html='<main class="auth-experience"><div class="w auth-page-wrap"><header class="auth-topbar"><a class="auth-logo" href="/"><img src="/favicon.svg" alt="Everneed" width="34" height="34"><span>Everneed</span></a></header>'
      +'<section class="auth-intro-area">'+productWave()+'</section><section class="auth-form-area"><div class="auth-entry-head"><h2>'+(up?"Create your account":"Sign in")+'</h2></div>'
      +'<div class="auth-entry-card">'+form+'<div class="auth-social-divider"><span>Or continue with</span></div>'+socialOptions()+'<p class="auth-switch">'+switcher+'</p></div></section></div></main>';
    var page={layout:"auth",html:html,title:up?"Create account":"Sign in"};
    page.after=function(){
      var stage=document.getElementById("auth-stage"),formEl=document.querySelector('[data-form="auth"]');
      function sync(){["name","email","pw","pw2","otp"].forEach(function(k){var el=formEl.querySelector('[name="'+k+'"]');if(el)el.value=state[k]})}
      function render(){stage.innerHTML=panel();var exp=formEl.closest(".auth-experience");if(exp)exp.classList.toggle("is-oc",!up&&state.step===1&&!state.verifying);var input=stage.querySelector("#auth-current");if(input)input.focus({preventScroll:true})}
      activeAuth={showVerify:function(){state.verifying=true;state.step=0;pendingSave(state,up);formEl.setAttribute("data-mode","verify");render()},state:state};formEl.__authState=state;formEl.__authRender=render;
      if(state.verifying)formEl.setAttribute("data-mode","verify");
      render();
      function restorePending(){
        if(!activeAuth||activeAuth.state!==state||state.verifying||Supa.uid())return;
        var d=pendingLoad();if(!d)return;
        state.email=d.email;state.flow=d.flow;state.coolUntil=d.coolUntil||0;state.verifying=true;state.step=0;
        formEl.setAttribute("data-mode","verify");render();
      }
      window.addEventListener("pageshow",restorePending);
      document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")restorePending()});
      window.addEventListener("pagehide",function(){if(activeAuth&&activeAuth.state===state)pendingSave(state,up)});
      setTimeout(function(){
        if(!activeAuth||activeAuth.state!==state||!state.verifying)return;
        if(!pendingLoad()){state.verifying=false;formEl.setAttribute("data-mode",up?"up":"in");state.step=up?1:0;render()}
      },PENDING_MS+1000);
      if(CFG.env==="staging"&&CFG.turnstileSitekey&&window.Turnstile)Turnstile.mount(document.getElementById("auth-turnstile"),"auth").then(function(w){state.ts=w}).catch(function(){C.toast("Security check could not load.",true)});
      formEl.__captcha=function(){if(CFG.env!=="staging"||!CFG.turnstileSitekey)return undefined;if(!state.ts)throw new Error("Complete the security check");return state.ts.take()};
      var social=document.querySelector(".auth-social");
      if(social){
        Supa.authSettings().then(function(settings){
          var enabled=settings&&settings.external||{};
          social.querySelectorAll("[data-auth-provider]").forEach(function(button){
            var provider=button.getAttribute("data-auth-provider"),available=enabled[provider]===true;
            button.classList.toggle("is-available",available);button.classList.toggle("is-unavailable",!available);
            button.setAttribute("aria-disabled",available?"false":"true");
          });
        }).catch(function(){});
        social.addEventListener("click",function(e){
          var button=e.target.closest("[data-auth-provider]");if(!button)return;
          var provider=button.getAttribute("data-auth-provider");
          if(!button.classList.contains("is-available")){C.toast(provider.charAt(0).toUpperCase()+provider.slice(1)+" sign-in is not available yet. Use email and password for now.",true);return}
          var url=CFG.supabase.url.replace(/\/$/,"")+"/auth/v1/authorize?provider="+encodeURIComponent(provider)+"&redirect_to="+encodeURIComponent(location.origin+"/sign-in")+"&apikey="+encodeURIComponent(CFG.supabase.key);
          location.href=url;
        });
      }
      stage.addEventListener("click",function(e){
        if(e.target.closest("[data-auth-provider-choice]")){var g=social&&social.querySelector('[data-auth-provider="'+(state.provider||"google")+'"]');if(g)g.click();return}
        if(e.target.closest("[data-auth-password]")){state.step=2;render();return}
        var eye=e.target.closest("[data-auth-eye]");
        if(eye){var password=stage.querySelector("#auth-current");if(password){var show=password.type==="password";password.type=show?"text":"password";eye.setAttribute("aria-pressed",show?"true":"false");eye.setAttribute("aria-label",show?"Hide password":"Show password");eye.classList.toggle("is-visible",show)}return}
        var back=e.target.closest("[data-auth-back]"),next=e.target.closest("[data-auth-next]"),resend=e.target.closest("[data-auth-resend]");
        if(back){if(state.verifying){pendingClear();state.verifying=false;formEl.setAttribute("data-mode",up?"up":"in");state.step=up?1:0}else if(!up&&state.step===2&&state.route==="password")state.step=0;else state.step=Math.max(0,state.step-1);render();return}
        if(resend||e.target.closest("[data-auth-code],[data-auth-forgot],[data-auth-set-password]")){
          if(Date.now()<state.coolUntil){C.toast("Please wait a moment.",true);return}
          var tok;try{tok=formEl.__captcha()}catch(e2){C.toast(e2.message,true);return}
          if(!resend)state.flow=e.target.closest("[data-auth-forgot],[data-auth-set-password]")?"recovery":"email";
          state.coolUntil=Date.now()+60000;
          var t0=Date.now();
          (state.flow==="recovery"?Supa.recoverOtp(state.email,tok):state.flow==="email"?Supa.emailOtp(state.email,tok):Supa.resendSignup(state.email,tok))
          .catch(function(){return null}).then(function(){var wait=state.flow==="recovery"?Math.max(0,800-(Date.now()-t0)):0;return new Promise(function(r){setTimeout(r,wait)})}).then(function(){if(state.ts)state.ts.reset();state.verifying=true;pendingSave(state,up);formEl.setAttribute("data-mode","verify");render();C.toast("If that email has an account, a code is on its way.");setTimeout(render,60000)});return}
        if(next){
          var el=stage.querySelector("#auth-current"),value=el.value.trim();
          if(!el.reportValidity())return;
          if(up&&state.step===0)state.name=value;
          if((up&&state.step===1)||(!up&&state.step===0)){if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)){el.setCustomValidity("Enter a valid email address.");el.reportValidity();el.setCustomValidity("");return}state.email=value.toLowerCase()}
          if((up&&state.step===2)||(!up&&state.step===2))state.pw=value;
          if(!up&&state.step===0){
            if(state.looking)return;state.looking=true;next.disabled=true;next.textContent="Checking…";
            var tok2;try{tok2=formEl.__captcha()}catch(e3){state.looking=false;next.disabled=false;C.toast(e3.message,true);render();return}
            Supa.fn("public-forms",{action:"auth_lookup",email:state.email,token:tok2}).then(function(r){
              var d=r&&r.data||{};state.route=d.route;state.provider=d.provider||null;
              state.step=d.route==="password"?2:1;
            }).catch(function(){state.route="password";state.provider=null;state.step=2;C.toast("We could not check that email. Enter your password, or use another option below.",true)})
            .then(function(){state.looking=false;if(state.ts)state.ts.reset();sync();render()});
            return;
          }
          state.step++;sync();render();
        }
      });
      stage.addEventListener("keydown",function(e){if(e.key==="Enter"&&stage.querySelector("[data-auth-next]")){e.preventDefault();stage.querySelector("[data-auth-next]").click()}});
      formEl.addEventListener("submit",function(e){
        var el=stage.querySelector("#auth-current"),value=el?el.value.trim():"";
        if(state.flow==="newpw"){state.pw=value;sync();return}
        if(state.verifying){state.otp=value;sync();return}
        if(up&&state.step===3){state.pw2=state.pw}
        if(!up&&state.step===2)state.pw=value;
        sync();
      });
    };
    return page;
  }
  V.login=function(p){var up=p[0]==="new";if(Supa.uid()){Supa.profile().then(function(profile){C.go(roleRoute(profile),true)}).catch(function(){C.go("/account",true)})}return authPage(up)};
  /* The greeting depends on whether this person has seen the welcome page before. The flag lives on their Everneed account (welcomed_at),
     so it is the same on every device and for Google sign-ups, and a returning person never sees "welcome" twice. */
  function firstName(user,profile){
    var md=(user&&user.user_metadata)||{},n=String((profile&&(profile.name||profile.full_name))||md.full_name||md.name||"").trim();
    return n?n.split(/\s+/)[0]:"";
  }
  function dayPart(){var h=new Date().getHours();return h<12?"Good morning":h<18?"Good afternoon":"Good evening"}
  V.account=function(){
    if(!Supa.uid())return{redirect:"/sign-in"};
    return Supa.user().catch(function(){return null}).then(function(user){
      var md=(user&&user.user_metadata)||{},first=!md.welcomed_at,nm=firstName(user,C.me()),
        head=first?("Welcome to Everneed"+(nm?", "+esc(nm):"")+"."):(dayPart()+(nm?", "+esc(nm):"")+"."),
        kick=first?"Your Everneed account is ready":"Welcome back",
        lead=first?"Your Everneed account is ready. Shopping takes place in the Everneed mobile app, while store tools are available to sellers with the appropriate access."
                  :"Good to see you again. Shopping happens in the Everneed app. Here is what you can do on the website.",
        page=pub('<section class="sec"><div class="w" style="max-width:760px">'
        +'<span class="pillx"><i></i>'+kick+'</span><h1 style="margin-top:18px">'+head+'</h1>'
        +'<p class="lead">'+lead+'</p>'
        +'<div class="g2" style="margin-top:28px"><div class="card"><h3>Shop with Everneed</h3><p>Discover products from independent stores in the mobile app. The website will show official download options when they are published.</p><a class="btn" style="margin-top:16px" href="/shop">About the app</a></div>'
        +'<div class="card"><h3>Open a store</h3><p>Interested in selling? Start with your existing Everneed account. Store approval is a separate process.</p><a class="btn o" style="margin-top:16px" href="/portal/apply">Explore seller application</a></div></div>'
        +'<div class="row" style="margin-top:24px"><button class="btn o" data-act="out">Sign out</button></div></div></section>',"","My account");
      if(first)page.after=function(){Supa.setUserData({welcomed_at:new Date().toISOString()}).catch(function(){})};
      return page;
    });
  };
  V.shop=function(){
    return pub('<section class="sec"><div class="w" style="max-width:760px"><span class="pillx"><i></i>Everneed mobile app</span>'
      +'<h1 style="margin-top:18px">The marketplace lives in the app.</h1>'
      +'<p class="lead">Browse stores, discover products, manage your cart and place orders in the Everneed mobile app. We will publish official download links here when a release is available.</p>'
      +'<div class="note" style="margin-top:24px"><span><b>App release information</b>Official download options are not being displayed until they are verified and publicly available.</span></div>'
      +'<div class="row" style="margin-top:22px"><a class="btn" href="/create-account">Create an account</a><a class="btn o" href="/sell">For sellers</a></div></div></section>',"","Shop in the app");
  };
  F.auth=function(f,d){
    var mode=f.dataset.mode||"in",state=f.__authState||{},b=f.querySelector('button[type="submit"]');
    if(state.flow==="newpw"||mode==="verify"){
      if(state.flow==="newpw"){
        if(String(d.pw||"").length<8){C.toast("Use at least 8 characters.",true);return}
        if(b)b.disabled=true;
        Supa.setPassword(d.pw).then(function(){pendingClear();return Supa.profile().catch(function(){return{}})}).then(function(pr){C.reset();location.href=roleRoute(pr)})
        .catch(function(){if(b)b.disabled=false;C.toast("Could not save that password.",true)});return;
      }
      var code=String(d.otp||"").trim(),em=String(d.email||state.email||"").trim();
      if(!/^\d{6}$/.test(code)){C.toast("Enter the 6-digit code from your email.",true);return}
      if(b)b.disabled=true;
      (state.flow==="recovery"?Supa.verifyRecovery(em,code):state.flow==="email"?Supa.verifyEmail(em,code):Supa.verifySignup(em,code))
      .then(function(){
        pendingClear();
        if(state.flow==="recovery"){state.flow="newpw";state.verifying=false;if(b)b.disabled=false;if(f.__authRender)f.__authRender();return null}
        return Supa.profile().catch(function(){return{}});
      }).then(function(pr){if(pr){C.reset();location.href=roleRoute(pr)}})
      .catch(function(){if(b)b.disabled=false;C.toast("That code is not right, or it has expired.",true)});
      return;
    }
    if(mode==="up"&&String(d.pw||"")!==String(d.pw2||"")){C.toast("The passwords do not match. Please try again.",true);return}
    if(!d.email||!d.pw||(mode==="up"&&!d.name)){C.toast("Please complete the required details.",true);return}
    if(b)b.disabled=true;
    var email=String(d.email).trim().toLowerCase();
    var tok;try{tok=f.__captcha?f.__captcha():undefined}catch(e){if(b)b.disabled=false;C.toast(e.message,true);return}
    var req=mode==="up"?Supa.signUp(email,d.pw,{name:String(d.name).trim()},tok):Supa.signIn(email,d.pw,tok);
    req.then(function(r){
      if(mode==="up"&&r&&r.confirm){
        state.email=email;state.flow="signup";state.coolUntil=Date.now()+60000;state.verifying=true;state.step=0;pendingSave(state,mode==="up");f.dataset.mode="verify";
        if(b)b.disabled=false;
        if(f.__authRender)f.__authRender();
        return;
      }
      pendingClear();
      return Supa.profile().then(function(profile){
        C.reset();location.href=roleRoute(profile);
      });
    }).catch(function(err){
      if(state.ts)state.ts.reset();
      if(b)b.disabled=false;
      var msg=err.message||"We couldn’t complete that request. Please try again.";
      if(/not confirmed|email.*confirm/i.test(msg)&&state.email){
        state.flow="signup";state.verifying=true;state.step=0;pendingSave(state,mode==="up");f.dataset.mode="verify";
        if(f.__authRender)f.__authRender();
        C.toast("Your email still needs confirmation. Enter the code we sent or request a new one.",true);
        return;
      }
      C.toast(msg,true);
    });
  };
})();
