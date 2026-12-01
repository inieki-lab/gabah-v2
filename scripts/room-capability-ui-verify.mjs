import fs from 'node:fs';
import assert from 'node:assert/strict';

const rooms = fs.readFileSync('src/components/views/MeetingRoomsView.tsx', 'utf8');
const form = fs.readFileSync('src/components/modals/CreateRoomReservationModal.tsx', 'utf8');
const master = fs.readFileSync('src/components/modals/MeetingMasterSettingsModal.tsx', 'utf8');
const services = fs.readFileSync('server/services.ts', 'utf8');
const header = fs.readFileSync('src/components/HeaderNavbar.tsx', 'utf8');
const sidebar = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');
const server = fs.readFileSync('server.ts', 'utf8');
const checkinMigration = fs.readFileSync('server/migrations/109_room_reservation_checkin_checkout_permissions.sql', 'utf8');

assert.match(rooms, /const hasPermission = \(permission: string\) =>/);
assert.match(rooms, /const canReadDocumentationQueue = hasPermission\('room_reservations\.documentation\.read'\)/);
assert.match(rooms, /const canOverridePriority = hasPermission\('room_reservations\.override_priority'\)/);
assert.match(rooms, /const canManageMeetingTypes = hasPermission\('meeting_types\.manage'\)/);
assert.match(rooms, /const canUpdateMeetingRooms = hasPermission\('meeting_rooms\.update'\)/);
assert.match(rooms, /const canCreateReservations = hasPermission\('room_reservations\.create'\)/);
assert.doesNotMatch(rooms, /currentUser\.role\s*===\s*['"]Humas|role_keys\?\.includes\(['"]humas|currentUser\.role\s*===\s*['"]Sekretaris Direksi|role_keys\?\.includes\(['"]sekretaris_direksi/);
assert.doesNotMatch(rooms, /GabahService\.hasLegacyCapability/);
assert.match(rooms, /\{canReadDocumentationQueue && \(/);
assert.match(rooms, /\{canOverridePriority && \(/);
assert.match(rooms, /canApproveReservations &&/);
assert.match(rooms, /canRejectReservations &&/);
assert.match(rooms, /\(canCheckinReservations \|\| isOwner\) && r\.status === 'approved'/);
assert.match(rooms, /\(canCheckoutReservations \|\| isOwner\) && r\.status === 'in_use'/);

assert.match(master, /const canManageTypes = hasPermission\('meeting_types\.manage'/);
assert.match(master, /const canManageFacilities = hasPermission\('meeting_facilities\.manage'/);
assert.match(master, /canReadTypes \? gabahApi\.getMeetingTypes\(\) : Promise\.resolve\(\[\]\)/);
assert.match(master, /canReadFacilities \? gabahApi\.getMeetingFacilities\(\) : Promise\.resolve\(\[\]\)/);

const meetingTypesBlock = services.slice(services.indexOf('// Meeting Types CRUD'), services.indexOf('// Meeting Facilities CRUD'));
assert.equal((meetingTypesBlock.match(/hasRoomPermission\(actor, 'meeting_types\.manage'\)/g) || []).length, 3);
assert.doesNotMatch(services, /hasRoomPermission\([^)]*,\s*(?:'GA'|'IT'|'Humas'|'Sekretaris Direksi')/);
assert.doesNotMatch(services, /recipient_role:\s*['"]Humas['"]/);

assert.match(server, /app\.post\('\/api\/room-reservations\/:id\/checkin'[\s\S]*GabahDomainService\.checkinRoomReservation\(req\.params\.id, actor\)/);
assert.match(server, /app\.post\('\/api\/room-reservations\/:id\/checkout'[\s\S]*GabahDomainService\.checkoutRoomReservation\(req\.params\.id, actor\)/);
assert.doesNotMatch(server, /app\.post\('\/api\/room-reservations\/:id\/(?:checkin|checkout)'[\s\S]*?requireRbacPermission\(req, res, 'room_reservations\.(?:checkin|checkout)'\)/);
assert.match(services, /checkinRoomReservation\(reservationId: string, actor: ServerUser\)[\s\S]*reservation\.organizer_id !== actor\.id && !hasRoomPermission\(actor, 'room_reservations\.checkin'\)/);
assert.match(services, /checkoutRoomReservation\(reservationId: string, actor: ServerUser\)[\s\S]*reservation\.organizer_id !== actor\.id && !hasRoomPermission\(actor, 'room_reservations\.checkout'\)/);
assert.match(checkinMigration, /room_reservations\.checkin[\s\S]*room_reservations\.checkout[\s\S]*ON CONFLICT \(permission_key\) DO NOTHING/);

assert.match(form, /const canOverride = useMemo/);
assert.match(form, /room_reservations\.override_priority/);
assert.match(form, /const canCreateReservation = !isReadOnly && \(isSuperAdmin \|\| \(hasPermissionMetadata/);
assert.doesNotMatch(form, /currentUser\.role\s*===\s*['"]Sekretaris Direksi|role_keys\?\.includes\(['"]sekretaris_direksi|GabahService\.hasLegacyCapability/);
assert.match(form, /\{canOverride && \(/);

assert.match(sidebar, /hasPermission\('room_reservations\.documentation\.read'\)/);
assert.match(sidebar, /hasPermission\('room_reservations\.override_priority'\)/);
assert.match(sidebar, /hasPermission\('room_reservations\.it_facilities\.read'\)/);
assert.match(sidebar, /hasPermission\('room_reservations\.approve'\)/);
assert.doesNotMatch(sidebar, /legacyRoles|Humas|Sekretaris Direksi/);
assert.match(sidebar, /isStaffNavigationPersona\(activeRole, currentUserPermissions\)/);

assert.match(header, /room_reservations\.it_facilities\.read/);
assert.match(header, /room_reservations\.approve/);
assert.match(header, /room_reservations\.documentation\.read/);
assert.match(header, /currentUser\.permission_keys\?\.includes\('\*'\)/);
assert.match(header, /hasEffectivePermission\('room_reservations\.documentation\.read'\)/);
assert.doesNotMatch(header, /currentUser\.role === 'IT' \? itFacilityReservations\.length/);
assert.doesNotMatch(header, /currentUser\.role === 'GA' \? gaReservations\.length/);

const reservationStart = services.indexOf('static async requestRoomReservation(');
const reservationEnd = services.indexOf('static async approveRoomReservation(', reservationStart);
assert.ok(reservationStart >= 0 && reservationEnd > reservationStart, 'room reservation service must exist');
const reservationService = services.slice(reservationStart, reservationEnd);
assert.match(reservationService, /payload\.meeting_type[\s\S]*Array\.from\(payload\.meeting_type\.trim\(\)\)\.length > 50/);
assert.ok(reservationService.includes("rawFacilities.some(item => typeof item !== 'string' || !item.trim() || item.includes('\\u0000'"));
assert.ok(reservationService.includes("value.includes('\\u0000') || Array.from(value).length > maxLength"));

console.log('Room and meeting UI permission-only Dynamic RBAC contract: passed');
