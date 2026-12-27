#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const fail = message => { throw new Error("NO-GO: " + message); };
const readJson = path => JSON.parse(readFileSync(path, "utf8"));
const sha256 = value => createHash("sha256").update(value).digest("hex");
const canonical = value => Array.isArray(value)
  ? "[" + value.map(canonical).join(",") + "]"
  : value && typeof value === "object"
    ? "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}"
    : JSON.stringify(value);

export function validateIdentity(capture, manifest, env = process.env) {
  if (capture?.schema !== "everneed.b1-b15.raw-ledger-capture.v2") fail("wrong raw capture schema");
  const capturedAt = Date.parse(capture.captured_at);
  if (!Number.isFinite(capturedAt) || capturedAt > Date.now() + 60_000) fail("missing or invalid capture timestamp");
  const provenance = capture.capture_provenance || {};
  if (provenance.method !== "single_read_only_sql_statement" || provenance.snapshot_consistent !== true ||
      provenance.row_projection !== "to_jsonb(each complete raw row)" ||
      provenance.target_project_ref_is_expected_metadata_not_session_identity !== true) {
    fail("capture provenance or snapshot-consistency evidence missing");
  }
  const expectedRef = env.EXPECTED_PROJECT_REF;
  const expectedHost = env.EXPECTED_DB_HOST;
  const target = capture.target_metadata || {};
  if (!expectedRef || target.expected_project_ref !== expectedRef || expectedRef !== manifest.target.project_ref) {
    fail("expected Supabase project metadata mismatch");
  }
  if (!expectedHost || target.expected_database_host !== expectedHost || expectedHost !== manifest.target.database_host) {
    fail("expected Supabase database host metadata mismatch");
  }
  const identity = capture.database_identity || {};
  for (const key of ["database", "server_address", "server_port", "server_version", "postmaster_started_at",
    "session_user", "current_user", "system_identifier"]) {
    if (identity[key] === null || identity[key] === undefined || identity[key] === "") fail("live PostgreSQL session identity missing " + key);
  }
  if (!/^\d+$/.test(String(identity.system_identifier))) fail("live PostgreSQL system_identifier is malformed");
  if (!env.EXPECTED_DB_SYSTEM_IDENTIFIER || String(identity.system_identifier) !== String(env.EXPECTED_DB_SYSTEM_IDENTIFIER)) {
    fail("live session system_identifier missing or differs from independently approved expected value");
  }
  let url;
  try { url = new URL(env.SUPABASE_DB_URL); } catch { fail("SUPABASE_DB_URL missing or invalid"); }
  if (url.hostname !== expectedHost) fail("connection URL host differs from expected project host");
  if (capture.complete !== true || !Array.isArray(capture.migrations) ||
      !Number.isInteger(capture.row_count) || capture.migrations.length !== capture.row_count) {
    fail("raw ledger capture incomplete or row count mismatch");
  }
  return { status: "IDENTITY_CAPTURED_FROM_LIVE_SESSION", system_identifier: String(identity.system_identifier) };
}

export function validateLedger(capture, manifest, sourceInventory) {
  if (capture?.schema !== "everneed.b1-b15.raw-ledger-capture.v2" ||
      capture.complete !== true || !Array.isArray(capture.migrations) ||
      capture.migrations.length !== capture.row_count) fail("complete raw ledger capture required");
  if (!Array.isArray(sourceInventory) || sourceInventory.length === 0) fail("complete pinned source migration inventory required");
  if (manifest.candidate_set_is_exact_pending_set !== true) fail("candidate_set_is_exact_pending_set is false or unreviewed");
  const sourceByVersion = new Map();
  for (const source of sourceInventory) {
    if (!/^\d{14}$/.test(String(source.version)) || !source.name || !source.path || !/^[a-f0-9]{64}$/.test(source.sha256)) {
      fail("malformed pinned source inventory entry");
    }
    if (sourceByVersion.has(source.version)) fail("duplicate source migration version " + source.version);
    sourceByVersion.set(source.version, source);
  }
  const ledgerByVersion = new Map();
  for (const row of capture.migrations) {
    if (!row || !/^\d{14}$/.test(String(row.version ?? ""))) fail("raw ledger row missing valid version");
    if (!Array.isArray(row.statements) || row.statements.length === 0 ||
        row.statements.some(statement => typeof statement !== "string" || statement.trim() === "")) {
      fail("raw ledger row missing non-empty statement payload for version " + row.version);
    }
    const version = String(row.version);
    if (ledgerByVersion.has(version)) fail("duplicate raw ledger version " + version);
    ledgerByVersion.set(version, row);
    const source = sourceByVersion.get(version);
    if (!source) fail("ledger version has no pinned source or approved historical exception: " + version);
    if (row.name !== undefined && row.name !== null && row.name !== source.name) {
      fail("ledger/source migration name mismatch for " + version);
    }
  }
  const checksumColumns = [...new Set(capture.migrations.flatMap(row =>
    Object.keys(row).filter(key => /(checksum|sha.?256|md5|digest|hash)/i.test(key))))];
  if (checksumColumns.length === 0) fail("native ledger checksum is missing; capture digest is not a substitute");
  const semantics = manifest.checksum?.native_ledger_checksum_semantics;
  if (!semantics || semantics.approval_ref === undefined || !semantics.algorithm || !semantics.scope ||
      !semantics.normalization) fail("native checksum algorithm/scope/normalization lacks owner-approved semantics");
  fail("native checksum comparison is not implemented for the owner-approved ledger checksum semantics; fail closed: " + checksumColumns.join(","));
}

function parseVersionNames(output) {
  const rows = [];
  const re = /(?:^|[^0-9])(20\d{12})[_-]([A-Za-z0-9][A-Za-z0-9_-]*?)(?:\.sql)?(?=$|[^A-Za-z0-9_-])/gm;
  for (const match of output.matchAll(re)) rows.push({ version: match[1], name: match[2].replace(/[_-]+$/, "") });
  return rows;
}
export function validateMigrationList(output, expected) {
  const actual = parseVersionNames(output);
  if (!actual.length) fail("migration-list output has no parseable version/name rows");
  const seen = new Set();
  for (const row of actual) {
    if (seen.has(row.version)) fail("duplicate migration-list version " + row.version);
    seen.add(row.version);
  }
  if (actual.length !== expected.length || actual.some((row, index) =>
    row.version !== expected[index].version || row.name !== expected[index].name)) {
    fail("migration-list version/name/order does not equal the exact reviewed inventory");
  }
  return { status: "PASS_EXACT_VERSION_NAME_ORDER", rows: actual };
}

export function validateDryRun(output, expectedPending) {
  const actual = parseVersionNames(output);
  if (!actual.length) fail("dry-run output has no parseable version/name rows");
  const seen = new Set();
  for (const row of actual) {
    if (seen.has(row.version)) fail("duplicate dry-run version " + row.version);
    seen.add(row.version);
  }
  if (actual.length !== expectedPending.length || actual.some((row, index) =>
    row.version !== expectedPending[index].version || row.name !== expectedPending[index].name)) {
    fail("dry-run version/name/order differs from the exact reconciled pending set");
  }
  return { status: "PASS_EXACT_PENDING_VERSION_NAME_ORDER", rows: actual };
}

export function requireExecutionReady(manifest, ledgerResult, sourceResult) {
  if (manifest.status !== "RECONCILED_READY_FOR_READ_ONLY_DRY_RUN" ||
      manifest.candidate_set_is_exact_pending_set !== true ||
      manifest.execution_authorized !== false) fail("manifest is not owner-reviewed exact pending-set preflight");
  if (manifest.unresolved_disputed_versions?.length) fail("unresolved disputed versions remain");
  if (ledgerResult?.source_to_ledger_content_equivalence !== "PROVEN_OWNER_APPROVED_CANONICALIZATION") {
    fail("source-to-ledger content equivalence is not proven");
  }
  if (sourceResult?.status !== "PASS_COMPLETE_BIDIRECTIONAL_SOURCE_INVENTORY") {
    fail("complete bidirectional source inventory reconciliation missing");
  }
  return true;
}

const args = process.argv.slice(2);
if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  try {
    const options = {};
    for (let index = 0; index < args.length; index += 2) options[args[index].replace(/^--/, "")] = args[index + 1];
    const manifest = readJson(options.manifest || "supabase/ops/b1-b15-staging-manifest.json");
    if (options.ledger) {
      const capture = readJson(options.ledger);
      const identity = validateIdentity(capture, manifest);
      const source = readJson(options.inventory || "source-inventory.json");
      const ledger = validateLedger(capture, manifest, source.migrations);
      writeFileSync("ledger-reconciliation.json", JSON.stringify({ identity, ledger }, null, 2) + "\n");
    }
    if (options["migration-list"]) {
      const source = readJson(options.inventory || "source-inventory.json");
      const result = validateMigrationList(readFileSync(options["migration-list"], "utf8"), source.migrations);
      writeFileSync("migration-list-reconciliation.json", JSON.stringify(result, null, 2) + "\n");
    }
    if (options["dry-run"]) {
      const pending = readJson(options.pending || "pending-set.json");
      const result = validateDryRun(readFileSync(options["dry-run"], "utf8"), pending.migrations);
      writeFileSync("dry-run-reconciliation.json", JSON.stringify(result, null, 2) + "\n");
    }
    if (!options.ledger && !options["migration-list"] && !options["dry-run"]) fail("provide --ledger, --migration-list or --dry-run");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
