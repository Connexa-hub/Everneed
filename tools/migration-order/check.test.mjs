// Tests for tools/migration-order/check.mjs. Run: node --test tools/migration-order/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, existsSync } from "node:fs";
import { check, derivedOrder, parseExceptions, validTimestamp, versionOf } from "./check.mjs";

const OK = ["000_baseline.sql", "0020_a.sql", "0021_b.sql", "003_c.sql", "0030_d.sql", "004_e.sql", "033_f.sql", "20261116201132_g.sql", "20261129070000_h.sql"];
const msgs = (r) => r.map((e) => e.message);
const has = (r, re) => assert.ok(msgs(r).some((m) => re.test(m)), "expected an error matching " + re + ", got " + JSON.stringify(msgs(r)));

test("a valid directory passes with no base", () => assert.deepEqual(check({ head: OK }), []));

test("replay order is derived from the directory: string order of the digits (0020 before 003, timestamps last)", () => {
  assert.deepEqual(derivedOrder([...OK].reverse()), OK);
  assert.deepEqual(derivedOrder(["003_c.sql", "0020_a.sql", "000_baseline.sql"]), ["000_baseline.sql", "0020_a.sql", "003_c.sql"]);
});

test("malformed names are rejected", () => {
  for (const bad of ["README.md", "x_notes.sql", "20261129070000-name.sql", "20261129070000_name.SQL", "20261129070000_two words.sql", "20261129070000.sql"]) {
    const r = check({ head: [...OK, bad] });
    has(r, /would skip this file/);
    assert.equal(r.find((e) => e.file === bad)?.file, bad, bad);
  }
});

test("duplicate versions are rejected", () => {
  has(check({ head: [...OK, "20261129070000_other.sql"] }), /Duplicate migration version 20261129070000/);
  has(check({ head: [...OK, "0020_other.sql"] }), /Duplicate migration version 0020/);
});

test("versions must be legacy (3-4 digits) or a valid 14-digit UTC timestamp", () => {
  for (const bad of ["202611292_x.sql", "2026112907000_x.sql", "20261329070000_x.sql", "20261129250000_x.sql", "20260231070000_x.sql", "20261129076000_x.sql", "12_x.sql", "12345_x.sql"]) {
    has(check({ head: [...OK, bad] }), /neither a legacy 3-4 digit version nor a valid 14-digit/);
  }
  assert.equal(validTimestamp("20240229000000"), true, "leap day");
  assert.equal(validTimestamp("20230229000000"), false);
});

test("replay must start at 000_baseline.sql", () => {
  has(check({ head: OK.slice(1) }), /Replay must start at 000_baseline\.sql/);
  has(check({ head: ["000_start.sql", ...OK.slice(1)] }), /Replay must start at 000_baseline\.sql/);
});

test("an empty directory fails", () => {
  has(check({ head: [] }), /empty or unreadable/);
  has(check({ head: null }), /empty or unreadable/);
});

test("a legacy version that would replay after timestamps is rejected", () => {
  has(check({ head: [...OK, "5000_late.sql"] }), /Legacy version 5000 would replay after timestamped migrations/);
});

test("against a base: appending a later timestamp is fine", () => {
  assert.deepEqual(check({ head: [...OK, "20261201000000_new.sql"], base: OK }), []);
});

test("against a base: a deleted or renamed migration is reported (this replaces the old 'missing file' list check)", () => {
  has(check({ head: OK.filter((f) => f !== "033_f.sql"), base: OK }), /Existing migration 033_f\.sql is missing/);
  has(check({ head: [...OK.filter((f) => f !== "20261129070000_h.sql"), "20261129070000_renamed.sql"], base: OK }), /Existing migration 20261129070000_h\.sql is missing/);
});

test("a byte-identical migration restamp is allowed only with an explicit mapping", () => {
  const oldFile = "20261129090000_old_cx04.sql";
  const newFile = "20261129150000_new_cx04.sql";
  const base = [...OK, oldFile];
  const head = [...OK, newFile];
  const baseBlobs = new Map(OK.map((f, i) => [f, String(i + 1).padStart(40, "a")]));
  baseBlobs.set(oldFile, "f".repeat(40));
  const headBlobs = new Map(OK.map((f, i) => [f, String(i + 1).padStart(40, "a")]));
  headBlobs.set(newFile, "f".repeat(40));
  assert.deepEqual(check({ head, base, exceptions: [`restamp:${oldFile}=${newFile}`], headBlobs, baseBlobs }), []);
  has(check({ head, base, headBlobs, baseBlobs }), /Existing migration .* is missing/);
  const changed = new Map(headBlobs);
  changed.set(newFile, "e".repeat(40));
  has(check({ head, base, exceptions: [`restamp:${oldFile}=${newFile}`], headBlobs: changed, baseBlobs }), /must preserve the exact Git blob/);
});

test("against a base: a new version that sorts before the latest existing one needs re-stamping", () => {
  const r = check({ head: [...OK, "20261117000000_inserted.sql"], base: OK });
  has(r, /sorts before the latest existing migration 20261129070000/);
  assert.equal(r[0].file, "20261117000000_inserted.sql");
});

test("against a base: a version listed in the exceptions file may be inserted earlier (history restoration)", () => {
  const head = [...OK, "20261117000000_inserted.sql"];
  assert.deepEqual(check({ head, base: OK, exceptions: ["20261117000000"] }), []);
  has(check({ head, base: OK, exceptions: ["20261118000000"] }), /sorts before the latest existing migration/);
});

test("against a base: new migrations cannot use a legacy-style version, even with an exception", () => {
  has(check({ head: [...OK, "034_new.sql"], base: OK }), /must use a 14-digit timestamp version; 034 is a legacy-style version/);
  has(check({ head: [...OK, "034_new.sql"], base: OK, exceptions: ["034"] }), /must use a 14-digit timestamp version/);
});

test("a change that only adds the same version as base keeps passing (no false positives on unchanged files)", () => {
  assert.deepEqual(check({ head: OK, base: OK }), []);
});

test("pure blob comparison: identical blob IDs pass, differing blob IDs fail, modify: exception allows one file", () => {
  const b = new Map(OK.map((f, i) => [f, String(i + 1).padStart(40, "a")]));
  assert.deepEqual(check({ head: OK, base: OK, headBlobs: new Map(b), baseBlobs: b }), []);
  const changed = new Map(b);
  changed.set("033_f.sql", "c".repeat(40));
  const r = check({ head: OK, base: OK, headBlobs: changed, baseBlobs: b });
  has(r, /Existing migration 033_f\.sql was modified/);
  assert.equal(r.length, 1);
  assert.deepEqual(check({ head: OK, base: OK, headBlobs: changed, baseBlobs: b, exceptions: ["modify:033_f.sql"] }), []);
  has(check({ head: OK, base: OK, headBlobs: changed, baseBlobs: b, exceptions: ["modify:000_baseline.sql"] }), /033_f\.sql was modified/);
});

test("pure blob comparison: a missing blob ID is an error, never a silent pass", () => {
  const b = new Map([["033_f.sql", "b".repeat(40)]]);
  has(check({ head: OK, base: OK, headBlobs: new Map(), baseBlobs: b }), /Cannot compare the content of existing migration/);
});

test("parseExceptions ignores comments and blank lines", () => {
  assert.deepEqual(parseExceptions("# header\n\n20261117000000 # restore\n  20261118000000  \r\n"), ["20261117000000", "20261118000000"]);
  assert.deepEqual(parseExceptions(undefined), []);
});

test("versionOf", () => {
  assert.equal(versionOf("0020_multivendor_foundation.sql"), "0020");
  assert.equal(versionOf("notes.txt"), null);
});

// The migration directory this change is tested in must itself pass. This is the "derived" check on the real files.
test("the repository's own supabase/migrations passes the static checks", { skip: !existsSync(new URL("../../supabase/migrations/", import.meta.url)) }, () => {
  const head = readdirSync(new URL("../../supabase/migrations/", import.meta.url));
  assert.deepEqual(check({ head }), []);
});
