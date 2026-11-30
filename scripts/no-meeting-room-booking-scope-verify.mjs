/**
 * GABAH V2 product-boundary regression: meeting-room booking is excluded.
 * Historical migrations/data are retained, but the module must be retired
 * through a forward-only migration and all API routes remain behind its
 * fail-closed module guard.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

const migration = fs.readFileSync('server/migrations/109_retire_meeting_room_booking.sql', 'utf8');
const server = fs.readFileSync('server.ts', 'utf8');
const navigation = fs.readFileSync('src/navigation/roleNavigation.ts', 'utf8');

assert.match(migration, /module_key\s*=\s*'meeting_rooms'[\s\S]*?SET is_active\s*=\s*FALSE/i,
  'forward migration must deactivate meeting_rooms module');
assert.match(migration, /permission_key LIKE 'meeting_rooms\.%'/);
assert.match(migration, /permission_key LIKE 'room_reservations\.%'/);
assert.match(migration, /permission_key LIKE 'meeting_types\.%'/);
assert.match(migration, /permission_key LIKE 'meeting_facilities\.%'/);
assert.match(server, /matchesApiPrefix\(path, '\/api\/meeting-rooms'\)[\s\S]*?return 'meeting_rooms'/,
  'legacy endpoints must remain mapped to the retired module so module guard denies them');
assert.match(server, /if \(!\(await readModuleStatus\(moduleKey\)\)\)/,
  'module guard must fail closed when module is disabled');
assert.match(navigation, /meeting_rooms/,
  'legacy tab may remain in source only as a permission/module-filtered historical navigation key');

console.log('PASS | Meeting-room booking is retired by forward migration and legacy API routes remain guarded');
