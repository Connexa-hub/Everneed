#!/usr/bin/env node
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const manifest = JSON.parse(readFileSync("supabase/ops/b1-b15-staging-manifest.json", "utf8"));
const fail = message => { throw new Error("NO-GO: " + message); };
const run = args => execFileSync("git", args, { encoding: "utf8" }).trim();
const sourceCommit = manifest.source.commit;
const actualTree = run(["rev-parse", sourceCommit + "^{tree}"]);
if (actualTree !== manifest.source.tree) fail("pinned source commit/tree mismatch");
const head = run(["rev-parse", "HEAD"]);
try { execFileSync("git", ["merge-base", "--is-ancestor", sourceCommit, "HEAD"]); }
catch { fail("pinned source commit is not an ancestor of reviewed checkout"); }
try { execFileSync("git", ["diff", "--quiet", sourceCommit, "HEAD", "--", "supabase/migrations"]); }
catch { fail("migration source tree changed after pinned commit; refresh manifest and review"); }

const paths = run(["ls-tree", "-r", "--name-only", sourceCommit, "--", "supabase/migrations"])
  .split("\n").filter(path => path.endsWith(".sql")).sort();
if (!paths.length) fail("pinned commit has no migration source files");
const migrations = paths.map(path => {
  const match = path.match(/(?:^|\/)(\d{14})_([A-Za-z0-9][A-Za-z0-9_-]*)\.sql$/);
  if (!match) fail("migration path has no exact version/name: " + path);
  const bytes = Buffer.from(execFileSync("git", ["show", sourceCommit + ":" + path]));
  return {
    version: match[1],
    name: match[2],
    path,
    git_blob_sha1: run(["rev-parse", sourceCommit + ":" + path]),
    sha256: createHash("sha256").update(bytes).digest("hex")
  };
});
const versions = new Set();
for (const migration of migrations) {
  if (versions.has(migration.version)) fail("duplicate pinned source version " + migration.version);
  versions.add(migration.version);
}
const inventory = {
  schema: "everneed.b1-b15.source-inventory.v1",
  source_commit: sourceCommit,
  source_tree: actualTree,
  checked_out_head: head,
  complete: true,
  count: migrations.length,
  migrations
};
writeFileSync("source-inventory.json", JSON.stringify(inventory, null, 2) + "\n");
if (process.argv.includes("--inventory-only")) {
  console.log("SOURCE INVENTORY CAPTURED: " + migrations.length + " pinned migration files; no pending-set or content-equivalence approval implied.");
} else {
  if (manifest.candidate_set_is_exact_pending_set !== true) fail("manifest does not contain a reviewed exact pending set");
  if (manifest.unresolved_disputed_versions?.length) fail("unresolved disputed versions " + manifest.unresolved_disputed_versions.join(","));
  fail("bidirectional source/ledger/pending reconciliation requires a complete session-bound ledger and owner-approved checksum/content canonicalization");
}
