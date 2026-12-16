// Migration file names, versions and replay order, derived from supabase/migrations itself (no hard-coded file list).
//
// The Supabase CLI applies only files named <digits>_<name>.sql and replays them in the string order of the digits
// (so 0020 sorts before 003 and every 14-digit timestamp sorts after the short legacy versions). This script:
//   * derives that replay order from the directory,
//   * rejects malformed names, duplicate versions, invalid versions and a replay that does not start at 000_baseline.sql,
//   * when given a base revision, rejects deleted migrations (unless an explicit byte-identical restamp is approved) and CHANGED CONTENT of an existing migration
//     (applied migrations are append-only and immutable: the Git blob ID at the base must equal the file's blob ID),
//     new legacy-style versions, and new versions that sort before the latest existing migration
//     (re-stamp them, or list the version in supabase/migration-order-exceptions.txt for a reviewed history restoration;
//     a reviewed edit of a migration that is not applied anywhere is listed there as `modify:<filename>`, and a byte-identical version rename is listed as `restamp:<old>=<new>`).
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
// C-locale string order of the version digits: the order the Supabase CLI replays.
export const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** The replay order derived from a directory listing (well-formed names only). */
export function derivedOrder(head) {
  return head.filter((f) => versionOf(f) !== null).sort((a, b) => cmp(versionOf(a), versionOf(b)));
}

export function parseExceptions(text) {
  return String(text || "").split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
}

/** Returns a list of { message, file? }. Empty means the directory (and the change against base) is valid. */
export function check({ head, base = null, exceptions = [], headBlobs = null, baseBlobs = null }) {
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
    if (!isLegacy(v) && !validTimestamp(v)) {
      err(`Version ${v} is neither a legacy 3-4 digit version nor a valid 14-digit UTC timestamp (YYYYMMDDHHMMSS).`, f);
    }
    if (!byVersion.has(v)) byVersion.set(v, []);
    byVersion.get(v).push(f);
  }
  for (const [v, files] of byVersion) {
    if (files.length > 1) err(`Duplicate migration version ${v}: ${files.join(", ")}.`);
  }

  const order = derivedOrder(head);
  if (order.length && order[0] !== "000_baseline.sql") {
    err(`Replay must start at 000_baseline.sql; the first migration in replay order is ${order[0]}.`, order[0]);
  }
  let sawTimestamp = false;
  for (const f of order) {
    const v = versionOf(f);
    if (isLegacy(v)) {
      if (sawTimestamp) err(`Legacy version ${v} would replay after timestamped migrations.`, f);
    } else sawTimestamp = true;
  }

  if (base) {
    const headSet = new Set(head);
    const baseSet = new Set(base);
    const restamps = new Map();
    for (const entry of exceptions.filter((x) => x.startsWith("restamp:"))) {
      const pair = entry.slice(8).split("=");
      if (pair.length === 2 && pair[0] && pair[1]) restamps.set(pair[0], pair[1]);
    }
    for (const f of base) {
      if (headSet.has(f)) continue;
      const replacement = restamps.get(f);
      if (!replacement) {
        err(`Existing migration ${f} is missing from this change (deleted or renamed). Applied migrations are append-only.`, f);
        continue;
      }
      if (!headSet.has(replacement) || baseSet.has(replacement)) {
        err(`Restamp replacement ${replacement} for ${f} must be a new file in this change.`, f);
        continue;
      }
      if (!baseBlobs || !headBlobs) {
        err(`Cannot verify byte-identical restamp from ${f} to ${replacement} without Git blob IDs.`, f);
        continue;
      }
      const oldBlob = baseBlobs.get(f);
      const newBlob = headBlobs.get(replacement);
      if (!oldBlob || !newBlob || oldBlob !== newBlob) {
        err(`Restamp from ${f} to ${replacement} must preserve the exact Git blob; content changes are not allowed.`, f);
        continue;
      }
      const oldVersion = versionOf(f), newVersion = versionOf(replacement);
      if (!oldVersion || !newVersion || isLegacy(newVersion) || cmp(newVersion, oldVersion) <= 0) {
        err(`Restamp replacement ${replacement} must use a later 14-digit timestamp than ${f}.`, f);
      }
    }
    if (headBlobs && baseBlobs) {
      const modifyAllowed = new Set(exceptions.filter((x) => x.startsWith("modify:")).map((x) => x.slice(7)));
      for (const f of base) {
        if (!headSet.has(f)) continue;
        const b = baseBlobs.get(f);
        const h = headBlobs.get(f);
        if (b === undefined || h === undefined) {
          err(`Cannot compare the content of existing migration ${f} (blob ID unavailable at ${b === undefined ? "base" : "head"}).`, f);
        } else if (b !== h && !modifyAllowed.has(f)) {
          err(`Existing migration ${f} was modified (blob ${b.slice(0, 12)} at base, ${h.slice(0, 12)} now). Applied migrations are immutable: add a new migration instead, or list modify:${f} in supabase/migration-order-exceptions.txt for a reviewed edit of a migration that is not applied anywhere.`, f);
        }
      }
    }
    const baseVersions = base.map(versionOf).filter((v) => v !== null).sort(cmp);
    const baseMax = baseVersions.length ? baseVersions[baseVersions.length - 1] : null;
    const allowed = new Set(exceptions);
    for (const f of head.filter((x) => !baseSet.has(x))) {
      const v = versionOf(f);
      if (v === null) continue;
      if (isLegacy(v)) {
        err(`New migrations must use a 14-digit timestamp version; ${v} is a legacy-style version.`, f);
      } else if (baseMax !== null && cmp(v, baseMax) < 0 && !allowed.has(v)) {
        err(`Version ${v} sorts before the latest existing migration ${baseMax}. Re-stamp it after ${baseMax}, or list ${v} in supabase/migration-order-exceptions.txt (reviewed history restoration only).`, f);
      }
    }
  }
  return errors;
}

// Name -> Git blob ID of every entry in <dir> at a revision (git ls-tree: "<mode> <type> <oid>\t<path>").
function listBase(rev, dir) {
  const prefix = dir.replace(/\/+$/, "") + "/";
  const out = execFileSync("git", ["ls-tree", rev, prefix], { encoding: "utf8" });
  const map = new Map();
  for (const line of out.split("\n").filter(Boolean)) {
    const m = /^\d+ (\w+) ([0-9a-f]{40,64})\t(.+)$/.exec(line);
    if (m && m[1] === "blob") map.set(m[3].slice(prefix.length), m[2]);
  }
  return map;
}

// Name -> Git blob ID of the files as they are on disk (raw bytes, no filters), one git call for all of them.
function hashHead(dir, names) {
  const prefix = dir.replace(/\/+$/, "") + "/";
  const paths = names.map((n) => prefix + n);
  if (!paths.length) return new Map();
  const out = execFileSync("git", ["hash-object", "--no-filters", "--stdin-paths"], { encoding: "utf8", input: paths.join("\n") + "\n" });
  const ids = out.split("\n").filter(Boolean);
  const map = new Map();
  names.forEach((n, i) => map.set(n, ids[i]));
  return map;
}

function main(argv) {
  const arg = (n, d) => {
    const i = argv.indexOf(n);
    return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
  };
  const dir = arg("--dir", "supabase/migrations");
  const baseRev = arg("--base", "");
  const exFile = arg("--exceptions", "supabase/migration-order-exceptions.txt");
  const head = readdirSync(dir);
  let base = null;
  let baseBlobs = null;
  let headBlobs = null;
  if (baseRev) {
    try {
      baseBlobs = listBase(baseRev, dir);
      base = [...baseBlobs.keys()];
      headBlobs = hashHead(dir, head);
    } catch (e) {
      console.log(`::error::Could not read ${dir} at base revision ${baseRev}: ${e.message}`);
      return 1;
    }
  }
  const exceptions = existsSync(exFile) ? parseExceptions(readFileSync(exFile, "utf8")) : [];
  const errors = check({ head, base, exceptions, headBlobs, baseBlobs });
  for (const e of errors) console.log(`::error${e.file ? ` file=${dir}/${e.file}` : ""}::${e.message}`);
  const order = derivedOrder(head);
  if (errors.length) {
    console.log(`${errors.length} problem(s) in ${dir} (${head.length} entries${base ? ", compared with " + baseRev : ", no base revision"}).`);
    return 1;
  }
  console.log(`OK: ${order.length} migrations, replay ${order[0]} .. ${order[order.length - 1]}${base ? `, append-only and content-identical against ${baseRev} (${head.length - base.length} added)` : ", no base revision (static checks only)"}.`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
