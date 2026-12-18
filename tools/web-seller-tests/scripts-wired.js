// Guard: every script in web/assets/js is either loaded by web/index.html or loaded on demand, by ds-lazy.js or by the admin section registry.
// The on-demand list is read from the source files themselves (the file names inside need() and EVLazy in ds-lazy.js, and the src: entries of SECTIONS in ds-admin-sections.js), so it cannot drift.
// WEB-S11 found settings.js had been written but never loaded, so every /portal/settings link showed the dashboard.
// A SECTIONS entry with no src is navigation only (its page is served by another loader). Its page file must exist, or its menu entry would open the Overview page.
const fs=require('fs');
const html=fs.readFileSync('web/index.html','utf8'),lazy=fs.readFileSync('web/assets/js/ds-lazy.js','utf8');
const body=lazy.slice(lazy.indexOf('function need('));
const SEC='web/assets/js/ds-admin-sections.js',sec=fs.existsSync(SEC)?fs.readFileSync(SEC,'utf8'):'';
const SECTION_FILES=[...new Set([...sec.matchAll(/src:"([\w-]+\.js)"/g)].map(m=>m[1]))];
const ON_DEMAND=[...new Set([...[...body.matchAll(/"([\w-]+\.js)"/g)].map(m=>m[1]),...SECTION_FILES])];let bad=0;
if(!ON_DEMAND.length){console.log('FAIL no on-demand scripts found in ds-lazy.js or ds-admin-sections.js');bad++}
for(const f of fs.readdirSync('web/assets/js').filter(x=>x.endsWith('.js'))){
  const loaded=html.includes('/assets/js/'+f),lz=ON_DEMAND.includes(f);
  if(!loaded&&!lz){console.log('FAIL '+f+' is not loaded by index.html and not on demand');bad++}
  if(loaded&&lz){console.log('FAIL '+f+' is on demand but also in index.html');bad++}
}
for(const f of ON_DEMAND)if(!fs.existsSync('web/assets/js/'+f)){console.log('FAIL on-demand list names missing file '+f);bad++}
const NAV_ONLY=[...sec.matchAll(/\{key:"([a-z0-9-]+)"([^}]*)\}/g)].filter(m=>!/\bsrc:"/.test(m[2])).map(m=>m[1]);
for(const k of NAV_ONLY){const c=['ds-'+k+'.js','ds-admin-'+k+'.js'];if(!c.some(f=>fs.existsSync('web/assets/js/'+f))){console.log('FAIL section "'+k+'" in ds-admin-sections.js has no src and neither '+c.join(' nor ')+' exists, so its menu entry would open the Overview page');bad++}}
console.log(bad?bad+' problem(s)':'PASS every script is wired ('+ON_DEMAND.join(', ')+' on demand; navigation-only sections: '+(NAV_ONLY.join(', ')||'none')+')');process.exitCode=bad?1:0;
