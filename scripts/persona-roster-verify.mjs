import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = file => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

// 1. UAT stays on four accounts. Auditor and the other demo personas are
// test-mode fixtures only, never part of the UAT/development seed roster.
const db = read('server/db.ts');
const uatSet = db.match(/CORE_UAT_USER_IDS\s*=\s*new Set\(\[(.*?)\]\)/s);
assert.ok(uatSet, 'CORE_UAT_USER_IDS must be declared');
const uatIds = uatSet[1]
  .split(',')
  .map(value => value.trim().replace(/^['"]|['"]$/g, ''))
  .filter(Boolean);
assert.deepEqual(uatIds.sort(), ['USR-01', 'USR-02', 'USR-03', 'USR-SC'].sort(),
  'UAT roster must be exactly Admin, IT, GA, and one Karyawan');
assert.ok(!uatIds.includes('USR-AUDITOR'), 'Auditor must not be in the UAT roster');
assert.match(db, /id:\s*'USR-AUDITOR'/, 'the test-only Auditor fixture must exist for integration mode');
assert.match(db, /if \(appMode === 'test'\) return CANONICAL_USERS;/,
  'test mode must use the full integration corpus');
assert.match(db, /return CANONICAL_USERS\.filter\(user => CORE_UAT_USER_IDS\.has\(user\.id\)\);/,
  'UAT/development must use the four-account filter');

// 2. Integration harnesses must explicitly boot test mode and isolate the
// per-user passwords from any shared .env GABAH_TEST_PASSWORD.
for (const file of [
  'scripts/t2b2-asset-location-verify.mjs',
  'scripts/t2b3-category-master-verify.mjs',
]) {
  const source = read(file);
  assert.match(source, /GABAH_APP_MODE:\s*'test'/, `${file} must boot the isolated test fixture, not UAT`);
}
const cr04 = read('scripts/cr04-cr05-verify.mjs');
assert.match(cr04, /appMode = 'test'/, 'cr04 must use the test fixture mode');
assert.match(cr04, /GABAH_TEST_PASSWORD:\s*''/, 'cr04 must clear the shared test password so per-user initial credentials work');

// 3. The minimal UAT seed regression covers the same four accounts and the
// retired references (including USR-AUDITOR) that must not be restored.
const minimal = read('scripts/minimal-uat-seed-verify.ts');
assert.match(minimal, /USR-01', 'USR-02', 'USR-03', 'USR-SC/);
assert.match(minimal, /USR-AUDITOR/);

// 4. Active UI must not reintroduce retired roles or out-of-scope product
// features in the paths that were still exposed before this audit.
const loanModal = read('src/components/modals/CreateLoanModal.tsx');
assert.doesNotMatch(loanModal, /'Humas'|"Humas"|'Sekretaris Direksi'|"Sekretaris Direksi"/,
  'retired Humas/Sekdir roles must not be in the loan UI fallback');
assert.doesNotMatch(loanModal, /includes\(currentUser\.role\)/,
  'loan UI must not use a hardcoded role list for authorization');

const landing = read('src/components/landing/LandingPage.tsx');
assert.doesNotMatch(landing, /helpdesk|ticket|tiket/i,
  'public landing page must not promote out-of-scope helpdesk/ticketing');

const administration = read('src/components/modals/AdministrationModal.tsx');
assert.doesNotMatch(administration, /meeting_rooms|room_reservations/i,
  'administration UI must not expose the retired meeting-room module');

// 5. The product-boundary scope tests must themselves cover these files,
// otherwise a future change could remove the file from the assertion list.
const ticketScope = read('scripts/no-ticketing-scope-verify.mjs');
assert.match(ticketScope, /LandingPage\.tsx/, 'no-ticketing scope test must cover the landing page');
const meetingScope = read('scripts/no-meeting-room-scope-verify.mjs');
assert.match(meetingScope, /AdministrationModal\.tsx/, 'no-meeting scope test must cover the administration modal');

console.log('PASS | UAT roster is four accounts; Auditor is test-mode only');
console.log('PASS | integration harnesses boot test mode with isolated credentials');
console.log('PASS | active UI no longer grants retired roles or out-of-scope features');
console.log('PASS | scope regressions cover the landing page and administration modal');