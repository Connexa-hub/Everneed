// Real Git base/head path: each test builds a throwaway repository, commits a base, changes the working tree and runs the
// actual CLI (node tools/migration-order/check.mjs --base <rev>). Run: node --test tools/migration-order/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, renameSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CHECK = fileURLToPath(new URL("./check.mjs", import.meta.url));
const GIT = ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false"];
const git = (cwd, ...a) => execFileSync("git", [...GIT, ...a], { cwd, encoding: "utf8" }).trim();

const FILES = {
  "000_baseline.sql": "create table a(id int);\n",
  "0020_multivendor.sql": "create table b(id int);\n",
  "003_remove.sql": "drop table if exists c;\n",
  "20261116201132_seller.sql": "alter table a add column x int;\n",
  "20261129070000_access.sql": "create table access(id int);\n",
};

function repo() {
  const dir = mkdtempSync(join(tmpdir(), "mig-order-"));
  git(dir, "init", "-q", ".");
  mkdirSync(join(dir, "supabase", "migrations"), { recursive: true });
  for (const [n, body] of Object.entries(FILES)) writeFileSync(join(dir, "supabase", "migrations", n), body);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  return { dir, base: git(dir, "rev-parse", "HEAD") };
}
const run = (dir, base, extra = []) => {
  const r = spawnSync("node", [CHECK, ...(base ? ["--base", base] : []), ...extra], { cwd: dir, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};
const mig = (dir, n) => join(dir, "supabase", "migrations", n);
const cleanup = (dir) => rmSync(dir, { recursive: true, force: true });

test("control: unchanged existing migrations pass against the base", () => {
  const { dir, base } = repo();
  try {
    const r = run(dir, base);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /append-only and content-identical against/);
  } finally { cleanup(dir); }
});

test("control: appending a later migration passes", () => {
  const { dir, base } = repo();
  try {
    writeFileSync(mig(dir, "20261201000000_new.sql"), "select 1;\n");
    const r = run(dir, base);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /1 added/);
  } finally { cleanup(dir); }
});

test("an existing migration with changed content under the SAME filename fails (the P2 finding)", () => {
  const { dir, base } = repo();
  try {
    writeFileSync(mig(dir, "20261129070000_access.sql"), "create table access(id int, secret text);\n");
    const r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /::error file=supabase\/migrations\/20261129070000_access\.sql::Existing migration 20261129070000_access\.sql was modified/);
    assert.match(r.out, /immutable/);
  } finally { cleanup(dir); }
});

test("a final-newline-only change is also a content change and fails (byte-exact)", () => {
  const { dir, base } = repo();
  try {
    const p = mig(dir, "003_remove.sql");
    writeFileSync(p, readFileSync(p, "utf8").replace(/\n$/, ""));
    const r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /003_remove\.sql was modified/);
  } finally { cleanup(dir); }
});

test("a change to a legacy migration fails too", () => {
  const { dir, base } = repo();
  try {
    writeFileSync(mig(dir, "000_baseline.sql"), "create table a(id bigint);\n");
    const r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /000_baseline\.sql was modified/);
  } finally { cleanup(dir); }
});

test("a committed change (head is a new commit, not only a dirty tree) fails", () => {
  const { dir, base } = repo();
  try {
    writeFileSync(mig(dir, "0020_multivendor.sql"), "create table b(id int, note text);\n");
    git(dir, "commit", "-q", "-am", "edit an applied migration");
    const r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /0020_multivendor\.sql was modified/);
  } finally { cleanup(dir); }
});

test("a modification and an unrelated valid addition report only the modification", () => {
  const { dir, base } = repo();
  try {
    writeFileSync(mig(dir, "20261116201132_seller.sql"), "alter table a add column y int;\n");
    writeFileSync(mig(dir, "20261201000000_new.sql"), "select 1;\n");
    const r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /1 problem\(s\)/);
    assert.match(r.out, /20261116201132_seller\.sql was modified/);
  } finally { cleanup(dir); }
});

test("a reviewed modify:<filename> exception allows the edit (and only that file)", () => {
  const { dir, base } = repo();
  try {
    writeFileSync(mig(dir, "20261129070000_access.sql"), "create table access(id int, fixed text);\n");
    writeFileSync(mig(dir, "003_remove.sql"), "drop table if exists d;\n");
    writeFileSync(join(dir, "supabase", "migration-order-exceptions.txt"), "# reviewed: B1 not applied anywhere\nmodify:20261129070000_access.sql\n");
    const r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.doesNotMatch(r.out, /20261129070000_access\.sql was modified/);
    assert.match(r.out, /003_remove\.sql was modified/);
    writeFileSync(mig(dir, "003_remove.sql"), FILES["003_remove.sql"]);
    const r2 = run(dir, base);
    assert.equal(r2.code, 0, r2.out);
  } finally { cleanup(dir); }
});

test("deletion and rename are still detected (existing behaviour preserved)", () => {
  const { dir, base } = repo();
  try {
    rmSync(mig(dir, "20261116201132_seller.sql"));
    renameSync(mig(dir, "20261129070000_access.sql"), mig(dir, "20261129070000_access_renamed.sql"));
    const r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /Existing migration 20261116201132_seller\.sql is missing/);
    assert.match(r.out, /Existing migration 20261129070000_access\.sql is missing/);
  } finally { cleanup(dir); }
});

test("ordering and exceptions are still enforced alongside the content check", () => {
  const { dir, base } = repo();
  try {
    writeFileSync(mig(dir, "20261117000000_inserted.sql"), "select 1;\n");
    let r = run(dir, base);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /sorts before the latest existing migration 20261129070000/);
    writeFileSync(join(dir, "supabase", "migration-order-exceptions.txt"), "20261117000000\n");
    r = run(dir, base);
    assert.equal(r.code, 0, r.out);
  } finally { cleanup(dir); }
});

test("an unreadable base revision fails loudly instead of silently passing", () => {
  const { dir } = repo();
  try {
    const r = run(dir, "0000000000000000000000000000000000000000");
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /Could not read supabase\/migrations at base revision/);
  } finally { cleanup(dir); }
});
