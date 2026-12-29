import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  validateIdentity, validateLedger, validateMigrationList, validateDryRun, requireExecutionReady
} from "./b1-b15-gate.mjs";

const manifest = {
  status: "DRAFT_FAIL_CLOSED_NO_GO",
  candidate_set_is_exact_pending_set: true,
  exact_pending_set_evidence: {
    schema: "everneed.b1-b15.exact-pending-set-evidence.v1",
    status: "OWNER_APPROVED_EXACT_PENDING_SET",
    derivation: "PINNED_SOURCE_MINUS_COMPLETE_RAW_LEDGER",
    source_inventory_ref: "fixture-source-inventory",
    complete_raw_ledger_ref: "fixture-complete-ledger",
    owner_approval_ref: "fixture-owner-approval",
    candidate_versions: ["20261123030000"]
  },
  execution_authorized: false,
  unresolved_disputed_versions: [],
  // Synthetic fixture evidence only; never copy these values into the real manifest.
  disputed_version_evidence: { versions: ["20261215063000", "20261215083000", "20261221020000"].map(version => ({
    version, status: "RESOLVED",
    source_identity: { filename: version + "_fixture.sql", commit: "fixture-commit", tree: "fixture-tree", git_blob_sha1: "b".repeat(40), sha256: "a".repeat(64) },
    ledger_evidence: { complete_export_ref: "fixture-export", raw_row_ref: "fixture-row" },
    owner_disposition: { decision_ref: "fixture-owner-decision", decision: "TEST_FIXTURE_ONLY" }
  })) },
  source: { commit: "a".repeat(40), tree: "c".repeat(40) },
  target: {
    project_ref: "vjiadqygpyebpisxslbx",
    database_host: "db.vjiadqygpyebpisxslbx.supabase.co",
    postgres_version: "17.12.0.002"
  },
  checksum: {},
  migrations: [{ version: "20261123030000", name: "official_store_public_visibility" }]
};
const expectedCheckoutHead = "d".repeat(40);
const env = {
  EXPECTED_PROJECT_REF: "vjiadqygpyebpisxslbx",
  EXPECTED_DB_HOST: "db.vjiadqygpyebpisxslbx.supabase.co",
  EXPECTED_DB_NAME: "postgres",
  EXPECTED_DB_PORT: "5432",
  EXPECTED_DB_SYSTEM_IDENTIFIER: "7706911810389542245",
  SUPABASE_DB_URL: "postgresql://readonly:secret@db.vjiadqygpyebpisxslbx.supabase.co:5432/postgres"
};
const capture = () => ({
  schema: "everneed.b1-b15.raw-ledger-capture.v2",
  captured_at: new Date().toISOString(),
  capture_provenance: {
    method: "single_read_only_sql_statement",
    row_projection: "to_jsonb(each complete raw row)",
    snapshot_consistent: true,
    target_project_ref_is_expected_metadata_not_session_identity: true
  },
  target_metadata: {
    expected_project_ref: manifest.target.project_ref,
    expected_database_host: manifest.target.database_host
  },
  database_identity: {
    database: "postgres", server_address: "10.0.0.1", server_port: 5432,
    server_version: "17.12", postmaster_started_at: "2026-12-27T00:00:00Z",
    session_user: "readonly", current_user: "readonly",
    system_identifier: env.EXPECTED_DB_SYSTEM_IDENTIFIER
  },
  complete: true,
  row_count: 1,
  migrations: [{
    version: "20261116000000",
    name: "historical_migration",
    statements: ["select 1;"],
    checksum: "abc"
  }]
});
const inventory = [{
  version: "20261116000000", name: "historical_migration",
  path: "supabase/migrations/20261116000000_historical_migration.sql",
  sha256: "a".repeat(64),
  git_blob_sha1: "b".repeat(40)
}];
const validateLedgerAtHead = (c, m, i) => validateLedger(c, m, i, expectedCheckoutHead);
const rawLedgerEnvelope = (migrations = []) => ({ schema: "everneed.b1-b15.raw-ledger-capture.v2", complete: true, row_count: migrations.length, migrations });
const inventoryEnvelope = (migrations = inventory) => ({
  schema: "everneed.b1-b15.source-inventory.v1",
  source_commit: manifest.source.commit,
  source_tree: manifest.source.tree,
  checked_out_head: expectedCheckoutHead,
  complete: true,
  count: migrations.length,
  migrations: migrations.map(row => ({ ...row }))
});
const listInventory = [{ ...inventory[0], version: "20261116000000", name: "historical_migration", path: "supabase/migrations/20261116000000_historical_migration.sql" }];

test("accepts identity captured from the actual PostgreSQL session", () =>
  assert.equal(validateIdentity(capture(), manifest, env).status, "IDENTITY_CAPTURED_FROM_LIVE_SESSION"));
test("rejects wrong expected project metadata", () => {
  const x = capture(); x.target_metadata.expected_project_ref = "wrong";
  assert.throws(() => validateIdentity(x, manifest, env), /expected Supabase project metadata/);
});
test("rejects project ref represented only as a session-derived field", () => {
  const x = capture(); delete x.target_metadata.expected_project_ref;
  assert.throws(() => validateIdentity(x, manifest, env), /expected Supabase project metadata/);
});
test("rejects wrong live system identifier", () => {
  const x = capture(); x.database_identity.system_identifier = "wrong";
  assert.throws(() => validateIdentity(x, manifest, env), /system_identifier/);
});
test("rejects missing live system identifier", () => {
  const x = capture(); delete x.database_identity.system_identifier;
  assert.throws(() => validateIdentity(x, manifest, env), /session identity missing system_identifier/);
});
test("rejects absent expected system identifier", () =>
  assert.throws(() => validateIdentity(capture(), manifest, { ...env, EXPECTED_DB_SYSTEM_IDENTIFIER: "" }), /independently approved expected value/));
test("rejects incorrect database host", () =>
  assert.throws(() => validateIdentity(capture(), manifest, { ...env, SUPABASE_DB_URL: "postgres://x@wrong.invalid/db" }), /connection URL host/));
test("rejects a different database reached on the expected cluster", () => {
  const x = capture(); x.database_identity.database = "template1";
  assert.throws(() => validateIdentity(x, manifest, env), /actual PostgreSQL database differs/);
});
test("rejects a different server port", () => {
  const x = capture(); x.database_identity.server_port = 6543;
  assert.throws(() => validateIdentity(x, manifest, env), /actual PostgreSQL port differs/);
});
test("rejects incomplete provenance", () => {
  const x = capture(); x.capture_provenance.snapshot_consistent = false;
  assert.throws(() => validateIdentity(x, manifest, env), /provenance/);
});
test("rejects missing capture timestamp", () => {
  const x = capture(); x.captured_at = "not-a-date";
  assert.throws(() => validateIdentity(x, manifest, env), /capture timestamp/);
});
test("rejects incomplete raw ledger", () => {
  const x = capture(); x.complete = false;
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /complete raw ledger/);
});
test("rejects row count mismatch", () => {
  const x = capture(); x.row_count = 2;
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /complete raw ledger/);
});
test("rejects absent exact pending-set attestation", () => {
  const x = capture();
  assert.throws(() => validateLedgerAtHead(x, { ...manifest, candidate_set_is_exact_pending_set: false }, inventoryEnvelope()), /candidate_set_is_exact_pending_set/);
});
test("rejects missing exact pending-set evidence despite boolean attestation", () => {
  const x = capture();
  const unproven = { ...manifest, exact_pending_set_evidence: null };
  assert.throws(() => validateLedgerAtHead(x, unproven, inventoryEnvelope()), /exact pending-set evidence envelope/);
});
test("rejects exact pending-set evidence candidate drift", () => {
  const x = capture();
  const drift = { ...manifest, exact_pending_set_evidence: {
    ...manifest.exact_pending_set_evidence, candidate_versions: ["20261123040000"]
  }};
  assert.throws(() => validateLedgerAtHead(x, drift, inventoryEnvelope()), /exact pending-set evidence envelope/);
});
test("rejects missing statements payload", () => {
  const x = capture(); delete x.migrations[0].statements;
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /statement payload/);
});
test("rejects empty statements payload", () => {
  const x = capture(); x.migrations[0].statements = [];
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /statement payload/);
});
test("rejects malformed statement payload", () => {
  const x = capture(); x.migrations[0].statements = [null];
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /statement payload/);
});
test("rejects duplicate ledger versions", () => {
  const x = capture(); x.migrations.push({ ...x.migrations[0] }); x.row_count = 2;
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /duplicate raw ledger version/);
});
test("rejects ledger version absent from pinned source", () => {
  const x = capture(); x.migrations[0].version = "20261116000001";
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /no pinned source/);
});
test("rejects ledger/source name mismatch", () => {
  const x = capture(); x.migrations[0].name = "wrong_name";
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /name mismatch/);
});
test("rejects missing ledger migration name", () => {
  const x = capture(); delete x.migrations[0].name;
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /missing non-empty migration name/);
});
test("rejects null ledger migration name", () => {
  const x = capture(); x.migrations[0].name = null;
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /missing non-empty migration name/);
});
test("rejects empty or whitespace ledger migration name", () => {
  for (const name of ["", "   "]) {
    const x = capture(); x.migrations[0].name = name;
    assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /missing non-empty migration name/);
  }
});
test("rejects a bare migration array instead of a complete inventory envelope", () =>
  assert.throws(() => validateLedgerAtHead(capture(), manifest, inventory), /inventory envelope/));
test("rejects wrong inventory schema", () => {
  const source = inventoryEnvelope(); source.schema = "wrong";
  assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /inventory envelope/);
});
test("rejects incomplete inventory envelope", () => {
  const source = inventoryEnvelope(); source.complete = false;
  assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /inventory envelope/);
});
test("rejects inventory count mismatch", () => {
  const source = inventoryEnvelope(); source.count += 1;
  assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /inventory envelope/);
});
test("rejects inventory pinned commit mismatch", () => {
  const source = inventoryEnvelope(); source.source_commit = "e".repeat(40);
  assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /inventory envelope/);
});
test("rejects inventory pinned tree mismatch", () => {
  const source = inventoryEnvelope(); source.source_tree = "f".repeat(40);
  assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /inventory envelope/);
});
test("rejects a well-formed but unrelated checked-out head", () => {
  const source = inventoryEnvelope(); source.checked_out_head = "e".repeat(40);
  assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /checked-out-head binding/);
});
test("rejects non-string source inventory names and paths", () => {
  for (const [key, value] of [["name", 7], ["name", " "], ["path", null], ["path", 9]]) {
    const source = inventoryEnvelope(); source.migrations[0][key] = value;
    assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /non-canonical version\/name\/path/);
  }
});
test("rejects source inventory path/version/name disagreement", () => {
  for (const path of ["supabase/migrations/20261116000000_other.sql", "supabase/migrations/20261116000001_historical_migration.sql", "../supabase/migrations/20261116000000_historical_migration.sql"]) {
    const source = inventoryEnvelope(); source.migrations[0].path = path;
    assert.throws(() => validateLedgerAtHead(capture(), manifest, source), /non-canonical version\/name\/path/);
  }
});
test("rejects missing native checksum instead of substituting capture digest", () => {
  const x = capture(); delete x.migrations[0].checksum;
  assert.throws(() => validateLedgerAtHead(x, manifest, inventoryEnvelope()), /native ledger checksum is missing/);
});
test("rejects unknown native checksum semantics", () =>
  assert.throws(() => validateLedgerAtHead(capture(), manifest, inventoryEnvelope()), /checksum algorithm\/scope\/normalization/));
test("rejects unresolved disputed versions", () =>
  assert.throws(() => validateLedgerAtHead(capture(), { ...manifest, unresolved_disputed_versions: ["20261215063000"] }, inventoryEnvelope()), /unresolved disputed/));
test("migration list requires and reconciles LOCAL and REMOTE columns", () => {
  const ledger = rawLedgerEnvelope([{ version: "20261116000000", name: "historical_migration" }]);
  const result = validateMigrationList("LOCAL | REMOTE | TIME (UTC)\n20261116000000 | 20261116000000 | 2026-12-01", inventoryEnvelope(inventory), ledger);
  assert.equal(result.status, "PASS_EXACT_LOCAL_REMOTE_VERSION_NAME_RECONCILIATION");
});
test("migration list rejects local-only output", () =>
  assert.throws(() => validateMigrationList("LOCAL | TIME (UTC)\n20261116000000 | 2026-12-01", inventoryEnvelope(inventory), rawLedgerEnvelope([])), /lacks explicit LOCAL and REMOTE/));
test("migration list rejects remote-only output", () =>
  assert.throws(() => validateMigrationList("REMOTE | TIME (UTC)\n20261116000000 | 2026-12-01", inventoryEnvelope(inventory), rawLedgerEnvelope([])), /lacks explicit LOCAL and REMOTE/));
test("migration list rejects missing two-column table and partial output", () =>
  assert.throws(() => validateMigrationList("20261116000000_historical_migration.sql", inventoryEnvelope(inventory), rawLedgerEnvelope([])), /lacks explicit LOCAL and REMOTE/));
test("migration list rejects an incomplete raw ledger envelope", () =>
  assert.throws(() => validateMigrationList(
    "LOCAL | REMOTE | TIME (UTC)\n20261116000000 | 20261116000000 | 2026-12-01",
    inventoryEnvelope(inventory), { schema: "everneed.b1-b15.raw-ledger-capture.v2", complete: false, row_count: 1, migrations: [{ version: "20261116000000", name: "historical_migration" }] }
  ), /complete raw ledger capture/));
test("migration list rejects missing ledger names instead of silently omitting them", () => {
  const row = { version: "20261116000000" };
  assert.throws(() => validateMigrationList(
    "LOCAL | REMOTE | TIME (UTC)\n20261116000000 | 20261116000000 | 2026-12-01",
    inventoryEnvelope(inventory), rawLedgerEnvelope([row])
  ), /migration name reconciliation failed/);
});
test("migration list rejects a blank row after the header", () =>
  assert.throws(() => validateMigrationList(
    "LOCAL | REMOTE | TIME (UTC)\n |  | ",
    inventoryEnvelope(inventory), rawLedgerEnvelope([])
  ), /blank\/unparsed row/));

test("migration list rejects an empty complete source inventory", () =>
  assert.throws(() => validateMigrationList(
    "LOCAL | REMOTE | TIME (UTC)\n",
    inventoryEnvelope([]), rawLedgerEnvelope([])
  ), /source migration inventory must be non-empty/));

test("migration list rejects header-only output with a non-empty source inventory", () =>
  assert.throws(() => validateMigrationList(
    "LOCAL | REMOTE | TIME (UTC)\n",
    inventoryEnvelope(inventory), rawLedgerEnvelope([])
  ), /only a header and no data rows/));

test("migration list rejects malformed migration-looking rows", () =>
  assert.throws(() => validateMigrationList("LOCAL | REMOTE | TIME (UTC)\n20261116000000 | unknown | now", inventoryEnvelope(inventory), rawLedgerEnvelope([])), /REMOTE cell is partially parsed/));

test("dry-run compares exact names, versions and order", () =>
  assert.equal(validateDryRun("Would apply 20261116000000_historical_migration.sql", inventory).status, "PASS_EXACT_PENDING_VERSION_NAME_ORDER"));
test("dry-run rejects reordered or extra migrations", () =>
  assert.throws(() => validateDryRun("20261116000001_extra.sql\n20261116000000_historical_migration.sql", inventory), /version\/name\/order/));
test("dry-run rejects empty and no-migrations output for a non-empty set", () => {
  assert.throws(() => validateDryRun("", inventory), /empty or incomplete/);
  assert.throws(() => validateDryRun("No migrations to apply", inventory), /reports no migrations/);
});
test("dry-run rejects partial and unparsed migration-looking output", () => {
  assert.throws(() => validateDryRun("Would apply 20261116000000_historical_migration.sql", [...inventory, {version:"20261116000001",name:"other"}]), /version\/name\/order/);
  assert.throws(() => validateDryRun("Would apply 20261116000000_historical_migration.sql\n20261116000001 ???", inventory), /unparsed or partial/);
});

test("unproven source equivalence can never satisfy execution readiness", () =>
  assert.throws(() => requireExecutionReady({ ...manifest, status: "RECONCILED_READY_FOR_READ_ONLY_DRY_RUN" }, { source_to_ledger_content_equivalence: "NOT_PROVEN" }, { status: "PASS_COMPLETE_BIDIRECTIONAL_SOURCE_INVENTORY" }), /not proven/));
test("unresolved disputes can never satisfy execution readiness", () =>
  assert.throws(() => requireExecutionReady({ ...manifest, status: "RECONCILED_READY_FOR_READ_ONLY_DRY_RUN", unresolved_disputed_versions: ["20261215063000"] }, { source_to_ledger_content_equivalence: "PROVEN_OWNER_APPROVED_CANONICALIZATION" }, { status: "PASS_COMPLETE_BIDIRECTIONAL_SOURCE_INVENTORY" }), /unresolved disputed/));

test("accepts only owner-approved exact checksum and statement equivalence", () => {
  const directory = mkdtempSync(join(tmpdir(), "everneed-b1-b15-"));
  try {
    const sourcePath = "supabase/migrations/20261123030000_official_store_public_visibility.sql";
    const bytes = readFileSync(sourcePath);
    const sourceHash = createHash("sha256").update(bytes).digest("hex");
    const source = [{ version: "20261123030000", name: "official_store_public_visibility", path: sourcePath, sha256: sourceHash, git_blob_sha1: "b".repeat(40) }];
    const approved = {
      ...manifest,
      migrations: [],
      exact_pending_set_evidence: { ...manifest.exact_pending_set_evidence, candidate_versions: [] },
      checksum: {
        native_ledger_checksum_semantics: {
          approval_ref: "owner-approved-test-fixture",
          column: "checksum",
          algorithm: "sha256",
          scope: "EXACT_SOURCE_FILE_BYTES",
          normalization: "EXACT_BYTES_NO_NORMALIZATION"
        },
        statement_payload_semantics: {
          approval_ref: "owner-approved-test-fixture",
          canonicalization: "SINGLE_STATEMENT_EXACT_SOURCE_FILE_BYTES"
        }
      }
    };
    const x = capture();
    x.migrations = [{ version: "20261123030000", name: "official_store_public_visibility", statements: [bytes.toString("utf8")], checksum: sourceHash }];
    const result = validateLedgerAtHead(x, approved, inventoryEnvelope(source));
    assert.equal(result.source_to_ledger_content_equivalence, "PROVEN_OWNER_APPROVED_CANONICALIZATION");
    assert.equal(result.pending_count, 0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
test("rejects source statement bytes that differ from pinned file", () => {
  const directory = mkdtempSync(join(tmpdir(), "everneed-b1-b15-"));
  try {
    const sourcePath = "supabase/migrations/20261123030000_official_store_public_visibility.sql";
    const bytes = readFileSync(sourcePath);
    const sourceHash = createHash("sha256").update(bytes).digest("hex");
    const source = [{ version: "20261123030000", name: "official_store_public_visibility", path: sourcePath, sha256: sourceHash, git_blob_sha1: "b".repeat(40) }];
    const approved = {
      ...manifest, migrations: [],
      exact_pending_set_evidence: { ...manifest.exact_pending_set_evidence, candidate_versions: [] },
      checksum: {
        native_ledger_checksum_semantics: { approval_ref: "owner-approved-test-fixture", column: "checksum", algorithm: "sha256", scope: "EXACT_SOURCE_FILE_BYTES", normalization: "EXACT_BYTES_NO_NORMALIZATION" },
        statement_payload_semantics: { approval_ref: "owner-approved-test-fixture", canonicalization: "SINGLE_STATEMENT_EXACT_SOURCE_FILE_BYTES" }
      }
    };
    const x = capture();
    x.migrations = [{ version: "20261123030000", name: "official_store_public_visibility", statements: ["select 2;"], checksum: sourceHash }];
    assert.throws(() => validateLedgerAtHead(x, approved, inventoryEnvelope(source)), /statement payload\/source bytes mismatch/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
test("rejects native checksum mismatch against exact source bytes", () => {
  const directory = mkdtempSync(join(tmpdir(), "everneed-b1-b15-"));
  try {
    const sourcePath = "supabase/migrations/20261123030000_official_store_public_visibility.sql";
    const bytes = readFileSync(sourcePath);
    const sourceHash = createHash("sha256").update(bytes).digest("hex");
    const source = [{ version: "20261123030000", name: "official_store_public_visibility", path: sourcePath, sha256: sourceHash, git_blob_sha1: "b".repeat(40) }];
    const approved = {
      ...manifest, migrations: [],
      exact_pending_set_evidence: { ...manifest.exact_pending_set_evidence, candidate_versions: [] },
      checksum: {
        native_ledger_checksum_semantics: { approval_ref: "owner-approved-test-fixture", column: "checksum", algorithm: "sha256", scope: "EXACT_SOURCE_FILE_BYTES", normalization: "EXACT_BYTES_NO_NORMALIZATION" },
        statement_payload_semantics: { approval_ref: "owner-approved-test-fixture", canonicalization: "SINGLE_STATEMENT_EXACT_SOURCE_FILE_BYTES" }
      }
    };
    const x = capture();
    x.migrations = [{ version: "20261123030000", name: "official_store_public_visibility", statements: [bytes.toString("utf8")], checksum: "0".repeat(64) }];
    assert.throws(() => validateLedgerAtHead(x, approved, inventoryEnvelope(source)), /native checksum\/source bytes mismatch/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("migration list reconciles local source and remote ledger columns", () => {
  const source = inventoryEnvelope(listInventory);
  const ledger = rawLedgerEnvelope([{ version: "20261116000000", name: "historical_migration" }]);
  const result = validateMigrationList(
    "LOCAL | REMOTE | TIME (UTC)\n20261116000000 | 20261116000000 | 2026-12-01",
    source, ledger
  );
  assert.equal(result.status, "PASS_EXACT_LOCAL_REMOTE_VERSION_NAME_RECONCILIATION");
});

test("migration list rejects remote ledger drift", () => {
  const source = inventoryEnvelope(listInventory);
  const ledger = rawLedgerEnvelope([{ version: "20261116000000", name: "historical_migration" }]);
  assert.throws(() => validateMigrationList(
    "LOCAL | REMOTE | TIME (UTC)\n20261116000000 | 20261116000001 | 2026-12-01",
    source, ledger
  ), /REMOTE versions/);
});

test("CLI exits non-zero and blocks migration-list/dry-run after a failed ledger gate", () => {
  const directory = mkdtempSync(join(tmpdir(), "everneed-b1-b15-cli-"));
  try {
    writeFileSync(join(directory, "capture.json"), JSON.stringify(capture()));
    writeFileSync(join(directory, "inventory.json"), JSON.stringify(inventoryEnvelope()));
    writeFileSync(join(directory, "manifest.json"), JSON.stringify({
      ...manifest, candidate_set_is_exact_pending_set: false
    }));
    writeFileSync(join(directory, "migration-list.txt"), "LOCAL | REMOTE\n20261116000000 | 20261116000000");
    const script = fileURLToPath(new URL("./b1-b15-gate.mjs", import.meta.url));
    const result = spawnSync(process.execPath, [
      script,
      "--ledger", "capture.json",
      "--inventory", "inventory.json",
      "--manifest", "manifest.json",
      "--migration-list", "migration-list.txt"
    ], {
      cwd: directory,
      encoding: "utf8",
      env: {
        ...process.env,
        GITHUB_SHA: expectedCheckoutHead,
        EXPECTED_PROJECT_REF: env.EXPECTED_PROJECT_REF,
        EXPECTED_DB_HOST: env.EXPECTED_DB_HOST,
        EXPECTED_DB_NAME: env.EXPECTED_DB_NAME,
        EXPECTED_DB_PORT: env.EXPECTED_DB_PORT,
        EXPECTED_DB_SYSTEM_IDENTIFIER: env.EXPECTED_DB_SYSTEM_IDENTIFIER,
        SUPABASE_DB_URL: env.SUPABASE_DB_URL
      }
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /NO-GO: candidate_set_is_exact_pending_set/);
    assert.equal(existsSync(join(directory, "migration-list-reconciliation.json")), false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("rejects additional unclassified checksum-like raw columns", () => {
  const x = capture();
  x.migrations[0].sha256 = "abc";
  const approved = {
    ...manifest,
    checksum: {
      native_ledger_checksum_semantics: {
        approval_ref: "owner-approved-test-fixture", column: "checksum", algorithm: "sha256",
        scope: "EXACT_SOURCE_FILE_BYTES", normalization: "EXACT_BYTES_NO_NORMALIZATION"
      },
      statement_payload_semantics: {
        approval_ref: "owner-approved-test-fixture",
        canonicalization: "SINGLE_STATEMENT_EXACT_SOURCE_FILE_BYTES"
      }
    }
  };
  assert.throws(() => validateLedgerAtHead(x, approved, inventoryEnvelope()), /unexpected or multiple checksum-like/);
});

test("rejects cleared unresolved list when authoritative disputed evidence is absent", () => {
  const incomplete = { ...manifest, unresolved_disputed_versions: [], disputed_version_evidence: { versions: [] } };
  assert.throws(() => validateLedgerAtHead(capture(), incomplete, inventoryEnvelope()), /unresolved disputed versions/);
});
