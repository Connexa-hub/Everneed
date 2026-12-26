#!/usr/bin/env node
/**
 * Read-only B1/B1.5 source preflight.
 * Never connects to Supabase and never applies, repairs, restores, or seeds.
 * Run from repository root: node supabase/ops/b1-b15-staging-preflight.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const manifestPath = "supabase/ops/b1-b15-staging-manifest.json";
const fail = (message) => { console.error(`NOT APPROVED: ${message}`); process.exitCode = 1; };
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const expectedBase = manifest.source.commit;
const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const ancestor = (() => {
  try { execFileSync("git", ["merge-base", "--is-ancestor", expectedBase, "HEAD"]); return true; }
  catch { return false; }
})();
if (!ancestor) fail(`pinned source commit ${expectedBase} is not an ancestor of checked-out HEAD ${head}`);

if (manifest.migrations.length !== 5) fail(`manifest must contain exactly five migrations; found ${manifest.migrations.length}`);
const versions = new Set();
for (const item of manifest.migrations) {
  if (versions.has(item.version)) fail(`duplicate manifest version ${item.version}`);
  versions.add(item.version);
  const bytes = readFileSync(resolve(item.path));
  const actualSha256 = createHash("sha256").update(bytes).digest("hex");
  const actualGitBlob = execFileSync("git", ["hash-object", item.path], { encoding: "utf8" }).trim();
  if (actualSha256 !== item.sha256) fail(`SHA-256 mismatch: ${item.path}; expected ${item.sha256}, got ${actualSha256}`);
  if (actualGitBlob !== item.git_blob_sha1) fail(`Git blob SHA mismatch: ${item.path}; expected ${item.git_blob_sha1}, got ${actualGitBlob}`);
}
if (manifest.candidate_set_is_exact_pending_set !== true) {
  console.error("NOT APPROVED: five-file list is a candidate set, not yet an owner-approved exact pending set.");
}
if (manifest.execution_authorized !== true) {
  console.error("NOT APPROVED: manifest carries no execution authorization; this script cannot authorize writes.");
}
if (manifest.checksum.ledger_checksum_semantics !== "VERIFIED") {
  console.error("NOT APPROVED: native ledger checksum semantics are not verified; SHA-256 source hashes must not be compared to unknown ledger checksum formats.");
}
if (manifest.unresolved_disputed_versions?.length) {
  console.error(`NOT APPROVED: unresolved historical versions: ${manifest.unresolved_disputed_versions.join(", ")}`);
}
if (process.exitCode) process.exit(process.exitCode);
console.log("PASS: pinned five-file source hashes and Git blob IDs match.");
console.log("NO-GO: source integrity alone is not ledger reconciliation, dry-run evidence, rollback approval, or exact-set GO.");
