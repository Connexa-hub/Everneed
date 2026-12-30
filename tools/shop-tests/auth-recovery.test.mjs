// APP-03 password recovery by emailed code (js/auth.js, js/supa.js). Offline. Run from the repository root: node tools/shop-tests/auth-recovery.test.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let pass=0,fail=0;const t=async(n,f)=>{try{await f();pass++;console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const tick=()=>new Promise(r=>setTimeout(r,5));
function auth(o){o=o||{};const calls=[],toasts=[];let au={step:'pass',email:'a@b.co'};
  const Supa={on:()=>true,recoverOtp:e=>{calls.push('recover '+e);return o.recover?o.recover():Promise.resolve({})},verifyEmail:(e,c)=>{calls.push('verify '+e+' '+c);return o.verify?o.verify():Promise.resolve({})},
    setPassword:p=>{calls.push('setpw '+p);return o.setpw?o.setpw():Promise.resolve({})},profile:()=>Promise.resolve(o.prof||{name:'Ada',dob:'1990-01-01'}),signIn:()=>Promise.resolve(),emailOtp:()=>Promise.resolve()};
  const A={au:v=>{if(v)au=v;return au},refresh(){calls.push('refresh')},notify:(m,k)=>toasts.push((k||'ok')+': '+m),esc:s=>String(s),ico:()=>'',ctx:()=>({code:'NG',auth:['email']}),
    field:()=>'',fileBtn:()=>'',legal:()=>'',authed:()=>{calls.push('authed');return Promise.resolve()},netErr:e=>toasts.push('net: '+e.message),shrink(){}};
  const ctx={window:{},document:{addEventListener(){}},A,Supa,CFG:{emailCodes:false,minAge:18},Ctx:{set(){},get:()=>({code:'NG'})},S:{set(){},get(){}},crypto:{},TextEncoder,console,Promise,Date,Math,String,Object,Array,JSON};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/auth.js','utf8'),ctx);return{Auth:ctx.Auth,calls,toasts,A,get au(){return au}}}
await t('the password screen offers "Forgot your password?"',()=>{const x=auth();const h=x.Auth.page();assert.match(h,/data-act="aforgot"/);assert.match(h,/Forgot your password\?/)});
await t('asking for a code goes to the code screen and the wording never confirms the account exists',async()=>{
  const x=auth();x.Auth.act('aforgot');await tick();assert.deepEqual(x.calls.filter(c=>/^recover/.test(c)),['recover a@b.co']);assert.equal(x.au.step,'rcode');
  assert.match(x.Auth.page(),/If <b>a@b\.co<\/b> has an account/);assert.ok(x.toasts.some(m=>/If that email has an account/.test(m)))});
await t('an unknown email gets exactly the same screen (server refusal is swallowed)',async()=>{
  const x=auth({recover:()=>Promise.reject(new Error('Signups not allowed for otp'))});x.Auth.act('aforgot');await tick();assert.equal(x.au.step,'rcode');assert.ok(!x.toasts.some(m=>/not allowed|err/i.test(m)))});
await t('a network failure is reported and the screen does not change',async()=>{
  const x=auth({recover:()=>Promise.reject(new Error('Failed to fetch'))});x.Auth.act('aforgot');await tick();assert.equal(x.au.step,'pass');assert.ok(x.toasts.some(m=>/^net:/.test(m)))});
await t('recoverOtp never creates an account (create_user:false) and setPassword is an authenticated PUT',()=>{
  const s=fs.readFileSync('js/supa.js','utf8');assert.match(s,/recoverOtp:function\(email,captcha\)\{var b=\{email:email,create_user:false\};if\(captcha\)b\.gotrue_meta_security=\{captcha_token:captcha\};return raw\("\/auth\/v1\/otp",\{m:"POST",b:b/);
  assert.match(s,/setPassword:function\(pw\)\{return api\("\/auth\/v1\/user",\{m:"PUT",b:\{password:pw\}\}\)/)});
await t('a short code is refused before any request; a wrong code says so plainly',async()=>{
  let x=auth();x.au;x.A.au({step:'rcode',email:'a@b.co'});x.Auth.submit('arcode',{},{code:'123'});assert.ok(!x.calls.some(c=>/^verify/.test(c)));assert.ok(x.toasts.some(m=>/6-digit/.test(m)));
  x=auth({verify:()=>Promise.reject(new Error('Token has expired or is invalid'))});x.A.au({step:'rcode',email:'a@b.co'});x.Auth.submit('arcode',{},{code:'123456'});await tick();
  assert.equal(x.au.step,'rcode');assert.ok(x.toasts.some(m=>/not right, or it has expired/.test(m)))});
await t('right code leads to the new-password screen',async()=>{const x=auth();x.A.au({step:'rcode',email:'a@b.co'});x.Auth.submit('arcode',{},{code:'123456'});await tick();assert.equal(x.au.step,'newpw');assert.match(x.Auth.page(),/data-form="anewpw"/)});
await t('new password: too short and mismatch are refused locally; no request is sent',async()=>{
  const x=auth();x.A.au({step:'newpw',email:'a@b.co'});x.Auth.submit('anewpw',{},{password:'abc',again:'abc'});x.Auth.submit('anewpw',{},{password:'abcdef',again:'abcdeg'});
  assert.ok(!x.calls.some(c=>/^setpw/.test(c)));assert.equal(x.toasts.length,2)});
await t('saving the password signs the person in; an incomplete profile goes to the profile step',async()=>{
  let x=auth();x.A.au({step:'newpw',email:'a@b.co'});x.Auth.submit('anewpw',{},{password:'abcdef',again:'abcdef'});await tick();assert.ok(x.calls.includes('setpw abcdef'));assert.ok(x.calls.includes('authed'));
  x=auth({prof:{name:'',dob:null}});x.A.au({step:'newpw',email:'a@b.co'});x.Auth.submit('anewpw',{},{password:'abcdef',again:'abcdef'});await tick();assert.equal(x.au.step,'profile');assert.ok(!x.calls.includes('authed'))});
await t('a double tap saves once; a server refusal of the password is shown and the screen stays',async()=>{
  let x=auth();x.A.au({step:'newpw',email:'a@b.co'});x.Auth.submit('anewpw',{},{password:'abcdef',again:'abcdef'});x.Auth.submit('anewpw',{},{password:'abcdef',again:'abcdef'});await tick();assert.equal(x.calls.filter(c=>/^setpw/.test(c)).length,1);
  x=auth({setpw:()=>Promise.reject(new Error('New password should be different from the old password.'))});x.A.au({step:'newpw',email:'a@b.co'});x.Auth.submit('anewpw',{},{password:'abcdef',again:'abcdef'});await tick();
  assert.equal(x.au.step,'newpw');assert.ok(x.toasts.some(m=>/different from the old/.test(m)))});
await t('"Not now" finishes sign-in without changing the password',async()=>{const x=auth();x.A.au({step:'newpw',email:'a@b.co'});x.Auth.act('askip');await tick();assert.ok(x.calls.includes('authed'));assert.ok(!x.calls.some(c=>/^setpw/.test(c)))});
console.log(`${pass} passed, ${fail} failed`);
