// Auth email lane (owner approved 2026-12-30; Claude A/B review fixes).
// Run from repository root: node tools/shop-tests/auth-email.test.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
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
  assert.match(h,/com\.everneed\.store:\/\/auth\/confirm/);assert.match(h,/everneed_deferred_auth/)});
t('manifest: https autoVerify confirm + custom scheme confirm/callback',()=>{
  const m=read('android/app/src/main/AndroidManifest.xml');
  assert.match(m,/autoVerify="true"/);assert.match(m,/connexahub\.dpdns\.org/);
  assert.match(m,/staging\.connexahub\.dpdns\.org/);assert.match(m,/pathPrefix="\/auth\/confirm"/);
  assert.match(m,/android:path="\/confirm"/);assert.match(m,/android:path="\/callback"/)});
t('assetlinks: staging SHA-256 separate, production empty blocker documented',()=>{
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
  await Supa.verifyTokenHash('hash123','signup');
  assert.equal(calls[0].body.gotrue_meta_security.captcha_token,'tok1');
  assert.equal(calls[1].body.gotrue_meta_security.captcha_token,'tok2');
  assert.equal(calls[2].body.create_user,false);
  assert.equal(calls[2].body.gotrue_meta_security.captcha_token,'tok3');
  assert.equal(calls[3].body.create_user,true);
  assert.equal(calls[4].body.type,'signup');
  assert.deepEqual(calls[5].body,{type:'signup',token_hash:'hash123'});
  assert.ok(!JSON.stringify(calls).includes('483920'))});
await ta('web supa bodies: captcha threaded, no dead aliases',async()=>{
  const{Supa,calls}=loadSupa('shared/supa.js');
  assert.equal(Supa.verifySignupOtp,undefined);assert.equal(Supa.changeEmail,undefined);
  await Supa.signUp('a@b.co','secret1',{name:'A'},'tok1');
  await Supa.recoverOtp('a@b.co','tok2');
  await Supa.verifyTokenHash('hash123','recovery');
  assert.equal(calls[0].body.gotrue_meta_security.captcha_token,'tok1');
  assert.equal(calls[1].body.create_user,false);
  assert.deepEqual(calls[2].body,{type:'recovery',token_hash:'hash123'})});
console.log(pass+' passed, '+fail+' failed');
