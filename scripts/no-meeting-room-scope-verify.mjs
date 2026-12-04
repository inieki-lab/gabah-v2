import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(path, 'utf8');
const app = read('src/App.tsx');
const dashboard = read('src/components/views/DashboardView.tsx');
const header = read('src/components/HeaderNavbar.tsx');
const sidebar = read('src/components/Sidebar.tsx');
const administration = read('src/components/modals/AdministrationModal.tsx');
const api = read('src/services/gabahApi.ts');
const navigation = read('src/navigation/roleNavigation.ts');
const server = read('server.ts');
const domainServices = read('server/services.ts');
const domainHelpers = read('src/services/gabahService.ts');
const frontendTypes = read('src/types.ts');
const databaseSource = read('server/db.ts');
const retirementMigration = read('server/migrations/110_disable_meeting_room_module.sql');
const packageJson = JSON.parse(read('package.json'));
const readme = read('README.md');
const retiredFiles = [
  'src/components/views/MeetingRoomsView.tsx',
  'src/components/modals/CreateRoomReservationModal.tsx',
  'src/components/modals/MeetingMasterSettingsModal.tsx',
  'src/components/modals/RoomReservationSlipModal.tsx',
  'scripts/meeting-room-stage3-verify.mjs',
  'scripts/room-capability-ui-verify.mjs',
  'scripts/room-domain-persistence-verify.mjs',
  'scripts/room-mutation-rollback-verify.mjs',
];
for (const path of retiredFiles) assert.equal(fs.existsSync(path), false, path + ' must be removed from active source tree');

for (const [name, source] of Object.entries({ app, dashboard, header, sidebar, administration, api })) {
  assert.doesNotMatch(source, /RoomReservation|roomReservations|room_reservations|meeting_rooms|meeting-rooms|room-reservations|meeting-types|meeting-facilities|Request Foto Rapat|Agenda Ruang Rapat/i, name + ' must not expose meeting-room booking');
}
assert.doesNotMatch(server, /app\.(?:get|post|patch|put|delete)\(['"]\/api\/(?:meeting-rooms|room-reservations|meeting-types|meeting-facilities)/, 'backend room routes must be absent');
assert.match(server, /FEATURE_NOT_AVAILABLE[\s\S]*Fitur ruang meeting tidak tersedia di GABAH V2/, 'retired room APIs must fail closed');
assert.ok(server.includes("WHERE module_key NOT IN ('tickets', 'meeting_rooms')"), 'meeting-room module must be omitted from the module registry API');
assert.ok((server.split("moduleKey === 'tickets' || moduleKey === 'meeting_rooms'").length - 1) >= 2, 'meeting-room module audit and status APIs must reject the module permanently');
assert.doesNotMatch(databaseSource, /Seed Corporate Meeting Rooms|Seed Dynamic Meeting Types|Seed Authoritative Room Reservations|db\.roomReservations\s*=\s*\[/, 'fresh file-store seeds must not create meeting-room records');
assert.doesNotMatch(databaseSource, /Ruang Meeting/i, 'GABAH seed knowledge must not teach meeting-room booking');
assert.ok(retirementMigration.includes('UPDATE gabah_modules') && retirementMigration.includes("WHERE module_key = 'meeting_rooms'") && retirementMigration.includes('SET is_active = FALSE'), 'meeting-room module must be disabled in the module registry');
assert.ok(retirementMigration.includes('UPDATE gabah_permissions') && retirementMigration.includes('SET is_active = FALSE'), 'meeting-room permissions must be disabled');
for (const [name, source] of Object.entries({ domainServices, domainHelpers, frontendTypes })) {
  assert.doesNotMatch(source, /MeetingRoom|RoomReservation|roomReservations|room_reservations|meeting_rooms|meetingFacilities|meetingTypes|MeetingFacility|MeetingType/i, name + ' must not retain active room domain logic or frontend contracts');
}
assert.match(navigation, /tab === 'meeting_rooms'\) return false/, 'legacy tab key must be denied even for wildcard grants');
assert.match(navigation, /meeting_rooms: \[\]/, 'legacy key is retained only as an empty fail-closed sentinel');
const defaultNavigation = navigation.split('const DEFAULT_NAV_TAB_ORDER')[1]?.split('];')[0] || '';
assert.doesNotMatch(defaultNavigation, /meeting_rooms/, 'room tab must not appear in default navigation');
assert.equal(packageJson.scripts['test:meeting-room'], undefined);
assert.equal(packageJson.scripts['test:room-domain-persistence'], undefined);
assert.equal(packageJson.scripts['test:room-mutation-rollback'], undefined);
assert.equal(packageJson.scripts['test:room-capability-ui'], undefined);
assert.ok(packageJson.scripts['test:no-meeting-room-scope']);
assert.doesNotMatch(readme, /helpdesk/i, 'README must not contain obsolete service-desk terminology');
assert.match(readme, /meeting-room booking remains a separate application/i, 'product boundary must be documented');
console.log('PASS: GABAH V2 excludes meeting-room booking from active UI, API, navigation, and CI contract.');
