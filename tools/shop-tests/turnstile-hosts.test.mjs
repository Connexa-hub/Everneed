// Turnstile sitekey + public-forms exact-host allowlist. Offline, static + predicate behaviour.
// Run: node tools/shop-tests/turnstile-hosts.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const config=fs.readFileSync('shared/config.js','utf8');
const forms=fs.readFileSync('supabase/functions/public-forms/index.ts','utf8');
const envDoc=fs.readFileSync('docs/WORKFLOW/ENVIRONMENTS.md','utf8');
await t('config carries the new Everneed-owned sitekey and no old sitekey',()=>{
  assert(config.includes('turnstileSitekey:"0x4AAAAAAHMIEWjCTC9Zvn7k"'),'new sitekey in shared/config.js');
  assert(!config.includes('0x4AAAAAAF-beiMNGf6-z7Eq'),'old sitekey removed from shared/config.js');
  assert(!forms.includes('0x4AAAAAAF-beiMNGf6-z7Eq'),'old sitekey absent from public-forms');
  assert(!envDoc.includes('0x4AAAAAAF-beiMNGf6-z7Eq'),'old sitekey absent from ENVIRONMENTS.md')});
await t('public-forms allowlist is exact hosts, never broad shared suffixes',()=>{
  for(const h of ['everneed.pages.dev','staging.connexahub.dpdns.org','everneed-staging.vercel.app'])
    assert(forms.includes('"'+h+'"'),'exact host '+h);
  for(const broad of ['endsWith(".vercel.app")','endsWith(".dpdns.org")','endsWith(".connexahub.dpdns.org")'])
    assert(!forms.includes(broad),'no broad suffix '+broad)});
// Behaviour: evaluate the real ALLOWED_HOST predicate from source (types stripped).
const m=forms.match(/const ALLOWED_HOST = \(host: string\) =>([\s\S]*?);/);
assert(m,'ALLOWED_HOST predicate found');
const ctx={};vm.createContext(ctx);
vm.runInContext('ALLOWED_HOST = (host) =>'+m[1]+';',ctx);
await t('allowed: pages.dev, its subdomains, and the two exact staging hosts',()=>{
  for(const h of ['everneed.pages.dev','web-portal.everneed.pages.dev','staging.connexahub.dpdns.org','everneed-staging.vercel.app'])
    assert.equal(ctx.ALLOWED_HOST(h),true,h)});
await t('denied: look-alikes, sibling previews, parents and unrelated hosts',()=>{
  for(const h of ['everneed-staging-abc123.vercel.app','everneed-staging-git-web-portal-team.vercel.app',
    'fakeeverneed-staging.vercel.app','everneed-staging.vercel.app.evil.example','connexahub.dpdns.org',
    'evil.connexahub.dpdns.org','staging.connexahub.dpdns.org.evil.example','fakeeverneed.pages.dev',
    'everneed.pages.dev.evil.example','localhost',''])
    assert.equal(ctx.ALLOWED_HOST(h),false,h||'(empty)')});
await t('same predicate gates Origin and Siteverify hostname',()=>{
  assert(forms.includes('ALLOWED_HOST(new URL(origin).hostname)'),'Origin check uses ALLOWED_HOST');
  assert(forms.includes('ALLOWED_HOST(result.hostname)'),'Siteverify hostname check uses ALLOWED_HOST')});
console.log(pass+' passed'+(fail?', '+fail+' failed':''));
