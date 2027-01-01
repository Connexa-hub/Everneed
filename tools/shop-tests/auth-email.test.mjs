// Auth email lane (owner approved 2026-12-30; Claude A/B review fixes).
// Run from repository root: node tools/shop-tests/auth-email.test.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';import{execFileSync}from'node:child_process';import{mkdtempSync,readFileSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message);process.exitCode=1}};
const ta=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message);process.exitCode=1}};
const read=p=>fs.readFileSync(p,'utf8');
const TYPES={'confirm-signup':'signup','magic-link':'magiclink','reset-password':'recovery','change-email':'email_change','invite':'invite'};
for(const[name,type]of Object.entries(TYPES))t('template '+name+' confirm link token_hash type='+type,()=>{
  const h=read('supabase/templates/auth/'+name+'.html');
  assert.match(h,/Everneed/);assert.match(h,/BY CONNEXA/);
  assert.ok(h.includes('{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type='+type),'confirm link');
  assert.ok(!h.includes('{{ .ConfirmationURL }}'),'no Supabase-host verify link');
  assert.match(h,/expires in 10 minutes/);assert.ok(!/overflow-x:auto/.test(h),'no clipped carousel');
  assert.match(h,/Deals first/);assert.match(h,/support@connexahub\.dpdns\.org/);
  assert.ok(!/483920/.test(h),'no hard-coded code')});
t('reauthentication is code-only (documented .Token only)',()=>{
  const h=read('supabase/templates/auth/reauthentication.html');
  assert.match(h,/\{\{ \.Token \}\}/);assert.ok(!/TokenHash|ConfirmationURL|auth\/confirm/.test(h))});
t('invite is link-only (no code box)',()=>{
  const h=read('supabase/templates/auth/invite.html');
  assert.ok(!/\{\{ \.Token \}\}/.test(h));assert.match(h,/type=invite/)});
t('change-email shows new email',()=>assert.match(read('supabase/templates/auth/change-email.html'),/\{\{ \.NewEmail \}\}/));
t('confirm page: tap-to-verify, badges always, continue by role, app route',()=>{
  const h=read('web/auth/confirm/index.html');
  assert.match(h,/id="go"/);assert.match(h,/verifyTokenHash/);
  assert.ok(!/verifyTokenHash\([^)]*\)\s*;?\s*\}\)\(\);/.test(h.replace(/\s+/g,' '))||h.includes('go.onclick'),'verify only on tap');
  assert.match(h,/go\.onclick/);assert.match(h,/Google Play/);assert.match(h,/App Store/);
  assert.match(h,/connexaStoreUrl/);assert.match(h,/Continue on web/);
  assert.match(h,/com\.everneed\.store:\/\/auth\/confirm/);assert.match(h,/everneed_deferred_auth/);
  // S2 official badges: local files, App Store first, no hand-drawn SVG/text badge
  assert.match(h,/\/assets\/badges\/app-store\.svg/);assert.match(h,/\/assets\/badges\/google-play\.png/);
  assert.ok(h.indexOf('google-play.png')<h.indexOf('app-store.svg'),'approved preview: Google Play badge left, App Store right');
  assert.ok(!/<svg/.test(h),'no hand-drawn badge SVG');assert.ok(!/GET IT ON|Download on the</.test(h),'no redrawn badge text');
  assert.match(h,/alt="Download on the App Store"/);assert.match(h,/alt="Get it on Google Play"/);
  // S6 token hygiene
  assert.match(h,/name="referrer" content="no-referrer"/);assert.match(h,/history\.replaceState/)});
t('badge fetch script: official Apple/Google hosts only, fail closed',()=>{
  const s=read('tools/fetch-store-badges.mjs');
  assert.match(s,/developer\.apple\.com\/assets\/elements\/badges\/download-on-the-app-store\.svg/);
  assert.match(s,/play\.google\.com\/intl\/en_us\/badges/);
  assert.match(s,/process\.exit\(1\)/);assert.match(read('docs/ops/auth-email-workflow.patch'),/fetch-store-badges/)});
t('B2 tap-always login-CSRF guard (https + custom scheme) + S5 recovery route + S6 password/delay',()=>{
  const app=read('js/app.js');
  assert.match(app,/Login-CSRF guard/);assert.match(app,/au\.step===pending/);assert.match(app,/confirm-link-go/);
  assert.ok(!/httpsLink\|\|/.test(app),'https App Link must not auto-verify (login CSRF)');assert.match(app,/confirmSeen/,'dedupe token_hash');assert.match(app,/pendingEmail/,'pending flow bound to email');assert.match(app,/Supa\.out\(\)/,'mismatched verified email signed out');
  const auth=read('js/auth.js');
  assert.match(auth,/Supa\.verifyRecovery\(a\.email,rc\)/);assert.ok(!/6\+ characters|at least 6 characters/.test(auth),'password min 8 in app');
  assert.ok(!/password reset code, this is that code/.test(read('supabase/templates/auth/magic-link.html')),'magic-link is sign-in only');
  const site=read('web/assets/js/site.js');
  assert.match(site,/800-\(Date\.now\(\)-t0\)/,'web recovery minimum delay');
  assert.match(read('docs/ops/AUTH_EMAIL_STAGING_PACKET.md'),/Password minimum: 8/)});
t('S3 assetlinks preflight executes: staging publishes, production fails empty',()=>{
  const dir=mkdtempSync(join(tmpdir(),'assetlinks-'));
  execFileSync(process.execPath,['tools/assetlinks-preflight.mjs','--env','staging','--out',dir,'--host','staging.connexahub.dpdns.org'],{stdio:'pipe'});
  const published=JSON.parse(readFileSync(join(dir,'.well-known','assetlinks.json'),'utf8'));
  assert.match(published[0].target.sha256_cert_fingerprints[0],/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  let failed=false;try{execFileSync(process.execPath,['tools/assetlinks-preflight.mjs','--env','production'],{stdio:'pipe'})}catch(e){failed=true;assert.match(String(e.stdout)+String(e.stderr),/EMPTY/)}
  assert.ok(failed,'production preflight must fail while fingerprints empty');
  assert.match(read('tools/check.mjs'),/assetlinks-preflight.*production/);
  assert.match(read('docs/ops/auth-email-workflow.patch'),/certificate SHA-256 digest/);
  assert.match(read('docs/ops/auth-email-workflow.patch'),/assetlinks\.staging\.json/)});
t('manifest: https autoVerify confirm + custom scheme confirm/callback',()=>{
  const m=read('android/app/src/main/AndroidManifest.xml');
  assert.match(m,/autoVerify="true"/);assert.match(m,/connexahub\.dpdns\.org/);
  assert.match(m,/staging\.connexahub\.dpdns\.org/);assert.match(m,/pathPrefix="\/auth\/confirm"/);
  assert.match(m,/android:path="\/confirm"/);assert.match(m,/android:path="\/callback"/)});
t('assetlinks: staging SHA-256 separate, production empty until release fingerprint (preflight blocks live)',()=>{
  const staging=JSON.parse(read('docs/ops/assetlinks.staging.json'));
  assert.equal(staging[0].target.package_name,'com.everneed.store');
  assert.match(staging[0].target.sha256_cert_fingerprints[0],/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  const prod=JSON.parse(read('web/.well-known/assetlinks.json'));
  assert.deepEqual(prod[0].target.sha256_cert_fingerprints,[]);
  assert.ok(!read('web/.well-known/assetlinks.json').includes(staging[0].target.sha256_cert_fingerprints[0]),'debug fingerprint not on prod');
  assert.match(read('docs/ops/AUTH_EMAIL_STAGING_PACKET.md'),/explicit blocker/)});
t('app UI: single Continue, cooldown, neutral set-password, no fresh-code promise',()=>{
  const s=read('js/auth.js');
  assert.match(s,/Account confirmed/);assert.ok(!/storeBadges|fresh code|This email uses Google/.test(s));
  assert.match(s,/Set a password instead \(we email a code first\)/);
  assert.match(s,/coolLeft/);assert.match(s,/data-resend/);assert.match(s,/maxlength="6"/);
  assert.ok(!/email_status/.test(s),'no enumeration RPC')});
t('web UI wires code/forgot flows + Turnstile token + cooldown',()=>{
  const s=read('web/assets/js/site.js');
  for(const k of['data-auth-code','data-auth-forgot','recoverOtp','emailOtp','verifyRecovery','verifyEmail','setPassword','__captcha','coolUntil'])assert.ok(s.includes(k),k)});
t('packet: OTP 600s/6, CAPTCHA do-not-enable, SHA-256, rollback',()=>{
  const s=read('docs/ops/AUTH_EMAIL_STAGING_PACKET.md');
  assert.match(s,/expiry 600 seconds/);assert.match(s,/do NOT enable Turnstile/);
  assert.match(s,/SHA-256/);assert.match(s,/rollback is pasting them back/);
  assert.match(s,/not built and not promised/)});

t('fixDob executes: 12051990 -> 12/05/1990 accepted, invalid day clamped',()=>{
  const src=read('js/auth.js');
  const m=src.match(/function fixDob[\s\S]*?\n  document\.addEventListener/);
  assert.ok(m,'fixDob found');
  const fixDob=new Function(m[0].replace(/\n  document\.addEventListener$/,'')+';return fixDob')();
  assert.equal(fixDob('12051990',false),'12/05/1990');
  assert.equal(fixDob('15051990',false),'15/05/1990');
  assert.equal(fixDob('31021990',false),'28/02/1990');
  assert.ok(!/slice\(0,6\)/.test(m[0]),'no 6-digit cap in fixDob')});
// Behavioural: load js/supa.js with stubbed fetch and inspect request bodies.
function loadSupa(file,extra){
  const calls=[];
  const ctx={console,URLSearchParams,location:{origin:'https://staging.connexahub.dpdns.org',hostname:'staging.connexahub.dpdns.org',hash:'',pathname:'/auth/confirm',search:''},
    localStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},history:{replaceState:()=>{}},
    CFG:{supabase:{url:'https://example.supabase.co',key:'anon-key'}},
    S:{get:(k,d)=>d,set:()=>{}},Busy:{inc:()=>{},dec:()=>{}},
    fetch:(url,opts)=>{calls.push({url,body:opts&&opts.body?JSON.parse(opts.body):null});
      return Promise.resolve({ok:true,text:()=>Promise.resolve(JSON.stringify({access_token:'a',refresh_token:'r',expires_in:3600,user:{id:'u1'}}))})},
    ...extra};
  ctx.window=ctx;ctx.window.addEventListener=()=>{};vm.createContext(ctx);
  vm.runInContext(read(file),ctx);return{Supa:ctx.window.Supa,calls};
}
await ta('app supa bodies: captcha threaded, recover create_user:false, token_hash verify',async()=>{
  const{Supa,calls}=loadSupa('js/supa.js');
  await Supa.signUp('a@b.co','secret1',{name:'A'},'tok1');
  await Supa.signIn('a@b.co','secret1','tok2');
  await Supa.recoverOtp('a@b.co','tok3');
  await Supa.emailOtp('a@b.co','tok4');
  await Supa.resendSignup('a@b.co','tok5');
  await Supa.verifyRecovery('a@b.co','123456');
  await Supa.verifyTokenHash('hash123','signup');
  assert.equal(calls[0].body.gotrue_meta_security.captcha_token,'tok1');
  assert.equal(calls[1].body.gotrue_meta_security.captcha_token,'tok2');
  assert.ok(calls[2].url.includes('/auth/v1/recover'),'reset via /recover');assert.equal(calls[2].body.create_user,undefined);
  assert.equal(calls[2].body.gotrue_meta_security.captcha_token,'tok3');
  assert.equal(calls[3].body.create_user,true);
  assert.equal(calls[4].body.type,'signup');
  assert.deepEqual(calls[5].body,{type:'recovery',email:'a@b.co',token:'123456'});
  assert.deepEqual(calls[6].body,{type:'signup',token_hash:'hash123'});
  assert.ok(!JSON.stringify(calls).includes('483920'))});
await ta('web supa bodies: captcha threaded, no dead aliases',async()=>{
  const{Supa,calls}=loadSupa('shared/supa.js');
  assert.equal(Supa.verifySignupOtp,undefined);assert.equal(Supa.changeEmail,undefined);
  await Supa.signUp('a@b.co','secret1',{name:'A'},'tok1');
  await Supa.recoverOtp('a@b.co','tok2');
  await Supa.verifyTokenHash('hash123','recovery');
  assert.equal(calls[0].body.gotrue_meta_security.captcha_token,'tok1');
  assert.ok(calls[1].url.includes('/auth/v1/recover'),'web reset via /recover');assert.equal(calls[1].body.create_user,undefined);
  assert.deepEqual(calls[2].body,{type:'recovery',token_hash:'hash123'})});
t('CAPTCHA guard: app has no widget, packet do-not-enable stays',()=>{
  const auth=read('js/auth.js');
  assert.ok(!/captcha/i.test(auth),'app callers send no captcha token yet');
  assert.match(read('docs/ops/AUTH_EMAIL_STAGING_PACKET.md'),/do NOT enable Turnstile in Supabase Auth yet/);
  assert.match(read('docs/ops/AUTH_EMAIL_STAGING_PACKET.md'),/no app caller sends one/)});

t('B1/B4 confirm page: box-sizing, badge onerror fallback, badge existence gate',()=>{
  const h=read('web/auth/confirm/index.html');
  assert.match(h,/\*\{box-sizing:border-box\}/,'full-page layout fits 390px');
  assert.equal((h.match(/onerror="badgeFallback\(this\)"/g)||[]).length,2,'both badges have onerror fallback');
  assert.match(h,/function badgeFallback/);
  const s=read('tools/fetch-store-badges.mjs');
  assert.match(s,/'--check'/);assert.match(s,/badge missing/);
  assert.match(read('tools/check.mjs'),/EVERNEED_BADGES_REQUIRED/);
  assert.match(read('docs/ops/auth-email-workflow.patch'),/fetch-store-badges\.mjs --check|EVERNEED_BADGES_REQUIRED/);
  // Existence gate executes: in a clean tree without fetched badges it must fail.
  if(!fs.existsSync('web/assets/badges/app-store.svg')||!fs.existsSync('web/assets/badges/google-play.png')){
    let failed=false;try{execFileSync(process.execPath,['tools/fetch-store-badges.mjs','--check'],{stdio:'pipe'})}catch(e){failed=true;assert.match(String(e.stdout)+String(e.stderr),/badge missing/)}
    assert.ok(failed,'badge --check must fail when files absent');
  }});
t('B3 assetlinks host separation executes',()=>{
  const dir=mkdtempSync(join(tmpdir(),'assetlinks-host-'));
  let failed=false;try{execFileSync(process.execPath,['tools/assetlinks-preflight.mjs','--env','staging','--out',dir,'--host','connexahub.dpdns.org'],{stdio:'pipe'})}catch(e){failed=true;assert.match(String(e.stdout)+String(e.stderr),/staging\.connexahub/)}
  assert.ok(failed,'staging fingerprint must refuse production host');
  execFileSync(process.execPath,['tools/assetlinks-preflight.mjs','--env','staging','--out',dir,'--host','staging.connexahub.dpdns.org'],{stdio:'pipe'});
  assert.match(read('docs/ops/AUTH_EMAIL_STAGING_PACKET.md'),/Host separation/);
  assert.match(read('docs/ops/auth-email-workflow.patch'),/--host staging\.connexahub\.dpdns\.org/)});

t('Claude B: signupcode offers Google/sign-in/set-password (existing OAuth email is not a dead end)',()=>{
  const s=read('js/auth.js');
  const line=s.split('\n').find(l=>l.includes('a.step==="signupcode"'));
  assert.ok(line,'signupcode screen found');
  assert.match(line,/googleButton\(\)/,'Continue with Google on signupcode');
  assert.match(line,/data-act="asetpw"/,'set-password for same account after emailed-code proof');
  assert.match(line,/data-act="apw"/,'sign in instead');
  assert.match(line,/already have an account/,'neutral recognised-email copy shown to everyone');
  assert.ok(!/This email uses Google|email_status/.test(s),'no enumeration leak');
  // asetpw routes through recovery-code proof, never a duplicate signup
  assert.match(s,/k==="asetpw".*recover\(A\.au\(\)\.email\)/);
});
t('Claude B: confirm link seen only when verify starts, Not me does not lock it',()=>{
  const app=read('js/app.js');
  assert.ok(!/if\(confirmSeen\[hash\]\)return true;confirmSeen\[hash\]=1;/.test(app),'not marked seen before tap');
  assert.match(app,/var verify=function\(\)\{if\(confirmSeen\[hash\]\)return;confirmSeen\[hash\]=1;/,'seen set inside verify');
  assert.match(app,/confirm-link-dismiss/,'Not me/dismiss clears sheet guard');
  assert.match(app,/confirmSheet=""/,'dismiss does not consume link');
});
t('Claude B: operator workflow patch has git apply headers',()=>{
  const p=read('docs/ops/auth-email-workflow.patch');
  assert.match(p,/^--- a\/\.github\/workflows\/build\.yml\n\+\+\+ b\/\.github\/workflows\/build\.yml$/m);
  assert.match(p,/^--- a\/\.github\/workflows\/cloudflare-pages-package\.yml\n\+\+\+ b\/\.github\/workflows\/cloudflare-pages-package\.yml$/m);
});
console.log(pass+' passed, '+fail+' failed');

t('owner phone test: app route primary, web confirm secondary, seller route needs owned store',()=>{
  const h=read('web/auth/confirm/index.html');
  assert.match(h,/main\.insertBefore\(openApp,go\)/,'Continue in app before web confirm');
  assert.match(h,/openApp\.className="btn"/,'app route is primary');
  assert.match(h,/Confirm on web instead/);
  assert.match(h,/profile\.id===Supa\.uid\(\)/,'role bound to verified session');
  assert.match(h,/stores\?select=id&owner_id=eq\./,'seller portal only with owned store');
  assert.match(h,/else route\("\/account","Continue on web"\)/,'seller role without store lands account');
});
t('account scoping: seller notices and caches cannot carry across accounts',()=>{
  for(const f of ['web/assets/js/portal.js','web/assets/js/workspace.js','web/assets/js/seller-flow.js','js/merchant/merchant.js','web/assets/js/notify.js','web/assets/js/ds-notifications.js']){
    const s=read(f);assert.match(s,/notifications\?select=\*&user_id=eq\./,f+' scopes notifications to uid');
    assert.ok(!/notifications\?select=\*&order=/.test(s),f+' has no unscoped notifications query');
  }
  assert.match(read('web/assets/js/core.js'),/me&&me\.id===Supa\.uid\(\)/,'profile cache keyed by uid');
  assert.match(read('web/assets/js/notify.js'),/N\.uid!==uid\(\)/,'notice cache resets on account change');
  for(const f of ['shared/supa.js','js/supa.js']){
    const s=read(f);
    assert.match(s,/s\.uid===sess\.uid/ ,f+' adopt only same account');
    assert.ok(!/uid:\(j\.user&&j\.user\.id\)\|\|\(sess&&sess\.uid\)/.test(s),f+' never inherits previous uid');
  }
});
await ta('web session: verify as new account is not reverted by older stored session',async()=>{
  const jwt=sub=>'x.'+Buffer.from(JSON.stringify({sub})).toString('base64url')+'.y';
  const old={access_token:jwt('old-user'),refresh_token:'old-r',expires_at:Date.now()+86400000,uid:'old-user'};
  let stored=JSON.stringify(old);const calls=[];
  const ctx={console,URLSearchParams,location:{origin:'https://staging.connexahub.dpdns.org',hostname:'staging.connexahub.dpdns.org',hash:'',pathname:'/auth/confirm',search:''},
    localStorage:{getItem:()=>stored,setItem:(k,v)=>{stored=v},removeItem:()=>{stored=null}},history:{replaceState:()=>{}},
    CFG:{supabase:{url:'https://example.supabase.co',key:'anon-key'}},
    fetch:(url,opts)=>{calls.push({url,headers:opts.headers});
      const body=url.includes('/auth/v1/verify')?{access_token:jwt('new-user'),refresh_token:'new-r',expires_in:3600,user:{id:'new-user'}}:[{id:'new-user',role:'customer'}];
      return Promise.resolve({ok:true,text:()=>Promise.resolve(JSON.stringify(body))})}};
  ctx.window=ctx;ctx.window.addEventListener=()=>{};vm.createContext(ctx);
  vm.runInContext(read('shared/supa.js'),ctx);
  await ctx.window.Supa.verifyTokenHash('hash123','signup');
  // Another tab/storage still holds the previous account with a later expiry.
  stored=JSON.stringify(old);
  const profile=await ctx.window.Supa.profile();
  assert.equal(ctx.window.Supa.uid(),'new-user');
  assert.equal(profile.id,'new-user');
  assert.match(calls[1].url,/profiles\?id=eq\.new-user/);
  assert.equal(calls[1].headers.Authorization,'Bearer '+jwt('new-user'));
});

t('approved preview screens 1-2: full-page confirmed + reset, not small cards',()=>{
  const h=read('web/auth/confirm/index.html');
  assert.match(h,/min-height:100svh/,'full page');
  assert.ok(!/class="card"|max-width:600px/.test(h),'no small card shell');
  for(const k of ['You’re <i>confirmed.</i>','Thanks for confirming your email','Continue in app','Continue on web','GET THE EVERNEED APP','RESET PASSWORD','Create a <i>new password</i>','Confirm new password','At least 8 characters','Includes a number','Includes a symbol','Update password','Your password is encrypted'])assert.ok(h.includes(k),k);
  assert.match(h,/data-eye="pw"/);assert.match(h,/data-eye="pw2"/);
  assert.match(h,/pw\.value!==pw2\.value/,'confirm match enforced');
  assert.match(read('android/app/src/main/AndroidManifest.xml'),/android:path="\/open"/);
  assert.match(read('js/app.js'),/u\.pathname==="\/open"/);
});
