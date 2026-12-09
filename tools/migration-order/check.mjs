// Migration file names, versions, replay order and immutability, derived from supabase/migrations itself.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const NAME = /^([0-9]+)_[A-Za-z0-9_]+\.sql$/;
export const versionOf = (name) => { const m = NAME.exec(String(name)); return m ? m[1] : null; };
export const isLegacy = (v) => /^\d{3,4}$/.test(v);
export function validTimestamp(v) {
  if (!/^\d{14}$/.test(v)) return false;
  const y=+v.slice(0,4), mo=+v.slice(4,6), d=+v.slice(6,8), h=+v.slice(8,10), mi=+v.slice(10,12), s=+v.slice(12,14);
  if (y<2020||y>2099||mo<1||mo>12||h>23||mi>59||s>59) return false;
  return d>=1&&d<=new Date(Date.UTC(y,mo,0)).getUTCDate();
}
export const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function derivedOrder(head){return head.filter(f=>versionOf(f)!==null).sort((a,b)=>cmp(versionOf(a),versionOf(b)));}
export function parseExceptions(text){return String(text||"").split(/\r?\n/).map(l=>l.replace(/#.*/,"").trim()).filter(Boolean);}
export function check({head,base=null,exceptions=[],modified=[]}){
 const errors=[],err=(message,file)=>errors.push(file?{message,file}:{message});
 if(!Array.isArray(head)||head.length===0){err("The migration directory is empty or unreadable.");return errors;}
 const byVersion=new Map();
 for(const f of head){const v=versionOf(f);if(v===null){err("The Supabase CLI would skip this file. Use digits, an underscore, a name of letters, digits and underscores, then .sql.",f);continue;}
  if(!isLegacy(v)&&!validTimestamp(v))err(`Version ${v} is neither a legacy 3-4 digit version nor a valid 14-digit UTC timestamp (YYYYMMDDHHMMSS).`,f);
  if(!byVersion.has(v))byVersion.set(v,[]);byVersion.get(v).push(f);}
 for(const [v,files] of byVersion)if(files.length>1)err(`Duplicate migration version ${v}: ${files.join(", ")}.`);
 const order=derivedOrder(head);if(order.length&&order[0]!=="000_baseline.sql")err(`Replay must start at 000_baseline.sql; the first migration in replay order is ${order[0]}.`,order[0]);
 let sawTimestamp=false;for(const f of order){const v=versionOf(f);if(isLegacy(v)){if(sawTimestamp)err(`Legacy version ${v} would replay after timestamped migrations.`,f);}else sawTimestamp=true;}
 if(base){const headSet=new Set(head),baseSet=new Set(base);for(const f of base)if(!headSet.has(f))err(`Existing migration ${f} is missing from this change (deleted or renamed). Applied migrations are append-only.`,f);
  for(const f of modified)if(baseSet.has(f)&&headSet.has(f))err(`Existing migration ${f} was modified in place. Applied migrations are append-only; add a new migration instead.`,f);
  const versions=base.map(versionOf).filter(v=>v!==null).sort(cmp),max=versions.length?versions[versions.length-1]:null,allowed=new Set(exceptions);
  for(const f of head.filter(x=>!baseSet.has(x))){const v=versionOf(f);if(v===null)continue;if(isLegacy(v))err(`New migrations must use a 14-digit timestamp version; ${v} is a legacy-style version.`,f);
   else if(max!==null&&cmp(v,max)<0&&!allowed.has(v))err(`Version ${v} sorts before the latest existing migration ${max}. Re-stamp it after ${max}, or list ${v} in supabase/migration-order-exceptions.txt (reviewed history restoration only).`,f);}}
 return errors;
}
function listBase(rev,dir){const p=dir.replace(/\/+$/,"")+"/";return execFileSync("git",["ls-tree","--name-only",rev,p],{encoding:"utf8"}).split("\n").filter(Boolean).map(x=>x.slice(p.length));}
function listModified(rev,dir){const p=dir.replace(/\/+$/,"")+"/";return execFileSync("git",["diff","--name-only",rev,"--",p],{encoding:"utf8"}).split("\n").filter(Boolean).map(x=>x.slice(p.length));}
function main(argv){const arg=(n,d)=>{const i=argv.indexOf(n);return i>=0&&argv[i+1]?argv[i+1]:d;},dir=arg("--dir","supabase/migrations"),baseRev=arg("--base",""),exFile=arg("--exceptions","supabase/migration-order-exceptions.txt"),head=readdirSync(dir);
 let base=null,modified=[];if(baseRev){try{base=listBase(baseRev,dir);modified=listModified(baseRev,dir);}catch(e){console.log(`::error::Could not compare ${dir} with base revision ${baseRev}: ${e.message}`);return 1;}}
 const errors=check({head,base,modified,exceptions:existsSync(exFile)?parseExceptions(readFileSync(exFile,"utf8")):[]});
 for(const e of errors)console.log(`::error${e.file?` file=${dir}/${e.file}`:""}::${e.message}`);
 const order=derivedOrder(head);if(errors.length){console.log(`${errors.length} problem(s) in ${dir} (${head.length} entries${base?", compared with "+baseRev:", no base revision"}).`);return 1;}
 console.log(`OK: ${order.length} migrations, replay ${order[0]} .. ${order[order.length-1]}${base?`, append-only against ${baseRev} (${head.length-base.length} added)`:", no base revision (static checks only)"}.`);return 0;}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])process.exitCode=main(process.argv.slice(2));
