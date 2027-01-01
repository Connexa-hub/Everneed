/* Minimal Supabase client (Auth, REST, Storage) over fetch. Inactive until url and key are set in config.js. */
window.Supa=(function(){
  var C=CFG.supabase||{},U=(C.url||"").replace(/\/$/,""),K=C.key||"",sess=S.get("sess",null);
  function on(){return!!(U&&K)}
  function setSess(j){if(j&&j.access_token){sess={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+(j.expires_in||3600)*1000,uid:(j.user&&j.user.id)||(sess&&sess.uid)};S.set("sess",sess)}return j}
  function raw(path,o){o=o||{};var h={apikey:K,"Content-Type":"application/json",Authorization:"Bearer "+((o.anon!==true&&sess&&sess.access_token)||K)};for(var k in (o.h||{}))h[k]=o.h[k];
    var quiet=o.quiet||(!o.m||o.m==="GET"||o.m==="HEAD");if(!quiet)Busy.inc();return fetch(U+path,{method:o.m||"GET",headers:h,body:o.b===undefined?undefined:JSON.stringify(o.b)}).then(function(r){return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null}catch(e){}if(!r.ok){var er=new Error((j&&(j.msg||j.message||j.error_description||j.error))||"Request failed ("+r.status+")");er.status=r.status;throw er}return j})}).then(function(v){if(!quiet)Busy.dec();return v},function(e){if(!quiet)Busy.dec();throw e})}
  /* Refresh tokens are single use (same rules as shared/supa.js, which the seller workspace uses with the same stored session):
     one refresh at a time, newest stored session first, and only a refusal from the server signs the person out, never being offline. */
  var inflight=null,gen=0;
  function adopt(){var s=S.get("sess",null);if(s&&s.access_token&&(!sess||(s.expires_at||0)>(sess.expires_at||0)))sess=s}
  function dead(e){return!!e&&(e.status===400||e.status===401||e.status===403)}
  /* The session is gone (the server refused it, or the person signed out). Bumping gen makes any refresh still in flight
     discard its result, so a late response can never bring a signed-out session back. */
  function drop(){gen++;inflight=null;sess=null;S.set("sess",null)}
  /* The server ended the session: drop it and tell the app so it stops showing a signed-in person. */
  function lost(){var had=!!sess;drop();if(had){try{window.dispatchEvent(new Event("en:session-lost"))}catch(e){}}}
  function refreshOnce(){
    if(inflight)return inflight;adopt();
    if(!sess||!sess.refresh_token)return Promise.reject(new Error("no session"));
    var rt=sess.refresh_token,g=gen,p=raw("/auth/v1/token?grant_type=refresh_token",{m:"POST",b:{refresh_token:rt},anon:true}).then(function(j){
      if(g!==gen)throw new Error("signed out");
      return setSess(j)},function(e){
      if(g!==gen)throw new Error("signed out");
      var s=S.get("sess",null);if(s&&s.access_token&&s.refresh_token&&s.refresh_token!==rt){sess=s;return s}
      throw e}).then(function(v){if(inflight===p)inflight=null;return v},function(e){if(inflight===p)inflight=null;throw e});
    inflight=p;return p}
  function ready(){adopt();if(!sess||sess.expires_at-Date.now()>60000)return Promise.resolve();
    return refreshOnce().catch(function(e){if(dead(e))lost()})}
  /* A 401 with a signed-in session means the access token was rejected (clock skew, revoked, or a refresh that never ran):
     refresh once and repeat the request once. Anonymous calls and calls already repeated are never retried. */
  function api(path,o){return ready().then(function(){return raw(path,o)}).catch(function(e){
    if(!e||e.status!==401||!sess||(o&&(o.anon||o.r1)))throw e;
    var o2={};for(var k in o)o2[k]=o[k];o2.r1=1;
    return refreshOnce().then(function(){return api(path,o2)},function(r){if(dead(r))lost();throw e})})}
  return{
    on:on,ready:ready,sess:function(){return sess},uid:function(){return sess&&sess.uid||null},
    signUp:function(e,p,meta,captcha){var b={email:e,password:p,data:meta};if(captcha)b.gotrue_meta_security={captcha_token:captcha};return raw("/auth/v1/signup",{m:"POST",b:b,anon:true}).then(function(j){if(j&&j.access_token){setSess(j);return j}return{confirm:true}})},
    signIn:function(e,p,captcha){var b={email:e,password:p};if(captcha)b.gotrue_meta_security={captcha_token:captcha};return raw("/auth/v1/token?grant_type=password",{m:"POST",b:b,anon:true}).then(setSess)},
    oauthUrl:function(provider,redirect,challenge){return U+"/auth/v1/authorize?provider="+encodeURIComponent(provider)+"&redirect_to="+encodeURIComponent(redirect)+"&response_type=code&code_challenge="+encodeURIComponent(challenge)+"&code_challenge_method=s256"},
    oauthExchange:function(code,verifier){if(!code||!verifier)return Promise.reject(new Error("Google sign-in verification is missing. Please try again."));return raw("/auth/v1/token?grant_type=pkce",{m:"POST",b:{auth_code:code,code_verifier:verifier},anon:true}).then(setSess)},
    signInIdToken:function(provider,idToken){if(provider!=="google"||!idToken)return Promise.reject(new Error("Google sign-in token is missing. Please try again."));return raw("/auth/v1/token?grant_type=id_token",{m:"POST",b:{provider:provider,id_token:idToken},anon:true}).then(setSess)},
    otp:function(phone){return raw("/auth/v1/otp",{m:"POST",b:{phone:phone},anon:true})},
    verify:function(phone,code){return raw("/auth/v1/verify",{m:"POST",b:{type:"sms",phone:phone,token:code},anon:true}).then(setSess)},
    out:function(){if(sess)raw("/auth/v1/logout",{m:"POST"}).catch(function(){});drop()},
    profile:function(){return api("/rest/v1/profiles?id=eq."+sess.uid+"&select=*").then(function(r){return r[0]||{}})},
    patchProfile:function(p){return api("/rest/v1/profiles?id=eq."+sess.uid,{m:"PATCH",b:p})},
    rpc:function(fn,args){return raw("/rest/v1/rpc/"+fn,{m:"POST",b:args,anon:true})},
    rpcAuth:function(fn,args){return api("/rest/v1/rpc/"+fn,{m:"POST",b:args})},
    /* Password recovery by email code (APP-03) via /recover: never creates an account. */
    /* Reset codes go through /recover so the reset-password template (code + type=recovery link to set-password) is sent, not magic-link. */
    recoverOtp:function(email,captcha){var b={email:email};if(captcha)b.gotrue_meta_security={captcha_token:captcha};return raw("/auth/v1/recover",{m:"POST",b:b,anon:true})},
    verifyRecovery:function(email,code){return raw("/auth/v1/verify",{m:"POST",b:{type:"recovery",email:email,token:String(code).replace(/\s/g,"")},anon:true}).then(setSess)},
    /* Sets the password of the signed-in person (used right after the recovery code signs them in). */
    setPassword:function(pw){return api("/auth/v1/user",{m:"PUT",b:{password:pw}})},
    emailOtp:function(email,captcha){var b={email:email,create_user:true};if(captcha)b.gotrue_meta_security={captcha_token:captcha};return raw("/auth/v1/otp",{m:"POST",b:b,anon:true})},
    verifyEmail:function(email,code){return raw("/auth/v1/verify",{m:"POST",b:{type:"email",email:email,token:code},anon:true}).then(setSess)},
    verifySignup:function(email,code){return raw("/auth/v1/verify",{m:"POST",b:{type:"signup",email:email,token:String(code).replace(/\s/g,"")},anon:true}).then(setSess)},
    resendSignup:function(email,captcha){var b={type:"signup",email:email};if(captcha)b.gotrue_meta_security={captcha_token:captcha};return raw("/auth/v1/resend",{m:"POST",b:b,anon:true})},
    recoverPassword:function(email,redirect,captcha){var b={email:email};if(captcha)b.gotrue_meta_security={captcha_token:captcha};return raw("/auth/v1/recover"+(redirect?"?redirect_to="+encodeURIComponent(redirect):""),{m:"POST",b:b,anon:true})},
    changeEmail:function(email){return api("/auth/v1/user",{m:"PUT",b:{email:email}})},
    reauthenticate:function(){return api("/auth/v1/reauthenticate",{m:"GET"})},
    verifyTokenHash:function(hash,type){return raw("/auth/v1/verify",{m:"POST",b:{type:type,token_hash:hash},anon:true}).then(setSess)},
    verifyReauth:function(email,code){return raw("/auth/v1/verify",{m:"POST",b:{type:"reauthentication",email:email,token:String(code).replace(/\s/g,"")},anon:true}).then(setSess)},
    upsert:function(t,o,conf,ignore){return api("/rest/v1/"+t+"?on_conflict="+conf,{m:"POST",b:o,h:{Prefer:(ignore?"resolution=ignore-duplicates":"resolution=merge-duplicates")+",return=representation"}})},
    fn:function(n,b,q){return api("/functions/v1/"+n,{m:"POST",b:b,quiet:q})},
    q:function(p,m,quiet){return api(p,{m:m||"GET",quiet:quiet})},
    list:function(t){return api("/rest/v1/"+t+"?select=*&order=at.desc")},
    insert:function(t,o){return api("/rest/v1/"+t,{m:"POST",b:o,h:{Prefer:"return=representation"}})},
    patch:function(t,id,p){return api("/rest/v1/"+t+"?id=eq."+encodeURIComponent(id),{m:"PATCH",b:p})},
    patchBy:function(t,col,val,p){return api("/rest/v1/"+t+"?"+col+"=eq."+encodeURIComponent(val),{m:"PATCH",b:p,h:{Prefer:"return=representation"}})},
    del:function(t,id){return api("/rest/v1/"+t+"?id=eq."+encodeURIComponent(id),{m:"DELETE"})},
    upload:function(dataUrl,folder){var b=atob(dataUrl.split(",")[1]),u=new Uint8Array(b.length),i,path=(folder||(sess?sess.uid:"x"))+"/"+Date.now()+".jpg";for(i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
      Busy.inc();return ready().then(function(){return fetch(U+"/storage/v1/object/media/"+path,{method:"POST",headers:{apikey:K,Authorization:"Bearer "+(sess?sess.access_token:K),"Content-Type":"image/jpeg"},body:u})}).then(function(r){if(!r.ok)throw new Error("Image upload failed");return U+"/storage/v1/object/public/media/"+path}).then(function(v){Busy.dec();return v},function(e){Busy.dec();throw e})}
  };
})();
/* When the server ends the session while the app is open, sign the screen out too (the app otherwise notices only on its next load). */
if(window.addEventListener)window.addEventListener("en:session-lost",function(){if(window.A&&A.user&&A.user()){A.signout();A.notify("Your session ended. Please sign in again.","err")}});
