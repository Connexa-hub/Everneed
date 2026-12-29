#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { verifyEvidenceBundle, createImmutableEvidenceResolver, parseJsonNoDuplicateKeys, validateSourceInventoryClasses, verifyPinnedSourceInventory, normalizeSourceInventoryV2 } from "./b1-b15-evidence-verifier.mjs";

const REQUIRED_DISPUTED_VERSIONS = ["20261215063000", "20261215083000", "20261221020000"];
const fail = message => { throw new Error("NO-GO: " + message); };
const readJson = path => parseJsonNoDuplicateKeys(readFileSync(path, "utf8"));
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
  const expectedDatabase = env.EXPECTED_DB_NAME;
  const expectedPort = Number(env.EXPECTED_DB_PORT);
  const urlDatabase = url.pathname.startsWith("/") ? url.pathname.slice(1) : url.pathname;
  if (!expectedDatabase || identity.database !== expectedDatabase || urlDatabase !== expectedDatabase) {
    fail("actual PostgreSQL database differs from the approved database target");
  }
  if (!Number.isInteger(expectedPort) || Number(identity.server_port) !== expectedPort ||
      Number(url.port || "5432") !== expectedPort) fail("actual PostgreSQL port differs from the approved target");
  const actualMajor = String(identity.server_version).split(".")[0];
  const expectedMajor = String(manifest.target.postgres_version).split(".")[0];
  if (actualMajor !== expectedMajor) fail("actual PostgreSQL server major version differs from project metadata");
  if (capture.complete !== true || !Array.isArray(capture.migrations) ||
      !Number.isInteger(capture.row_count) || capture.migrations.length !== capture.row_count) {
    fail("raw ledger capture incomplete or row count mismatch");
  }
  return { status: "IDENTITY_CAPTURED_FROM_LIVE_SESSION", system_identifier: String(identity.system_identifier) };
}

export function validateLedger(capture, manifest, inventory, expectedCheckoutSha = process.env.GITHUB_SHA) {
  if (inventory?.schema === "everneed.b1-b15.source-inventory.v2") {
    validateSourceInventoryClasses(inventory);
    if (inventory.source_commit !== manifest.source?.commit || inventory.source_tree !== manifest.source?.tree) {
      fail("v2 inventory differs from exact manifest source commit/tree");
    }
    verifyPinnedSourceInventory(inventory, {
      expectedCommit: manifest.source.commit,
      expectedTree: manifest.source.tree
    });
    inventory = normalizeSourceInventoryV2(inventory, expectedCheckoutSha);
  }
  if (capture?.schema !== "everneed.b1-b15.raw-ledger-capture.v2" ||
      capture.complete !== true || !Array.isArray(capture.migrations) ||
      !Number.isInteger(capture.row_count) || capture.migrations.length !== capture.row_count) {
    fail("complete raw ledger capture required");
  }
  if (!inventory || inventory.schema !== "everneed.b1-b15.source-inventory.v1" ||
      inventory.complete !== true || !Array.isArray(inventory.migrations) ||
      !Number.isInteger(inventory.count) || inventory.count !== inventory.migrations.length ||
      !/^[a-f0-9]{40}$/.test(inventory.source_commit || "") ||
      !/^[a-f0-9]{40}$/.test(inventory.source_tree || "") ||
      !/^[a-f0-9]{40}$/.test(inventory.checked_out_head || "") ||
      !/^[a-f0-9]{40}$/.test(expectedCheckoutSha || "") || inventory.checked_out_head !== expectedCheckoutSha ||
      !manifest.source ||
      inventory.source_commit !== manifest.source.commit ||
      inventory.source_tree !== manifest.source.tree) {
    fail("complete pinned source inventory envelope/schema/count/commit/tree/checked-out-head binding required");
  }
  const sourceInventory = inventory.migrations;
  if (sourceInventory.length === 0) fail("complete pinned source migration inventory required");
  if (manifest.candidate_set_is_exact_pending_set !== true) fail("candidate_set_is_exact_pending_set is false or unreviewed");
  const pendingEvidence = manifest.exact_pending_set_evidence;
  const evidenceVersions = Array.isArray(pendingEvidence?.candidate_versions) ? pendingEvidence.candidate_versions : [];
  const manifestVersions = (manifest.migrations || []).map(row => row.version);
  if (pendingEvidence?.schema !== "everneed.b1-b15.exact-pending-set-evidence.v1" ||
      pendingEvidence.status !== "OWNER_APPROVED_EXACT_PENDING_SET" ||
      pendingEvidence.derivation !== "PINNED_SOURCE_MINUS_COMPLETE_RAW_LEDGER" ||
      !pendingEvidence.source_inventory_ref || !pendingEvidence.complete_raw_ledger_ref ||
      !pendingEvidence.owner_approval_ref ||
      evidenceVersions.length !== manifestVersions.length ||
      evidenceVersions.some((version, index) => version !== manifestVersions[index])) {
    fail("exact pending-set evidence envelope is incomplete, unapproved or differs from manifest candidates");
  }
  const sourceByVersion = new Map();
  for (const source of sourceInventory) {
    if (!source || typeof source.version !== "string" || !/^\d{14}$/.test(source.version) ||
        typeof source.name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(source.name) ||
        typeof source.path !== "string" ||
        source.path !== "supabase/migrations/" + source.version + "_" + source.name + ".sql" ||
        !/^[a-f0-9]{64}$/.test(source.sha256 || "") ||
        !/^[a-f0-9]{40}$/.test(source.git_blob_sha1 || "")) {
      fail("malformed pinned source inventory entry or non-canonical version/name/path");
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
    if (typeof row.name !== "string" || row.name.trim() === "") {
      fail("raw ledger row missing non-empty migration name for " + version);
    }
    if (row.name !== source.name) {
      fail("ledger/source migration name mismatch for " + version);
    }
  }
  const disputeRows = new Map((manifest.disputed_version_evidence?.versions || []).map(row => [row.version, row]));
  const unresolved = [];
  for (const version of REQUIRED_DISPUTED_VERSIONS) {
    const row = disputeRows.get(version);
    if (!row || row.status !== "RESOLVED" || !row.source_identity?.filename ||
        !row.source_identity?.commit || !row.source_identity?.tree ||
        !row.source_identity?.git_blob_sha1 || !row.source_identity?.sha256 ||
        !row.ledger_evidence?.complete_export_ref ||
        !(row.ledger_evidence?.raw_row_ref || row.ledger_evidence?.proven_absence_ref) ||
        !row.owner_disposition?.decision_ref || !row.owner_disposition?.decision) unresolved.push(version);
  }
  if (unresolved.length || manifest.unresolved_disputed_versions?.length) {
    fail("unresolved disputed versions lack authoritative source/ledger evidence and owner disposition: " +
      [...new Set([...unresolved, ...(manifest.unresolved_disputed_versions || [])])].join(","));
  }
  const checksumColumns = [...new Set(capture.migrations.flatMap(row =>
    Object.keys(row).filter(key => /(checksum|sha.?256|md5|digest|hash)/i.test(key))))];
  if (!checksumColumns.length) fail("native ledger checksum is missing; capture digest is not a substitute");
  const checksum = manifest.checksum?.native_ledger_checksum_semantics;
  if (!checksum?.approval_ref || !checksum.column || !checksum.algorithm || checksum.scope !== "EXACT_SOURCE_FILE_BYTES" || checksum.normalization !== "EXACT_BYTES_NO_NORMALIZATION") {
    fail("native checksum algorithm/scope/normalization/column lacks owner-approved semantics");
  }
  if (checksumColumns.length !== 1 || checksumColumns[0] !== checksum.column) {
    fail("unexpected or multiple checksum-like raw ledger columns; owner must reconcile every native checksum field");
  }
  const statementSemantics = manifest.checksum?.statement_payload_semantics;
  if (!statementSemantics?.approval_ref || statementSemantics.canonicalization !== "SINGLE_STATEMENT_EXACT_SOURCE_FILE_BYTES") {
    fail("source-to-ledger statement canonicalization lacks owner approval");
  }
  const digest = algorithm => {
    try { return createHash(algorithm); } catch { fail("unsupported owner-approved checksum algorithm " + algorithm); }
  };
  for (const [version, row] of ledgerByVersion) {
    const source = sourceByVersion.get(version);
    if (!Object.prototype.hasOwnProperty.call(row, checksum.column) || row[checksum.column] == null || row[checksum.column] === "") {
      fail("native checksum missing for ledger version " + version);
    }
    const sourceBytes = readFileSync(source.path);
    if (sha256(sourceBytes) !== source.sha256) fail("pinned source-file SHA-256 mismatch for version " + version);
    const expectedChecksum = digest(checksum.algorithm).update(sourceBytes).digest("hex").toLowerCase();
    if (String(row[checksum.column]).toLowerCase() !== expectedChecksum) {
      fail("native checksum/source bytes mismatch for version " + version);
    }
    if (row.statements.length !== 1 || !Buffer.from(row.statements[0], "utf8").equals(sourceBytes)) {
      fail("ledger statement payload/source bytes mismatch for version " + version);
    }
  }
  const pending = sourceInventory.filter(source => !ledgerByVersion.has(source.version));
  const expectedPending = manifest.migrations || [];
  if (pending.length !== expectedPending.length || pending.some((item, index) =>
    item.version !== expectedPending[index]?.version || item.name !== expectedPending[index]?.name ||
    item.path !== expectedPending[index]?.path || item.sha256 !== expectedPending[index]?.sha256 || item.git_blob_sha1 !== expectedPending[index]?.git_blob_sha1)) {
    fail("derived source-minus-ledger pending set does not exactly equal the reviewed manifest candidates");
  }
  if (manifest.candidate_set_is_exact_pending_set !== true) fail("candidate_set_is_exact_pending_set is false or unreviewed");
  return {
    status: "PASS_COMPLETE_BIDIRECTIONAL_SOURCE_INVENTORY",
    source_count: sourceInventory.length,
    legacy_count: Array.isArray(inventory.legacy_files) ? inventory.legacy_files.length : 0,
    total_source_file_count: sourceInventory.length + (Array.isArray(inventory.legacy_files) ? inventory.legacy_files.length : 0),
    source_commit: inventory.source_commit,
    source_tree: inventory.source_tree,
    ledger_count: capture.migrations.length,
    pending_count: pending.length,
    source_to_ledger_content_equivalence: "PROVEN_OWNER_APPROVED_CANONICALIZATION",
    checksum_column: checksum.column,
    checksum_algorithm: checksum.algorithm,
    pending: pending.map(({version,name,path,sha256,git_blob_sha1}) => ({version,name,path,sha256,git_blob_sha1}))
  };
}

function parseVersionNames(output) {
  const rows = [];
  const re = /(?:^|[^0-9])(20\d{12})[_-]([A-Za-z0-9][A-Za-z0-9_-]*?)(?:\.sql)?(?=$|[^A-Za-z0-9_-])/gm;
  for (const match of output.matchAll(re)) rows.push({ version: match[1], name: match[2].replace(/[_-]+$/, "") });
  return rows;
}
export function validateMigrationList(output, inventory, capture, expectedSource) {
  if (inventory?.schema === "everneed.b1-b15.source-inventory.v2") {
    if (!expectedSource || inventory.source_commit !== expectedSource.commit || inventory.source_tree !== expectedSource.tree) {
      fail("v2 migration-list inventory differs from independently pinned manifest source commit/tree");
    }
    verifyPinnedSourceInventory(inventory, {
      expectedCommit: expectedSource.commit,
      expectedTree: expectedSource.tree,
      repositoryRoot: expectedSource.repositoryRoot
    });
    inventory = normalizeSourceInventoryV2(inventory, inventory.source_commit);
  }
  if (capture?.schema !== "everneed.b1-b15.raw-ledger-capture.v2" || capture.complete !== true ||
      !Array.isArray(capture.migrations) || !Number.isInteger(capture.row_count) ||
      capture.migrations.length !== capture.row_count) {
    fail("complete raw ledger capture required for CLI migration-list reconciliation");
  }
  if (!inventory || inventory.schema !== "everneed.b1-b15.source-inventory.v1" ||
      inventory.complete !== true || !Array.isArray(inventory.migrations) ||
      !Number.isInteger(inventory.count) || inventory.count !== inventory.migrations.length) {
    fail("complete source inventory envelope required for CLI migration-list reconciliation");
  }
  const sourceInventory = inventory.migrations;
  if (sourceInventory.length === 0) fail("complete source migration inventory must be non-empty for CLI migration-list reconciliation");
  const sourceVersions = sourceInventory.map(row => row.version);
  const ledgerVersions = (capture?.migrations || []).map(row => String(row.version));
  const sourceByVersion = new Map(sourceInventory.map(row => [row.version, row]));
  for (const row of capture?.migrations || []) {
    const source = sourceByVersion.get(String(row.version));
    if (!source || typeof row.name !== "string" || row.name.trim() === "" || row.name !== source.name) {
      fail("CLI/ledger/source migration name reconciliation failed for " + row.version);
    }
  }
  const lines = String(output).split(/\r?\n/);
  const headerIndex = lines.findIndex(line => {
    const cols = line.split("|").map(value => value.trim().toUpperCase());
    return cols.length >= 2 && cols[0] === "LOCAL" && cols[1] === "REMOTE";
  });
  if (headerIndex < 0) fail("migration-list output lacks explicit LOCAL and REMOTE columns");
  const local = [];
  const remote = [];
  for (const line of lines.slice(headerIndex + 1)) {
    if (!line.trim() || /^(?=.*[-+])[-+|\s]+$/.test(line)) continue;
    if (!line.includes("|")) {
      if (/20\d{12}/.test(line)) fail("migration-list contains an unparsed migration-looking row");
      continue;
    }
    const columns = line.split("|");
    const parseCell = (cell, side) => {
      const value = cell.trim();
      if (!value) return null;
      if (!/^20\d{12}$/.test(value)) fail("migration-list " + side + " cell is partially parsed or malformed");
      return value;
    };
    const localVersion = parseCell(columns[0], "LOCAL");
    const remoteVersion = parseCell(columns[1], "REMOTE");
    if (localVersion === null && remoteVersion === null) fail("migration-list contains a blank/unparsed row");
    local.push(localVersion);
    remote.push(remoteVersion);
  }
  if (local.length === 0) fail("migration-list output contains only a header and no data rows");
  const compactLocal = local.filter(Boolean);
  const compactRemote = remote.filter(Boolean);
  if (compactLocal.length !== sourceVersions.length || compactLocal.some((version, index) => version !== sourceVersions[index])) {
    fail("CLI migration-list LOCAL versions differ from the complete pinned source inventory");
  }
  if (compactRemote.length !== ledgerVersions.length || compactRemote.some((version, index) => version !== ledgerVersions[index])) {
    fail("CLI migration-list REMOTE versions differ from the complete raw ledger");
  }
  return {
    status: "PASS_EXACT_LOCAL_REMOTE_VERSION_NAME_RECONCILIATION",
    local: local.map(version => version ? ({ version, name: sourceByVersion.get(version).name }) : null),
    remote: remote.map(version => version ? ({ version, name: sourceByVersion.get(version).name }) : null)
  };
}
export function validateDryRun(output, expectedPending) {
  const text = String(output);
  if (!text.trim()) fail("dry-run output is empty or incomplete");
  if (/no migrations to apply|no pending migrations/i.test(text) && expectedPending.length) {
    fail("dry-run reports no migrations while the exact pending set is non-empty");
  }
  const actual = [];
  for (const line of text.split(/\r?\n/)) {
    if (!/20\d{12}/.test(line)) continue;
    const rows = parseVersionNames(line);
    if (rows.length !== 1) fail("dry-run contains an unparsed or partial migration-looking row");
    actual.push(rows[0]);
  }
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
      if (manifest.candidate_set_is_exact_pending_set !== true) fail("candidate_set_is_exact_pending_set is false or unreviewed");
      if (source?.schema !== "everneed.b1-b15.source-inventory.v2") fail("operational ledger CLI requires the complete v2 timestamped-plus-legacy inventory");
      const ledger = validateLedger(capture, manifest, source, process.env.GITHUB_SHA);
      const evidenceBundle = readJson(options["evidence-bundle"] || "evidence-bundle.json");
      const evidenceStore = options["evidence-store"] || "evidence-store";
      const evidenceValidation = await verifyEvidenceBundle(evidenceBundle, {
        expectedScope: {
          repository: manifest.source.repository,
          commit: manifest.source.commit,
          tree: manifest.source.tree,
          environment: "everneed-staging-b1",
          target: manifest.target.project_ref
        },
        resolveArtifact: createImmutableEvidenceResolver(evidenceStore),
        stateStore: undefined
      });
      if (evidenceValidation.status !== "EVIDENCE_VALIDATED_ONLY") fail("authenticated evidence validation did not pass");

      requireExecutionReady(manifest, ledger, ledger);
      writeFileSync("ledger-reconciliation.json", JSON.stringify({ identity, ledger, evidenceValidation }, null, 2) + "\n");
      writeFileSync("pending-set.json", JSON.stringify({ migrations: ledger.pending }, null, 2) + "\n");
    }
    if (options["migration-list"]) {
      const source = readJson(options.inventory || "source-inventory.json");
      if (source?.schema !== "everneed.b1-b15.source-inventory.v2") fail("operational migration-list CLI requires the complete v2 timestamped-plus-legacy inventory");
      const capture = readJson(options.ledger || "live-ledger.json");
      const result = validateMigrationList(readFileSync(options["migration-list"], "utf8"), source, capture, manifest.source);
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
