import fs from 'node:fs';
import assert from 'node:assert/strict';

const persistence = fs.readFileSync(new URL('../server/persistence.ts', import.meta.url), 'utf8');
const database = fs.readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const cr04 = fs.readFileSync(new URL('./cr04-cr05-verify.mjs', import.meta.url), 'utf8');
const compose = fs.readFileSync(new URL('../docker-compose.yml', import.meta.url), 'utf8');
const envExample = fs.readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8');

assert.match(persistence, /process\.env\.GABAH_APP_MODE \|\| 'production'/,
  'application mode must default to production');
assert.match(persistence, /\['development', 'test', 'uat'\]\.includes\(appMode\)/,
  'shared test credentials must require an explicit non-production app mode');
assert.match(persistence, /testCredentialsAllowed \? process\.env\.GABAH_TEST_PASSWORD : undefined/,
  'test password must be ignored unless the explicit mode is allowed');
assert.match(compose, /GABAH_APP_MODE: \$\{GABAH_APP_MODE:-production\}/,
  'Docker Compose must default the app mode to production');
assert.match(compose, /GABAH_TEST_PASSWORD: \$\{GABAH_TEST_PASSWORD:-\}/,
  'Docker Compose must pass the optional test password to the app');
assert.match(envExample, /^GABAH_APP_MODE=production$/m,
  '.env.example must keep production as the safe default');
assert.match(envExample, /^GABAH_TEST_PASSWORD=$/m,
  '.env.example must document the optional shared UAT password');
assert.match(readme, /GABAH_APP_MODE=uat.*GABAH_TEST_PASSWORD/,
  'README must explain the explicit UAT setup');
assert.match(database, /CORE_DEMO_USER_IDS = new Set\(\['USR-01', 'USR-02', 'USR-03', 'USR-SC'\]\)/,
  'development/UAT seeds must contain only Admin, IT, GA and one Karyawan with a PC');
assert.match(database, /if \(appMode === 'test'\) return CANONICAL_USERS/,
  'full persona fixtures must be available only in explicit test mode');
assert.match(database, /const defaultUsers = getCanonicalUsersForCurrentMode\(\)/,
  'file-store seeds must respect the current app mode');
assert.match(persistence, /storedUsers\.filter\(user =>[\s\S]*allowedCanonicalIds\.has\(canonical\.id\)/,
  'old synthetic users must be pruned from development/UAT snapshots');
assert.match(persistence, /UPDATE users SET is_active = FALSE[\s\S]*retiredUser\.id/,
  'existing PostgreSQL demo users must be deactivated without deleting historical records');
assert.match(cr04, /appMode = 'test'/,
  'full integration personas must be provisioned in isolated test mode, not UAT');


console.log('PASS | shared test password requires explicit UAT/development mode');
console.log('PASS | Docker Compose defaults to production mode');
console.log('PASS | README and .env.example document UAT configuration');
