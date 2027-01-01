// Web OAuth-email sign-in choice (owner staging test 2027-01-01).
// Run from repository root: node tools/shop-tests/auth-oauth-choice.test.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message);process.exitCode=1}};
const site=fs.readFileSync('web/assets/js/site.js','utf8');
const css=fs.readFileSync('web/assets/css/site.css','utf8');
t('email Continue lands on a choice, not the password screen',()=>{
  assert.match(site,/\["Email address","How to continue","Password"\]/);
  assert.match(site,/How do you want to continue\?/);
  assert.match(site,/data-auth-google-choice>Continue with Google/);
  assert.match(site,/data-auth-set-password><span><\/span><span>Create a password instead<\/span>/);
  assert.match(site,/data-auth-password>I have a password/);
  assert.match(site,/If this email uses <em>Google<\/em>/);assert.match(site,/account created with Google, so you don’t need a separate Everneed password/);
});
t('choice is neutral: no account-existence or provider oracle',()=>{
  assert.ok(!/email_status|This email uses Google|account was created by Google|created with Google\./.test(site));
  assert.ok(!/auth\/v1\/.*(identities|lookup|exists)/.test(site));
});
t('set-password proves mailbox via recovery code, then sets password on same account',()=>{
  assert.match(site,/data-auth-set-password\]\"\)\?"recovery":"email"/);
  assert.match(site,/Supa\.recoverOtp\(state\.email,tok\)/);
  assert.match(site,/Supa\.verifyRecovery\(em,code\)/);
  assert.match(site,/state\.flow="newpw"/);
  assert.match(site,/Supa\.setPassword\(d\.pw\)/);
});
t('Google choice reuses provider availability gate; password is step 3',()=>{
  assert.match(site,/data-auth-google-choice.*data-auth-provider="google"/s);
  assert.match(site,/data-auth-password.*state\.step=2/s);
  assert.match(site,/if\(!up&&state\.step===2\)state\.pw=value/);
});
t('signup confirmation screen is not a dead end for an existing OAuth email',()=>{
  assert.match(site,/Already have an account with this email\? Continue with Google below, or set a password for the same account instead/);
  assert.match(site,/data-auth-set-password>Set a password instead \(we email a code first\)/);
});
t('choice buttons are full-width touch targets',()=>{
  assert.match(css,/\.auth-choice\{[^}]*display:grid/);
  assert.match(css,/\.auth-choice-button\{[^}]*width:100%;min-height:56px/);
});
t('full-page premium screen matches approved preview structure',()=>{
  for(const k of['auth-choice-screen','auth-choice-brand','auth-choice-card','auth-choice-info','We’ll email you a code first','Check inbox','Enter code','You’re in','auth-choice-strip','everneed <span>by Connexa</span>'])assert.ok(site.includes(k),k);
  assert.match(site,/is-oauth-choice/);
  assert.match(css,/\.auth-experience\.is-oauth-choice\{min-height:100vh/);
  assert.match(css,/is-oauth-choice \.auth-intro-area[\s\S]*display:none!important/);
  assert.match(css,/\.auth-choice-card\{[^}]*border-radius:24px/);
});
t('photo strip uses image url x[2], not label x[1]; budget stays 225',()=>{
  assert.ok(site.includes("strip.map(function(x){return '<img src=\"'+x[2]+'\""));
  assert.equal(JSON.parse(fs.readFileSync('tools/qa/budget.json','utf8')).eagerGzipKB,225);
});
console.log(pass+' passed, '+fail+' failed');
