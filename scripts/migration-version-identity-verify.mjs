import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const migrationDir = path.join(root, 'server/migrations');
const persistence = fs.readFileSync(path.join(root, 'server/persistence.ts'), 'utf8');
const files = fs.readdirSync(migrationDir).filter((name) => name.endsWith('.sql')).sort();
const prefixes = new Map();

for (const file of files) {
  const prefix = file.match(/^(\d+)/)?.[1];
  if (prefix) prefixes.set(prefix, (prefixes.get(prefix) ?? 0) + 1);
}

assert.match(persistence, /version VARCHAR\(120\) PRIMARY KEY/i,
  'migration ledger must hold unique filename-based keys');
assert.match(persistence, /ALTER TABLE schema_migrations ALTER COLUMN version TYPE VARCHAR\(120\)/i,
  'existing migration ledgers must be widened safely');
assert.match(persistence, /const version = file\.replace\(\/\\.sql\$\//,
  'migration identity must use the complete filename stem, not a numeric prefix');
assert.match(persistence, /WHERE version = \$1 OR name = \$1/,
  'existing numeric-prefix ledgers must be recognized by their recorded migration name');

assert.ok((prefixes.get('006') ?? 0) >= 2,
  'fixture must retain both independent 006 migrations to prevent prefix-based skipping');
assert.ok(files.includes('006_create_client_sessions.sql'));
assert.ok(files.includes('006_org_model_masters.sql'));
assert.ok(files.includes('007_asset_managing_unit.sql'));
assert.ok(files.includes('008_asset_location_master.sql'));

const retired = [
  '001_add_role_permissions_unique.sql',
  '002_add_user_roles_unique.sql',
  '003_add_user_ownership_fkey.sql',
  '004_create_data_scopes.sql',
  '005_create_location_scopes.sql',
  '007_create_role_dashboards.sql',
  '008_add_authorization_indexes.sql',
];
for (const file of retired) {
  assert.ok(!files.includes(file), `obsolete incompatible migration remains: ${file}`);
}

console.log('PASS: migrations use unique filename identities, retain both active 006 migrations, and exclude seven obsolete schema-lineage migrations.');
