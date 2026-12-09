// Tests for tools/migration-order/check.mjs. Run: node --test tools/migration-order/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { check, derivedOrder, parseExceptions, validTimestamp, versionOf } from "./check.mjs";

const OK = ["000_baseline.sql", "0020_a.sql", "0021_b.sql", "003_c.sql", "0030_d.sql", "004_e.sql", "033_f.sql", "20261116201132_g.sql", "20261129070000_h.sql"];
const msgs = (r) => r.map((e) => e.message);
const has = (r, re) => assert.ok(msgs(r).some((m) => re.test(m)), "expected an error matching " + re + ", got " + JSON.stringify(msgs(r)));

test("a valid directory passes with no base", () => assert.deepEqual(check({ head: OK }), []));
test("replay order is derived from the directory: string order of digits", () => {
  assert.deepEqual(derivedOrder([...OK].reverse()), OK);
  assert.deepEqual(derivedOrder(["003_c.sql", "0020_a.sql", "000_baseline.sql"]), ["000_baseline.sql", "0020_a.sql", "003_c.sql"]);
});
test("malformed names are rejected", () => {
  for (const bad of ["README.md", "x_notes.sql", "20261129070000-name.sql", "20261129070000_name.SQL", "20261129070000_two words.sql", "20261129070000.sql"]) {
    const r = check({ head: [...OK, bad] }); has(r, /would skip this file/); assert.equal(r.find((e) => e.file === bad)?.file, bad, bad);
  }
});
test("duplicate versions are rejected", () => {
  has(check({ head: [...OK, "20261129070000_other.sql"] }), /Duplicate migration version 20261129070000/);
  has(check({ head: [...OK, "0020_other.sql"] }), /Duplicate migration version 0020/);
});
test("versions must be legacy or valid 14-digit UTC timestamps", () => {
  for (const bad of ["202611292_x.sql", "2026112907000_x.sql", "20261329070000_x.sql", "20261129250000_x.sql", "20260231070000_x.sql", "20261129076000_x.sql", "12_x.sql", "12345_x.sql"]) has(check({ head: [...OK, bad] }), /neither a legacy 3-4 digit version nor a valid 14-digit/);
  assert.equal(validTimestamp("20240229000000"), true); assert.equal(validTimestamp("20230229000000"), false);
});
test("replay must start at 000_baseline.sql", () => {
  has(check({ head: OK.slice(1) }), /Replay must start at 000_baseline\.sql/);
  has(check({ head: ["000_start.sql", ...OK.slice(1)] }), /Replay must start at 000_baseline\.sql/);
});
test("an empty directory fails", () => { has(check({ head: [] }), /empty or unreadable/); has(check({ head: null }), /empty or unreadable/); });
test("a legacy version that would replay after timestamps is rejected", () => has(check({ head: [...OK, "5000_late.sql"] }), /Legacy version 5000 would replay after timestamped migrations/));
test("against a base: appending a later timestamp is fine", () => assert.deepEqual(check({ head: [...OK, "20261201000000_new.sql"], base: OK }), []));
test("against a base: deleted or renamed migrations are rejected", () => {
  has(check({ head: OK.filter((f) => f !== "033_f.sql"), base: OK }), /Existing migration 033_f\.sql is missing/);
  has(check({ head: [...OK.filter((f) => f !== "20261129070000_h.sql"), "20261129070000_renamed.sql"], base: OK }), /Existing migration 20261129070000_h\.sql is missing/);
});
test("against a base: same-filename migration content edits are rejected", () => has(check({ head: OK, base: OK, modified: ["20261129070000_h.sql"] }), /modified in place.*append-only/));
test("against a base: a new version that sorts before the latest existing one needs re-stamping", () => {
  const r = check({ head: [...OK, "20261117000000_inserted.sql"], base: OK });
  has(r, /sorts before the latest existing migration 20261129070000/); assert.equal(r[0].file, "20261117000000_inserted.sql");
});
test("against a base: reviewed history-restoration exceptions allow earlier versions", () => {
  const head = [...OK, "20261117000000_inserted.sql"];
  assert.deepEqual(check({ head, base: OK, exceptions: ["20261117000000"] }), []);
  has(check({ head, base: OK, exceptions: ["20261118000000"] }), /sorts before the latest existing migration/);
});
test("new migrations cannot use legacy-style versions, even with an exception", () => {
  has(check({ head: [...OK, "034_new.sql"], base: OK }), /must use a 14-digit timestamp version; 034 is a legacy-style version/);
  has(check({ head: [...OK, "034_new.sql"], base: OK, exceptions: ["034"] }), /must use a 14-digit timestamp version/);
});
test("unchanged files pass append-only checks", () => assert.deepEqual(check({ head: OK, base: OK }), []));
test("parseExceptions ignores comments and blank lines", () => {
  assert.deepEqual(parseExceptions("# header\n\n20261117000000 # restore\n  20261118000000  \r\n"), ["20261117000000", "20261118000000"]);
  assert.deepEqual(parseExceptions(undefined), []);
});
test("versionOf", () => { assert.equal(versionOf("0020_multivendor_foundation.sql"), "0020"); assert.equal(versionOf("notes.txt"), null); });
test("the repository's own supabase/migrations passes static checks", { skip: !existsSync(new URL("../../supabase/migrations/", import.meta.url)) }, () => {
  const head = readdirSync(new URL("../../supabase/migrations/", import.meta.url)); assert.deepEqual(check({ head }), []);
});


// Exercise the CLI's real Git plumbing, not a mocked "modified" array.
// The fixture edits an existing migration without changing its filename; git diff
// must report it and the append-only checker must fail the command.
test("CLI rejects a same-filename migration edit detected through a real Git diff", () => {
  const root = mkdtempSync(join(tmpdir(), "everneed-migration-git-regression-"));
  try {
    mkdirSync(join(root, "tools/migration-order"), { recursive: true });
    mkdirSync(join(root, "supabase/migrations"), { recursive: true });
    writeFileSync(join(root, "tools/migration-order/check.mjs"), readFileSync(new URL("./check.mjs", import.meta.url)));
    writeFileSync(join(root, "supabase/migrations/000_baseline.sql"), "-- baseline\n");
    writeFileSync(join(root, "supabase/migrations/20261129070000_existing.sql"), "-- original body\n");
    writeFileSync(join(root, "supabase/migration-order-exceptions.txt"), "# intentionally empty fixture\n");

    execFileSync("git", ["init", "-q"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["config", "user.name", "Migration Regression Test"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["config", "user.email", "migration-regression@example.invalid"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["add", "supabase/migrations", "supabase/migration-order-exceptions.txt"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["commit", "-q", "-m", "base migration history"], { cwd: root, stdio: "ignore" });
    const base = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
    const checker = join(root, "tools/migration-order/check.mjs");

    // First prove the unmodified migration passes against the committed base.
    const unchanged = execFileSync(process.execPath, [checker, "--base", base, "--dir", "supabase/migrations", "--exceptions", "supabase/migration-order-exceptions.txt"], { cwd: root, encoding: "utf8" });
    assert.match(unchanged, /OK: 2 migrations, replay 000_baseline\.sql \.\. 20261129070000_existing\.sql, append-only against/);

    // Keep the path and filename identical; only the blob content changes.
    writeFileSync(join(root, "supabase/migrations/20261129070000_existing.sql"), "-- modified body\n");
    assert.throws(
      () => execFileSync(process.execPath, [checker, "--base", base, "--dir", "supabase/migrations", "--exceptions", "supabase/migration-order-exceptions.txt"], { cwd: root, encoding: "utf8" }),
      (error) => {
        assert.equal(error.status, 1);
        assert.match(String(error.stdout), /20261129070000_existing\.sql was modified in place/);
        return true;
      }
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reviewed migration restoration allowlist contains exactly 26 unique timestamp versions", () => {
  const entries = parseExceptions(readFileSync(new URL("../../supabase/migration-order-exceptions.txt", import.meta.url), "utf8"));
  assert.equal(entries.length, 26);
  assert.equal(new Set(entries).size, 26);
  for (const version of entries) assert.match(version, /^\d{14}$/);
  assert.ok(!entries.includes("20261129090000"), "the separate CX-04 migration is not a restoration exception");
});
