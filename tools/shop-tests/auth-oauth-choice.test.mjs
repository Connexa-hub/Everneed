// Web OAuth-email sign-in choice (owner staging test 2027-01-01).
// Run from repository root: node tools/shop-tests/auth-oac.test.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message);process.exitCode=1}};
const site=fs.readFileSync('web/assets/js/site.js','utf8');
const css=fs.readFileSync('web/assets/css/site.css','utf8');const fn=fs.readFileSync('supabase/functions/public-forms/index.ts','utf8');
t('email Continue checks provider first; password goes direct',()=>{
  assert.match(site,/action:"auth_lookup",email:state\.email,token:tok2/);
  assert.match(site,/state\.step=d\.route==="password"\?2:1/);
  assert.match(site,/Your account uses <em>'\+pname/);
  assert.match(site,/Continue with '\+pname/);
  assert.match(site,/Create a password instead/);
  assert.match(site,/We could not find <em>that email/);
  assert.match(site,/Create an account/);
});
t('lookup is server-side, Turnstile + rate-limited, minimal response',()=>{
  assert.match(fn,/action === "auth_lookup"/);
  assert.match(fn,/verifyTurnstile\(String\(body\.token \|\| ""\), "auth"\)/);
  assert.match(fn,/bucketOk\("ip:" \+ ip, 10, 600000\)/);
  assert.match(fn,/bucketOk\("email:" \+ email, 5, 600000\)/);
  assert.match(fn,/auth\/v1\/admin\/users/);
  assert.match(fn,/providers\.has\("email"\)/);
  assert.match(fn,/OAUTH_PROVIDERS = \["google", "apple", "facebook", "tiktok"\]/);
  assert.ok(!/return \{ route:[^}]*email/.test(fn));
});
t('set-password proves mailbox via recovery code, then sets password on same account',()=>{
  assert.match(site,/data-auth-set-password\]\"\)\?"recovery":"email"/);
  assert.match(site,/Supa\.recoverOtp\(state\.email,tok\)/);
  assert.match(site,/Supa\.verifyRecovery\(em,code\)/);
  assert.match(site,/state\.flow="newpw"/);
  assert.match(site,/Supa\.setPassword\(d\.pw\)/);
});
t('Google choice reuses provider availability gate; password is step 3',()=>{
  assert.match(site,/data-auth-provider-choice.*data-auth-provider=/s);
  assert.match(site,/data-auth-password.*state\.step=2/s);
  assert.match(site,/if\(!up&&state\.step===2\)state\.pw=value/);
});
t('signup confirmation screen is not a dead end for an existing OAuth email',()=>{
  assert.match(site,/Already have an account with this email\? Continue with Google below, or set a password for the same account instead/);
  assert.match(site,/data-auth-set-password>Set a password instead \(we email a code first\)/);
});
t('choice buttons are full-width touch targets',()=>{
  assert.match(css,/\.ac\{[^}]*display:grid/);
  assert.match(css,/\.ac-button\{[^}]*width:100%;min-height:56px/);
});
t('full-page premium screen matches approved preview structure',()=>{
  for(const k of['ac-screen','ac-brand','ac-card','ac-info','We’ll email you a code first','Check inbox','Enter code','You’re in','ac-strip','everneed <span>by Connexa</span>'])assert.ok(site.includes(k),k);
  assert.match(site,/is-oc/);
  assert.match(css,/\.is-oc\{min-height:100vh/);
  assert.match(css,/is-oc \.auth-intro-area[\s\S]*display:none!important/);
  assert.match(css,/\.ac-card\{[^}]*border-radius:24px/);
});
t('photo strip uses image url x[2], not label x[1]; budget stays 225',()=>{
  assert.ok(site.includes("strip.map(function(x){return '<img src=\"'+x[2]+'\""));
  assert.equal(JSON.parse(fs.readFileSync('tools/qa/budget.json','utf8')).eagerGzipKB,225);
});
t('password-entry screen has no create/set-password option; OAuth screen keeps it',()=>{
  const pw=site.slice(site.indexOf('input("Password","password"'),site.indexOf('hint="Your Everneed account works'));
  assert.match(pw,/Forgot your password\?/);
  assert.match(pw,/Email me a sign-in code instead/);
  assert.ok(!pw.includes('data-auth-set-password'),'password screen must not offer set/create password');
  assert.match(site,/Create a password instead/);
});
console.log(pass+' passed, '+fail+' failed');
