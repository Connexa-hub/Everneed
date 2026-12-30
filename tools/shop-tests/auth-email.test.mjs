// Auth email lane (owner approved 2026-12-30). Offline static checks.
// Run from repository root: node tools/shop-tests/auth-email.test.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message);process.exitCode=1}};
const templates=['confirm-signup','magic-link','reset-password','change-email','reauthentication','invite'];
for(const name of templates)t('template '+name+' has brand, code, confirm link, carousel',()=>{
  const h=fs.readFileSync('supabase/templates/auth/'+name+'.html','utf8');
  assert.match(h,/Everneed/);assert.match(h,/BY CONNEXA/);assert.match(h,/\{\{ \.Token \}\}/);
  assert.match(h,/\{\{ \.ConfirmationURL \}\}/);assert.match(h,/Deals first/);assert.match(h,/support@connexahub\.dpdns\.org/);
  assert.ok(!/483920|one-time code is \d/i.test(h),'no hard-coded code')});
t('change-email template shows new email',()=>assert.match(fs.readFileSync('supabase/templates/auth/change-email.html','utf8'),/\{\{ \.NewEmail \}\}/));
t('app supa has signup verify/resend, recovery, change email, reauth, captcha hook',()=>{
  const s=fs.readFileSync('js/supa.js','utf8');
  for(const k of ['verifySignup','resendSignup','recoverPassword','changeEmail','reauthenticate','gotrue_meta_security','create_user:false'])assert.ok(s.includes(k),k)});
t('web supa parity for OTP/recovery/set password',()=>{
  const s=fs.readFileSync('shared/supa.js','utf8');
  for(const k of ['emailOtp','recoverOtp','verifyEmail','verifyRecovery','setPassword','changeEmail'])assert.ok(s.includes(k),k)});
t('auth UI: store badges official artwork, confirmed choice, signup code, paste, set-password choice',()=>{
  const s=fs.readFileSync('js/auth.js','utf8');
  assert.match(s,/play\.google\.com\/intl\/en_us\/badges/);assert.match(s,/tools\.applemediaservices\.com\/api\/badges/);
  assert.match(s,/Continue on web/);assert.match(s,/signupcode/);assert.match(s,/Paste code/);
  assert.match(s,/set a password instead/i);assert.ok(!/email_status/.test(s),'no enumeration RPC')});
t('config: sender/support set, store urls empty until real listing',()=>{
  const s=fs.readFileSync('js/config.js','utf8');
  assert.match(s,/account@connexahub\.dpdns\.org/);assert.match(s,/playStoreUrl:""/);assert.match(s,/appStoreUrl:""/)});
t('assetlinks placeholder is valid JSON for the app package',()=>{
  const j=JSON.parse(fs.readFileSync('web/.well-known/assetlinks.json','utf8'));
  assert.equal(j[0].target.package_name,'com.everneed.store')});
console.log(pass+' passed, '+fail+' failed');
