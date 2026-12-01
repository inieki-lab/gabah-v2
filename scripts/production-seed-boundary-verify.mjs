import fs from 'node:fs';
import assert from 'node:assert/strict';

const persistence = fs.readFileSync('server/persistence.ts', 'utf8');
const db = fs.readFileSync('server/db.ts', 'utf8');
const integration = fs.readFileSync('scripts/cr04-cr05-verify.mjs', 'utf8');
const smoke = fs.readFileSync('scripts/docker-runtime-smoke.sh', 'utf8');
const server = fs.readFileSync('server.ts', 'utf8');

assert.match(persistence, /export function isDemoSeedMode\(\): boolean[\s\S]*return \['development', 'test', 'uat'\]\.includes\(appMode\)/);
assert.match(persistence, /if \(!dbConfig\.isConfigured\) \{\s*if \(!isDemoSeedMode\(\)\) \{\s*throw new Error\('PostgreSQL DATABASE_URL is required in production; file-store persistence is disabled\.'\)/,
  'production must fail closed when PostgreSQL is not configured');
assert.match(persistence, /if \(!loaded && isDemoSeedMode\(\)\) \{\s*seedInitialData\(\);/,
  'standalone file-store mode may seed only when explicitly in development/test/UAT');
assert.match(persistence, /if \(!db\.assets \|\| db\.assets\.length === 0\) \{\s*if \(isDemoSeedMode\(\)\) \{\s*seedInitialData\(\);/,
  'PostgreSQL mode may seed operational fixtures only in development/test/UAT');
assert.equal((persistence.match(/seedInitialData\(\);/g) || []).length, 2,
  'both standalone and PostgreSQL seed calls must be guarded by isDemoSeedMode');
assert.doesNotMatch(server, /seedInitialData\(\)/,
  'server entrypoint must not seed synthetic fixtures before persistence mode is known');
assert.match(persistence, /function canonicalUsersForCurrentMode\(\)[\s\S]*if \(isDemoSeedMode\(\)\) return CANONICAL_USERS;[\s\S]*filter\(user => user\.role === 'Admin GABAH'\)/);
assert.match(persistence, /function hydrateDbFromState\(state: any\): void[\s\S]*for \(const cu of canonicalUsersForCurrentMode\(\)\)/,
  'production hydration must not recreate synthetic canonical users from persisted snapshots');
assert.match(persistence, /export function provisionCanonicalUserPasswords\(\): void[\s\S]*for \(const cu of canonicalUsersForCurrentMode\(\)\)/,
  'password provisioning must use the mode-filtered canonical account list');
assert.equal((persistence.match(/for \(const cu of canonicalUsersForCurrentMode\(\)\)/g) || []).length, 2,
  'both hydration and password provisioning must use the mode-filtered canonical account list');
assert.match(persistence, /function ensureCanonicalAdministrator\(\): void[\s\S]*CANONICAL_USERS\.find\(user => user\.role === 'Admin GABAH'\)[\s\S]*if \(!administrator\)[\s\S]*db\.users\.push\(administrator\)/,
  'production bootstrap must create the single Admin GABAH identity when the database is empty');
assert.match(persistence, /GABAH_INITIAL_ADMIN_PASSWORD is required to provision the production bootstrap administrator/);
assert.match(persistence, /const devFallback = !adminPass && !userPass && isDemoSeedMode\(\)/,
  'generated bootstrap passwords must be restricted by app mode, not only NODE_ENV');
assert.ok(persistence.includes("cu.role === 'Admin GABAH' ? db.users.find(u => u.role === 'Admin GABAH')"),
  'password provisioning can reuse an existing administrator identity');
assert.ok(integration.includes("appMode = 'uat'"), 'PostgreSQL persona integration defaults to explicit UAT mode');
assert.ok(integration.includes('GABAH_APP_MODE: appMode'), 'integration server receives its explicit application mode');
assert.ok(integration.includes("appMode: 'production'"), 'production fail-fast test explicitly remains in production mode');
assert.ok(db.includes("email: 'admin@foodstation.co.id'"), 'Admin GABAH bootstrap identity remains defined');
assert.ok(db.includes('export function seedInitialData()'), 'UAT fixture seeding remains available');
assert.ok(smoke.includes('-e GABAH_APP_MODE=production'), 'production image smoke test explicitly selects production seed mode');
for (const table of ['users', 'assets', 'loans', 'contracts', 'notifications', 'tickets']) {
  assert.ok(smoke.includes(`FROM ${table}`), `production smoke must verify ${table} is not demo-seeded`);
}

console.log('PASS | Synthetic user and operational fixture seeding is restricted to development/test/UAT');
console.log('PASS | Production password provisioning retains only the Admin GABAH bootstrap profile');
console.log('PASS | Fresh production bootstrap creates Admin GABAH and preserves an existing administrator identity');
console.log('PASS | UAT fixture seeding remains available for persona and workflow verification');
console.log('PASS | PostgreSQL persona integration opts into UAT while production fail-fast stays production');
console.log('TOTAL: 5 | PASS: 5 | FAIL: 0');
