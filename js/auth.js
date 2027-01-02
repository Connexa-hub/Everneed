/* Email-first sign-in: email, then password or code, then profile. Never reveals whether an email is registered. */
window.Auth=(function(){
  var esc=A.esc,ico=A.ico,notify=A.notify,busy=false;
  function shell(ic,t,d,body){return'<div class="onb"><div class="eb big">'+ico(ic,52)+"</div><h1>"+t+'</h1><p class="m">'+d+"</p>"+body+"</div>"}
  var back='<button class="lnk" data-act="aback">Use a different email</button>';
  function googleButton(){return'<button type="button" class="btn o w" data-act="google" style="display:flex;align-items:center;justify-content:center;gap:10px"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.7c3.9-3.6 6-8.9 6-14.9z"/><path fill="#34A853" d="M24 44c5.6 0 10.3-1.9 13.7-5.1l-6.7-5c-1.9 1.3-4.2 2.1-7 2.1-5.4 0-10-3.7-11.6-8.7H3.5v5.2C7 39.4 15 44 24 44z"/><path fill="#FBBC05" d="M12.4 27.3a12 12 0 0 1 0-6.6v-5.2H3.5a20 20 0 0 0 0 17z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9C34.2 5.8 29.5 4 24 4 15 4 7 8.6 3.5 15.5l8.9 5.2c1.6-5 6.2-8.6 11.6-8.6z"/></svg>Continue with Google</button><div class="or"><span>or continue with email</span></div>'}
  function b64url(bytes){var s="";for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
  var nativeGoogleReady=false,nativeGoogleBusy=false;
  function nativeGoogleErrorCode(e){return String(e&&(e.code||e.errorCode||e.error)||"").toUpperCase()}
  function nativeGoogleMessage(e){return String(e&&(e.message||e.error_description)||e||"Google sign-in failed")}
  function nativeGoogleCancelled(e){var c=nativeGoogleErrorCode(e),m=nativeGoogleMessage(e);return /USER[_ -]?(CANCELLED|CANCELED)|SIGN[_ -]?IN[_ -]?CANCELLED/.test(c)||/user cancelled|user canceled|sign in cancelled|sign in canceled/i.test(m)}
  function nativeGoogleAccountReauthFailure(e){var c=nativeGoogleErrorCode(e),m=nativeGoogleMessage(e);return c==="16"||/\[16\].*account reauth failed|account reauth failed/i.test(m)}
  function googleNativeAndroid(){
    if(nativeGoogleBusy)return;
    var plugin=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SocialLogin,clientId=CFG.googleWebClientId||"";
    if(!plugin||typeof plugin.initialize!=="function"||typeof plugin.login!=="function"){notify("Native Google sign-in isn't included in this build yet. Update Everneed and try again.","err");return}
    if(!clientId){notify("Google sign-in is not configured in this build. Please use email sign-in for now.","err");return}
    nativeGoogleBusy=true;
    var init=nativeGoogleReady?Promise.resolve():plugin.initialize({google:{webClientId:clientId}});
    init.then(function(){nativeGoogleReady=true;return plugin.login({provider:"google",options:{}})}).catch(function(e){
      if(!nativeGoogleAccountReauthFailure(e))throw e;
      /* Older v6 plugin builds may not recover Credential Manager error [16] themselves.
         Clear only Google's native provider state, then offer one normal picker retry. */
      var clear=typeof plugin.logout==="function"?plugin.logout({provider:"google"}):Promise.resolve();
      return Promise.resolve(clear).catch(function(){}).then(function(){return plugin.login({provider:"google",options:{}})});
    }).then(function(res){
      var token=res&&res.result&&res.result.idToken;
      if(!token)throw new Error("Google did not return an ID token. Please try again.");
      return Supa.signInIdToken("google",token).then(A.authed);
    }).catch(function(e){
      if(nativeGoogleCancelled(e)){notify("Google sign-in cancelled.");return}
      var code=nativeGoogleErrorCode(e),message=nativeGoogleMessage(e);
      console.warn("Everneed native Google sign-in failed",{code:code,message:message.slice(0,180)});
      if(nativeGoogleAccountReauthFailure(e))notify("Google could not re-authenticate this account. Try choosing the account again, or use email sign-in.","err");
      else notify("Google sign-in failed"+(code?" ["+code+"]":"")+". Please try again or use email sign-in.","err");
    }).then(function(){nativeGoogleBusy=false},function(){nativeGoogleBusy=false});
  }
  function google(){if(A.oauthReset)A.oauthReset();if(!Supa.on()){notify("Sign-in is unavailable while offline.","err");return}
    var platform=window.Capacitor&&Capacitor.getPlatform?Capacitor.getPlatform():"web";
    if(platform==="android"){googleNativeAndroid();return}
    if(!window.crypto||!crypto.subtle||!crypto.getRandomValues||!window.TextEncoder){notify("Secure Google sign-in isn't supported by this browser. Update your browser and try again.","err");return}
    var native=platform!=="web",redirect=native?"com.everneed.store://auth/callback":location.origin+location.pathname;
    var bytes=new Uint8Array(32);crypto.getRandomValues(bytes);var verifier=b64url(bytes);
    crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)).then(function(hash){var challenge=b64url(new Uint8Array(hash));S.set("oauth_pkce",{verifier:verifier,created:Date.now()});var url=Supa.oauthUrl("google",redirect,challenge);
      if(native){var B=Capacitor.Plugins&&Capacitor.Plugins.Browser;if(!B||!B.open){S.set("oauth_pkce",null);notify("Google sign-in is not available in this build yet.","err");return}B.open({url:url}).catch(function(e){S.set("oauth_pkce",null);A.netErr(e)})}
      else location.href=url;
    }).catch(function(e){notify("Could not start secure Google sign-in. Please try again.","err");A.netErr(e)});
  }

  function pasteBtn(){return '<button type="button" class="lnk" data-act="apaste">Paste code</button>'}
  var lastCodeAt=0;
  function coolLeft(){return Math.max(0,60-Math.floor((Date.now()-lastCodeAt)/1000))}
  function resendBtn(act,label){var left=coolLeft();return '<button class="lnk" data-act="'+act+'" data-resend="1"'+(left?' disabled':'')+'>'+(left?label+' ('+left+'s)':label)+'</button>'}
  function startCooldown(){lastCodeAt=Date.now();(function tick(){var left=coolLeft();(document.querySelectorAll?document.querySelectorAll("[data-resend]"):[]).forEach(function(b){b.disabled=!!left;b.textContent=left?b.textContent.replace(/ \(\d+s\)$/,"")+" ("+left+"s)":b.textContent.replace(/ \(\d+s\)$/,"")});if(left&&typeof setTimeout==="function")setTimeout(tick,1000)})()}
  function cooled(){if(coolLeft()){notify("Please wait "+coolLeft()+" seconds before asking for another code.");return true}startCooldown();return false}
  function page(){var a=A.au(),c=A.ctx();
    if(a.step==="confirmed")return shell("mail","Account confirmed","Your Everneed account is ready.",'<button class="btn w" data-act="aweb">Continue</button>');
    if(a.step==="signupcode")return shell("mail","Confirm your account","Enter the 6-digit code we sent to <b>"+esc(a.email)+"</b>, or tap Confirm in app in the email. No code? You may already have an account with this email: continue with Google, sign in, or set a password for the same account instead.",googleButton()+'<form class="act" data-form="asignupcode" novalidate><input class="otp" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······"><button class="btn w">Confirm account</button></form>'+pasteBtn()+resendBtn("asignupresend","Resend code")+'<button class="lnk" data-act="asetpw">Set a password instead (we email a code first)</button><button class="lnk" data-act="apw">Sign in instead</button>'+back);
    if(a.step==="code")return shell("mail","Check your email","We sent a 6-digit code to <b>"+esc(a.email)+"</b>.",googleButton()+'<form class="act" data-form="acode" novalidate><input class="otp" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······"><button class="btn w">Verify</button></form>'+resendBtn("aresend","Resend code")+pasteBtn()+'<button class="lnk" data-act="apw">Use a password instead</button>'+back);
    if(a.step==="rcode")return shell("mail","Check your email","If <b>"+esc(a.email)+"</b> has an account, we sent a 6-digit code to it. Enter it to choose a new password.",'<form class="act" data-form="arcode" novalidate><input class="otp" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······"><button class="btn w">Continue</button></form>'+resendBtn("arresend","Send the code again")+'<button class="lnk" data-act="apw">Back to sign in</button>');
    if(a.step==="newpw")return shell("lock","Choose a new password","You are signed in. Set a new password for next time.",'<form class="act" data-form="anewpw" novalidate><input name="password" type="password" placeholder="New password (8+ characters)" autocomplete="new-password"><input name="again" type="password" placeholder="Type it again" autocomplete="new-password"><button class="btn w">Save password</button></form><button class="lnk" data-act="askip">Not now</button>');
    if(a.step==="pass")return shell("lock","Sign in","Enter your password to continue.",googleButton()+'<form class="act" data-form="apass" novalidate><input name="password" type="password" placeholder="Password" autocomplete="current-password"><button class="btn w">Sign in</button></form><button class="lnk" data-act="aforgot">Forgot your password?</button><button class="lnk" data-act="acodeinstead">Email me a sign-in code instead</button><button class="lnk" data-act="asetpw">Set a password instead (we email a code first)</button><button class="lnk" data-act="anew">New here? Create an account</button>'+back);
    if(a.step==="create")return shell("lock","Create your account","Set a password and tell us a little about you.",googleButton()+'<form class="act" data-form="acreate" novalidate><input name="name" placeholder="Full name" autocomplete="name"><input name="dob" placeholder="Date of birth (DD/MM/YYYY)" inputmode="numeric"><input name="password" type="password" placeholder="Password (8+ characters)" autocomplete="new-password">'+A.field("country","Country",c.code)+A.fileBtn("Add a photo (optional)")+'<button class="btn w">Create account</button></form>'+back);
    if(a.step==="profile")return shell("me","Tell us about you","A few details to finish your account.",'<form class="act" data-form="aprof" novalidate><input name="name" placeholder="Full name" autocomplete="name" value="'+esc(a.name||"")+'"><input name="dob" placeholder="Date of birth (DD/MM/YYYY)" inputmode="numeric">'+A.field("country","Country",c.code)+A.fileBtn("Add a photo (optional)")+'<button class="btn w">Finish</button></form>');
    var phone=c.auth.indexOf("phone")>-1&&Supa.on();
    return shell("me","Welcome to "+esc(CFG.name),"Enter your email to sign in or create an account.",googleButton()+'<form class="act" data-form="aemail" novalidate><input name="email" type="email" placeholder="Email address" autocomplete="email" value="'+esc(a.email||"")+'"><button class="btn w">Continue</button></form>'+(phone?'<div class="or"><span>or</span></div><div class="act"><button class="btn o w" data-act="otp">Continue with phone</button></div>':"")+'<p class="m sm" style="margin-top:18px">'+A.legal()+"</p>");
  }
  function dob(s){s=(s||"").trim();var m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/),y,mo,da;
    if(m){da=+m[1];mo=+m[2];y=+m[3]}else{m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(!m)return null;y=+m[1];mo=+m[2];da=+m[3]}
    var dt=new Date(y,mo-1,da);if(dt.getFullYear()!==y||dt.getMonth()!==mo-1||dt.getDate()!==da||dt>new Date())return null;
    return{iso:y+"-"+("0"+mo).slice(-2)+"-"+("0"+da).slice(-2),age:Math.floor((Date.now()-dt)/31557600000)}}
  function authErr(e){var m=String(e&&e.message||e);if(/network|fetch|offline|timeout|failed to/i.test(m))return A.netErr(e);notify("Check your email or password.","err")}
  function send(em,quiet){startCooldown();return Supa.emailOtp(em).then(function(){A.au({step:"code",email:em});if(!quiet)A.refresh();notify("Code sent to "+em)}).catch(A.netErr)}
  /* Signed in by an emailed code: finish the profile if it is incomplete, otherwise go in. */
  function finishAfterCode(email){return Supa.profile().then(function(p){if(p.name&&p.dob)return A.authed();A.au({step:"profile",email:email,name:p.name||""});A.refresh()})}
  /* Recovery request. The answer never says whether the email has an account: only a network failure is reported. */
  function recover(em,quiet){var t0=Date.now();return Supa.recoverOtp(em).then(function(){return 1},function(e){if(/network|fetch|offline|timeout|failed to/i.test(String(e&&e.message||e))){A.netErr(e);return 0}return 1}).then(function(ok){var wait=Math.max(0,800-(Date.now()-t0));return new Promise(function(r){if(typeof setTimeout==="function")setTimeout(function(){r(ok)},wait);else r(ok)})}).then(function(ok){if(!ok)return;A.au({step:"rcode",email:em});A.refresh();if(!quiet)notify("If that email has an account, a code is on its way.")})}
  function submit(k,f,d){
    var a=A.au();
    if(k==="aemail"){var em=(d.email||"").trim().toLowerCase();if(!/.+@.+\..+/.test(em)){notify("Enter a valid email address.","err");return true}
      if(CFG.emailCodes)send(em);else{A.au({step:"pass",email:em});A.refresh()}return true}
    if(k==="apass"){if(!d.password){notify("Enter your password.","err");return true}Supa.signIn(a.email,d.password).then(A.authed).catch(authErr);return true}
    if(k==="arcode"){var rc=(d.code||"").trim();if(rc.length<6){notify("Enter the 6-digit code from your email.","err");return true}
      Supa.verifyRecovery(a.email,rc).then(function(){A.au({step:"newpw",email:a.email});A.refresh()}).catch(function(e){var m=String(e&&e.message||e);if(/network|fetch|offline|timeout|failed to/i.test(m))return A.netErr(e);notify("That code is not right, or it has expired. Send a new one.","err")});return true}
    if(k==="anewpw"){var pw=d.password||"";if(pw.length<8){notify("Use at least 8 characters for the password.","err");return true}
      if(pw!==(d.again||"")){notify("The two passwords are not the same.","err");return true}
      if(busy)return true;busy=true;
      Supa.setPassword(pw).then(function(){notify("Password saved.");return finishAfterCode(a.email)}).catch(function(e){var m=String(e&&e.message||e);if(/network|fetch|offline|timeout|failed to/i.test(m))return A.netErr(e);notify(/same|different|weak|short|least/i.test(m)?m:"We could not save that password. Try a different one.","err")}).then(function(){busy=false});return true}
    if(k==="asignupcode"){var sc=(d.code||"").trim();if(sc.length<6){notify("Enter the 6-digit code from your email.","err");return true}
      Supa.verifySignup(a.email,sc).then(function(){A.au({step:"confirmed",email:a.email});A.refresh()}).catch(function(e){var m=String(e&&e.message||e);if(/network|fetch|offline|timeout|failed to/i.test(m))return A.netErr(e);notify("That code is not right, or it has expired. Send a new one.","err")});return true}
    if(k==="acode"){var cd=(d.code||"").trim();if(cd.length<6){notify("Enter the 6-digit code from your email.","err");return true}
      Supa.verifyEmail(a.email,cd).then(function(){return Supa.profile()}).then(function(p){if(p.name&&p.dob)return A.authed();A.au({step:"profile",email:a.email,name:p.name||""});A.refresh()}).catch(A.netErr);return true}
    if(k==="acreate"){var n2=(d.name||"").trim(),b2=dob(d.dob),m2=CFG.minAge||18;
      if(!n2){notify("Enter your full name.","err");return true}
      if(!b2){notify("Enter a valid date of birth, like 14/05/1998.","err");return true}
      if(b2.age<m2){notify("You must be "+m2+" or older to create an account.","err");return true}
      if((d.password||"").length<8){notify("Use at least 8 characters for the password.","err");return true}
      if(busy)return true;busy=true;
      var f2=f.file.files[0],g2=function(ph){Ctx.set(d.country);Supa.signUp(a.email,d.password,{name:n2,country:d.country}).then(function(r){if(r&&r.confirm){A.au({step:"signupcode",email:a.email});A.refresh();notify("Check your email for your confirmation code.");return}var p={name:n2,dob:b2.iso,country:d.country};if(ph)p.photo=ph;return Supa.patchProfile(p).then(A.authed)}).catch(function(e){var m=String(e&&e.message||e);if(/network|fetch|offline|timeout|failed to/i.test(m))return A.netErr(e);notify("We could not create that account. Check your details, or sign in if you already have one.","err")}).then(function(){busy=false})};
      f2?A.shrink(f2,200,g2):g2("");return true}
    if(k==="aprof"){var n=(d.name||"").trim(),b=dob(d.dob),min=CFG.minAge||18;
      if(!n){notify("Enter your full name.","err");return true}
      if(!b){notify("Enter a valid date of birth, like 14/05/1998.","err");return true}
      if(b.age<min){notify("You must be "+min+" or older to create an account.","err");return true}
      var fl=f.file.files[0],go=function(ph){Ctx.set(d.country);var p={name:n,dob:b.iso,country:d.country};if(ph)p.photo=ph;Supa.patchProfile(p).then(A.authed).catch(A.netErr)};
      fl?A.shrink(fl,200,go):go("");return true}
    return false}
  function act(k,d){
    if(k==="google"){google();return true}
    if(k==="aback"){A.au({step:"email"});A.refresh();return true}
    if(k==="aresend"){if(cooled())return true;send(A.au().email,true);return true}
    if(k==="anew"){A.au({step:"create",email:A.au().email});A.refresh();return true}
    if(k==="aforgot"){if(cooled())return true;recover(A.au().email);return true}
    if(k==="arresend"){if(cooled())return true;recover(A.au().email,true);notify("If that email has an account, a new code is on its way.");return true}
    if(k==="askip"){finishAfterCode(A.au().email).catch(A.netErr);return true}
    if(k==="apw"){A.au({step:"pass",email:A.au().email});A.refresh();return true}
    if(k==="acodeinstead"){if(cooled())return true;send(A.au().email);return true}
    if(k==="asetpw"){if(cooled())return true;recover(A.au().email);return true}
    if(k==="asignupresend"){if(cooled())return true;Supa.resendSignup(A.au().email).then(function(){notify("If that email needs confirming, a new code is on its way.")}).catch(A.netErr);return true}
    if(k==="aweb"){finishAfterCode(A.au().email).catch(A.netErr);return true}
    if(k==="apaste"){if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(function(t){var i=document.querySelector("input.otp");if(i&&t){i.value=String(t).replace(/\D/g,"").slice(0,6);i.focus()}}).catch(function(){notify("Long-press the code box to paste.","err")});else notify("Long-press the code box to paste.","err");return true}
    return false}
  function fixDob(v,del){var d=v.replace(/\D/g,"").slice(0,8);
    if(d.length&&+d[0]>3)d=("0"+d).slice(0,8);
    if(d.length>=2){var dd=+d.slice(0,2);if(dd>31)d="31"+d.slice(2);else if(dd===0)d="01"+d.slice(2)}
    if(d.length>=3&&+d[2]>1)d=(d.slice(0,2)+"0"+d.slice(2)).slice(0,8);
    if(d.length>=4){var mm=+d.slice(2,4);if(mm>12)d=d.slice(0,2)+"12"+d.slice(4);else if(mm===0)d=d.slice(0,2)+"01"+d.slice(4)}
    if(d.length>=5&&"12".indexOf(d[4])<0)d=d.slice(0,4);
    if(d.length===8){var mx=new Date(+d.slice(4),+d.slice(2,4),0).getDate();if(+d.slice(0,2)>mx)d=("0"+mx).slice(-2)+d.slice(2)}
    var o=d.slice(0,2)+(d.length>2?"/"+d.slice(2,4):"")+(d.length>4?"/"+d.slice(4):"");
    if(!del&&(d.length===2||d.length===4))o+="/";return o}
  document.addEventListener("input",function(e){var t=e.target;if(t.name!=="dob")return;var prev=t.dataset.p||"",o=fixDob(t.value,t.value.length<prev.length);t.value=o;t.dataset.p=o});
  return{page:page,submit:submit,act:act};
})();
