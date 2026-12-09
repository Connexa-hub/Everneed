// Migration file names, versions, replay order and immutability, derived from supabase/migrations itself.
//
// The Supabase CLI applies only files named <digits>_<name>.sql and replays them in string order of the digits.
// This script derives that order from the directory, validates names/versions, and enforces append-only history:
// existing migrations cannot be deleted, renamed, or edited in place. New migrations must use a timestamp
// after the latest recorded version unless an explicitly reviewed history-restoration exception is listed.
//
// CLI: node tools/migration-order/check.mjs [--dir supabase/migrations] [--base <git revision>] [--exceptions <file>]
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const NAME = /^([0-9]+)_[A-Za-z0-9_]+\.sql$/;

export const versionOf = (name) => {
  const m = NAME.exec(String(name));
  return m ? m[1] : null;
};
export const isLegacy = (v) => /^\d{3,4}$/.test(v);
export function validTimestamp(v) {
  if (!/^\d{14}$/.test(v)) return false;
  const y = +v.slice(0, 4), mo = +v.slice(4, 6), d = +v.slice(6, 8), h = +v.slice(8, 10), mi = +v.slice(10, 12), s = +v.slice(12, 14);
  if (y < 2020 || y > 2099 || mo < 1 || mo > 12 || h > 23 || mi > 59 || s > 59) return false;
  return d >= 1 && d <= new Date(Date.UTC(y, mo, 0)).getUTCDate();
}
export const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export function derivedOrder(head) {
  return head.filter((f) => versionOf(f) !== null).sort((a, b) => cmp(versionOf(a), versionOf(b)));
}
export function parseExceptions(text) {
  return String(text || "").split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
}

/** modified contains paths changed in-place relative to base; this catches same-name SQL edits. */
export function check({ head, base = null, exceptions = [], modified = [] }) {
  const errors = [];
  const err = (message, file) => errors.push(file ? { message, file } : { message });
  if (!Array.isArray(head) || head.length === 0) {
    err("The migration directory is empty or unreadable.");
    return errors;
  }
  const byVersion = new Map();
  for (const f of head) {
    const v = versionOf(f);
    if (v === null) {
      err("The Supabase CLI would skip this file. Use digits, an underscore, a name of letters, digits and underscores, then .sql.", f);
      continue;
    }
    if (!isLegacy(v) && !validTimestamp(v)) err(`Version ${v} is neither a legacy 3-4 digit version nor a valid 14-digit UTC timestamp (YYYYMMDDHHMMSS).`, f);
    if (!byVersion.has(v)) byVersion.set(v, []);
    byVersion.get(v).push(f);
  }
  for (const [v, files] of byVersion) if (files.length > 1) err(`Duplicate migration version ${v}: ${files.join(", ")}.`);
  const order = derivedOrder(head);
  if (order.length && order[0] !== "000_baseline.sql") err(`Replay must start at 000_baseline.sql; the first migration in replay order is ${order[0]}.`, order[0]);
  let sawTimestamp = false;
  for (const f of order) {
    const v = versionOf(f);
    if (isLegacy(v)) {
      if (sawTimestamp) err(`Legacy version ${v} would replay after timestamped migrations.`, f);
    } else sawTimestamp = true;
  }
  if (base) {
    const headSet = new Set(head), baseSet = new Set(base);
    for (const f of base) if (!headSet.has(f)) err(`Existing migration ${f} is missing from this change (deleted or renamed). Applied migrations are append-only.`, f);
    for (const f of modified) if (baseSet.has(f) && headSet.has(f)) err(`Existing migration ${f} was modified in place. Applied migrations are append-only; add a new migration instead.`, f);
    const baseVersions = base.map(versionOf).filter((v) => v !== null).sort(cmp);
    const baseMax = baseVersions.length ? baseVersions[baseVersions.length - 1] : null;
    const allowed = new Set(exceptions);
    for (const f of head.filter((x) => !baseSet.has(x))) {
      const v = versionOf(f);
      if (v === null) continue;
      if (isLegacy(v)) err(`New migrations must use a 14-digit timestamp version; ${v} is a legacy-style version.`, f);
      else if (baseMax !== null && cmp(v, baseMax) < 0 && !allowed.has(v)) err(`Version ${v} sorts before the latest existing migration ${baseMax}. Re-stamp it after ${baseMax}, or list ${v} in supabase/migration-order-exceptions.txt (reviewed history restoration only).`, f);
    }
  }
  return errors;
}

function listBase(rev, dir) {
  const prefix = dir.replace(/\/+$/, "") + "/";
  const out = execFileSync("git", ["ls-tree", "--name-only", rev, prefix], { encoding: "utf8" });
  return out.split("\n").filter(Boolean).map((p) => p.slice(prefix.length));
}
function listModified(rev, dir) {
  const prefix = dir.replace(/\/+$/, "") + "/";
  const out = execFileSync("git", ["diff", "--name-only", rev, "--", prefix], { encoding: "utf8" });
  return out.split("\n").filter(Boolean).map((p) => p.slice(prefix.length));
}
function main(argv) {
  const arg = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
  const dir = arg("--dir", "supabase/migrations"), baseRev = arg("--base", ""), exFile = arg("--exceptions", "supabase/migration-order-exceptions.txt");
  const head = readdirSync(dir);
  let base = null, modified = [];
  if (baseRev) {
    try { base = listBase(baseRev, dir); modified = listModified(baseRev, dir); }
    catch (e) { console.log(`::error::Could not compare ${dir} with base revision ${baseRev}: ${e.message}`); return 1; }
  }
  const exceptions = existsSync(exFile) ? parseExceptions(readFileSync(exFile, "utf8")) : [];
  const errors = check({ head, base, exceptions, modified });
  for (const e of errors) console.log(`::error${e.file ? ` file=${dir}/${e.file}` : ""}::${e.message}`);
  const order = derivedOrder(head);
  if (errors.length) {
    console.log(`${errors.length} problem(s) in ${dir} (${head.length} entries${base ? ", compared with " + baseRev : ", no base revision"}).`);
    return 1;
  }
  console.log(`OK: ${order.length} migrations, replay ${order[0]} .. ${order[order.length - 1]}${base ? `, append-only against ${baseRev} (${head.length - base.length} added)` : ", no base revision (static checks only)"}.`);
  return 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
