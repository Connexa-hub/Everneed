/* Small Supabase client (Auth, REST, Storage) for the website. Same project and same rules as the app. */
(function(){
  var C=CFG.supabase,U=C.url.replace(/\/$/,""),K=C.key,sess=null,KEY=(typeof window!=="undefined"&&window.EV_SESSION_KEY)||"en_web_sess";
  try{sess=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
  function save(j,inheritUid){if(j&&j.access_token){var uid=null;try{uid=JSON.parse(atob(j.access_token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).sub||null}catch(e){}uid=uid||(j.user&&j.user.id)||(inheritUid&&sess&&sess.uid)||null;sess={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+(j.expires_in||3600)*1000,uid:uid};try{localStorage.setItem(KEY,JSON.stringify(sess))}catch(e){}}return j}
  function saveHashSession(){
    var rawHash=location.hash||"",p;
    if(rawHash.indexOf("#access_token=")!==0)return;
    try{
      p=new URLSearchParams(rawHash.slice(1));
      var token=p.get("access_token"),refresh=p.get("refresh_token"),expires=+(p.get("expires_in")||3600);
      if(!token)return;
      var payload=JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
      sess={access_token:token,refresh_token:refresh,expires_at:Date.now()+expires*1000,uid:payload.sub||null};
      try{localStorage.setItem(KEY,JSON.stringify(sess))}catch(e){}
      history.replaceState(null,"",location.pathname+location.search+(p.get("type")==="signup"?"#/account":""));
    }catch(e){}
  }
  saveHashSession();
  function captureAuthCallback(){try{var h=location.hash.replace(/^#/,"");if(!h||h.indexOf("access_token=")<0)return;var p=new URLSearchParams(h),access=p.get("access_token"),refresh=p.get("refresh_token"),expires=Number(p.get("expires_in")||3600),uid=null;if(access){try{var part=access.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");uid=JSON.parse(atob(part)).sub||null}catch(e){}save({access_token:access,refresh_token:refresh,expires_in:expires,user:{id:uid}});history.replaceState(null,"",location.pathname+location.search)}}catch(e){}}
  captureAuthCallback();
  function raw(path,o){o=o||{};var h={apikey:K,"Content-Type":"application/json",Authorization:"Bearer "+((!o.anon&&sess&&sess.access_token)||K)};for(var k in (o.h||{}))h[k]=o.h[k];
    return fetch(U+path,{method:o.m||"GET",headers:h,body:o.b===undefined?undefined:JSON.stringify(o.b)}).then(function(r){return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null}catch(e){}
      if(!r.ok){var er=new Error((j&&(j.msg||j.message||j.error_description||j.error))||"Request failed ("+r.status+")");er.status=r.status;throw er}return j})})}
  /* Shared session: adopt newest stored copy (refresh tokens are single use). */
  function adopt(){try{var s=JSON.parse(localStorage.getItem(KEY)||"null");if(s&&s.access_token&&(!sess||(s.uid===sess.uid&&(s.expires_at||0)>(sess.expires_at||0))))sess=s}catch(e){}}
  /* One refresh at a time; adopt newer stored session if ours was already used. */
  var inflight=null;
  function stored(){try{return JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){return null}}
  function dead(e){return!!e&&(e.status===400||e.status===401||e.status===403)} /* the server refused the token. Offline or a 5xx is NOT a reason to sign out */
  function refreshOnce(){
    if(inflight)return inflight;adopt();
    if(!sess||!sess.refresh_token)return Promise.reject(new Error("no session"));
    var rt=sess.refresh_token;
    inflight=raw("/auth/v1/token?grant_type=refresh_token",{m:"POST",b:{refresh_token:rt},anon:1}).then(function(j){return save(j,true)},function(e){
      var s=stored();if(s&&s.access_token&&s.refresh_token&&s.refresh_token!==rt&&(!sess||s.uid===sess.uid)){sess=s;return s}
      throw e}).then(function(v){inflight=null;return v},function(e){inflight=null;throw e});
    return inflight}
  /* 401: refresh once and retry; refused session is dropped (en:session-lost). */
  function lost(){sess=null;try{localStorage.removeItem(KEY)}catch(e){}try{window.dispatchEvent(new Event("en:session-lost"))}catch(e){}}
  function ready(){adopt();if(!sess||sess.expires_at-Date.now()>60000)return Promise.resolve();
    return refreshOnce().catch(function(e){if(dead(e))lost()})} /* otherwise keep the session and let the request run; a 401 below retries */
  function refreshNow(){return refreshOnce()}
  function api(p,o){return ready().then(function(){return raw(p,o)}).catch(function(e){
    if(!e||e.status!==401||!sess||(o&&o._r))throw e;
    return refreshNow().then(function(){var o2={};for(var k in (o||{}))o2[k]=o[k];o2._r=1;return raw(p,o2)},function(e2){if(dead(e2)||(e2&&e2.message==="no session"))lost();throw e})})}
  /* Follow sign-in/out from other tabs. */
  try{window.addEventListener("storage",function(e){if(e.key!==KEY)return;
    if(!e.newValue){if(sess){sess=null;try{window.dispatchEvent(new Event("en:session-lost"))}catch(x){}}return}
    try{var n=JSON.parse(e.newValue);if(n&&n.access_token&&(!sess||(n.expires_at||0)>=(sess.expires_at||0)))sess=n}catch(x){}})}catch(e){}
  var REP={Prefer:"return=representation"};
  function cap(b,t){if(t)b.gotrue_meta_security={captcha_token:t};return b}
  window.Supa={
    uid:function(){return sess&&sess.uid||null},
    token:function(){return ready().then(function(){return sess&&sess.access_token||null})},
    signIn:function(e,p,captcha){return raw("/auth/v1/token?grant_type=password",{m:"POST",b:cap({email:e,password:p},captcha),anon:1}).then(save)},
    signUp:function(e,p,meta,captcha){return raw("/auth/v1/signup",{m:"POST",b:cap({email:e,password:p,data:meta},captcha),anon:1}).then(function(j){return j&&j.access_token?save(j):{confirm:true,email:(j&&j.email)||e}})},
    verifySignup:function(e,token){return raw("/auth/v1/verify",{m:"POST",b:{type:"signup",email:e,token:String(token).replace(/\s/g,"")},anon:1}).then(save)},
    resendSignup:function(e,captcha){return raw("/auth/v1/resend",{m:"POST",b:cap({type:"signup",email:e},captcha),anon:1})},
    emailOtp:function(e,captcha){return raw("/auth/v1/otp",{m:"POST",b:cap({email:e,create_user:true},captcha),anon:1})},
    /* Reset via /recover: reset-password template, type=recovery (not magic-link). */
    recoverOtp:function(e,captcha){return raw("/auth/v1/recover",{m:"POST",b:cap({email:e},captcha),anon:1})},
    recoverPassword:function(e,redirect,captcha){var b={email:e};if(captcha)b.gotrue_meta_security={captcha_token:captcha};return raw("/auth/v1/recover"+(redirect?"?redirect_to="+encodeURIComponent(redirect):""),{m:"POST",b:b,anon:1})},
    verifyEmail:function(e,token){return raw("/auth/v1/verify",{m:"POST",b:{type:"email",email:e,token:String(token).replace(/\s/g,"")},anon:1}).then(save)},
    verifyRecovery:function(e,token){return raw("/auth/v1/verify",{m:"POST",b:{type:"recovery",email:e,token:String(token).replace(/\s/g,"")},anon:1}).then(save)},
    verifyTokenHash:function(hash,type){return raw("/auth/v1/verify",{m:"POST",b:{type:type,token_hash:hash},anon:1}).then(save)},
    setPassword:function(pw){return api("/auth/v1/user",{m:"PUT",b:{password:pw}})},
    authSettings:function(){return raw("/auth/v1/settings",{anon:1})},
    /* Signed-in Auth user. */
    user:function(){return api("/auth/v1/user")},
/* Merge user metadata keys. */
    setUserData:function(d){return api("/auth/v1/user",{m:"PUT",b:{data:d}})},
    /* Sign out this device only. */
    out:function(){if(sess&&sess.access_token){try{raw("/auth/v1/logout?scope=local",{m:"POST"}).catch(function(){})}catch(e){}}sess=null;try{localStorage.removeItem(KEY)}catch(e){}},
    get:function(p){return api("/rest/v1/"+p)},
    insert:function(t,o){return api("/rest/v1/"+t,{m:"POST",b:o,h:REP})},
    patch:function(t,id,p){return api("/rest/v1/"+t+"?id=eq."+encodeURIComponent(id),{m:"PATCH",b:p,h:REP})},
    patchBy:function(t,c,v,p){return api("/rest/v1/"+t+"?"+c+"=eq."+encodeURIComponent(v),{m:"PATCH",b:p,h:REP})},
    rpc:function(f,a){return api("/rest/v1/rpc/"+f,{m:"POST",b:a||{}})},
    rpcAnon:function(f,a){return raw("/rest/v1/rpc/"+f,{m:"POST",b:a||{},anon:1})},
    fn:function(n,b){return api("/functions/v1/"+n,{m:"POST",b:b||{}})},
    profile:function(){return api("/rest/v1/profiles?id=eq."+sess.uid+"&select=*").then(function(r){return r[0]||{}})},
    patchProfile:function(p){return api("/rest/v1/profiles?id=eq."+sess.uid,{m:"PATCH",b:p})},
    upload:function(file,folder){if(file.size>4e6)return Promise.reject(new Error("Image is larger than 4 MB"));
      var ext=(file.type.split("/")[1]||"jpg").replace("jpeg","jpg"),path=folder+"/"+Date.now()+"."+ext;
      return ready().then(function(){return fetch(U+"/storage/v1/object/media/"+path,{method:"POST",headers:{apikey:K,Authorization:"Bearer "+(sess?sess.access_token:K),"Content-Type":file.type||"image/jpeg"},body:file})})
        .then(function(r){if(!r.ok)throw new Error("Image upload failed");return U+"/storage/v1/object/public/media/"+path})}
  };
})();
