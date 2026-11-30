import fs from 'node:fs';
import assert from 'node:assert/strict';

const persistence = fs.readFileSync('server/persistence.ts', 'utf8');
const db = fs.readFileSync('server/db.ts', 'utf8');

assert.match(persistence, /function isDemoSeedMode\(\): boolean[\s\S]*return \['development', 'test', 'uat'\]\.includes\(appMode\)/);
assert.match(persistence, /function canonicalUsersForCurrentMode\(\)[\s\S]*if \(isDemoSeedMode\(\)\) return CANONICAL_USERS;[\s\S]*filter\(user => user\.role === 'Admin GABAH'\)/);
assert.equal((persistence.match(/for \(const cu of canonicalUsersForCurrentMode\(\)\)/g) || []).length, 2,
  'Hydration and password provisioning must both use the mode-filtered canonical account list');
assert.match(persistence, /if \(isDemoSeedMode\(\)\) \{\s*seedInitialData\(\);/,
  'Synthetic demo assets and operational records must only seed in development/test/UAT');
assert.match(persistence, /function ensureCanonicalAdministrator\(\): void[\s\S]*db\.users\.find\(user => user\.role === 'Admin GABAH'\)[\s\S]*if \(!administrator\)[\s\S]*db\.users\.push\(administrator\)/,
  'Production bootstrap must still create the single Admin GABAH account');
assert.ok(persistence.includes("cu.role === 'Admin GABAH' ? db.users.find(u => u.role === 'Admin GABAH')"), 'Password provisioning can reuse an existing Admin GABAH identity');
assert.ok(db.includes("email: 'admin@foodstation.co.id'"), 'Admin GABAH bootstrap identity remains defined');
assert.ok(db.includes('export function seedInitialData()'), 'UAT fixture seeding remains available');

console.log('PASS | Synthetic user and operational fixture seeding is restricted to development/test/UAT');
console.log('PASS | Production hydration and password provisioning retain only the Admin GABAH bootstrap profile');
console.log('PASS | Fresh production bootstrap creates Admin GABAH and preserves an existing administrator identity');
console.log('PASS | UAT fixture seeding remains available for persona and workflow verification');
console.log('TOTAL: 4 | PASS: 4 | FAIL: 0');
