import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = file => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const activeUi = [
  'src/App.tsx',
  'src/components/Sidebar.tsx',
  'src/components/HeaderNavbar.tsx',
  'src/components/views/DashboardView.tsx',
  'src/components/views/AssetsView.tsx',
  'src/components/views/MyAssetsView.tsx',
  'src/components/views/ContractsView.tsx',
  'src/components/views/ReportsView.tsx',
  'src/components/modals/AssetDetailModal.tsx',
  'src/components/modals/GlobalSearchModal.tsx',
  'src/components/modals/AdministrationModal.tsx',
  'src/components/landing/LandingPage.tsx',
];
for (const file of activeUi) {
  assert.doesNotMatch(read(file), /ticket|tiket|helpdesk/i, `Out-of-scope ticketing reference remains in active UI: ${file}`);
}

const navigation = read('src/navigation/roleNavigation.ts');
assert.doesNotMatch(navigation, /\| 'tickets'|tickets:\s*\['tickets\.read'\]/, 'Ticket page and permission must not exist in V2 navigation types');
assert.doesNotMatch(navigation, /'tickets',\s*'knowledge'/, 'Ticket page must not be part of core navigation');

const server = read('server.ts');
const runtimeHardening = read('server/runtime-hardening.ts');
const domainServices = read('server/services.ts');
const numbering = read('server/numbering.ts');
assert.doesNotMatch(runtimeHardening, /canManageTicket|\/api\/tickets|link_type === 'ticket'/i, 'Security middleware must not authorize or expose ticket routes');
assert.doesNotMatch(domainServices, /createTicket|sla_breach|sla_warning|tickets\.create/i, 'V2 domain services must not create tickets or generate ticket SLA attention');
assert.doesNotMatch(domainServices, /link_type\??:\s*'asset'\s*\|\s*'loan'\s*\|\s*'ticket'/i, 'V2 notification creation must not create links to legacy tickets');
assert.doesNotMatch(numbering, /generateTicketNumber|ticketSeq/i, 'V2 numbering must not generate ticket identifiers');
assert.doesNotMatch(server, /\/api\/tickets|tickets\.(read|create|update|assign)/i, 'Active backend runtime must not expose ticket routes or permissions');
assert.match(server, /FROM gabah_modules WHERE module_key NOT IN \('tickets', 'meeting_rooms'\)/, 'V2 module registry must hide retired ticket and meeting-room modules');
assert.equal((server.match(/if \(moduleKey === 'tickets' \|\| moduleKey === 'meeting_rooms'\) return res\.status\(404\)/g) || []).length, 2, 'V2 must reject ticket and meeting-room module audit and reactivation routes');

const notificationRecipientTest = read('scripts/notification-recipient-rbac-verify.mjs');
assert.doesNotMatch(notificationRecipientTest, /\/api\/tickets|ticket fixture|ticket notification/i, 'Notification recipient verification must not depend on retired ticket workflows');

const p0Security = read('scripts/p0-security-verify.mjs');
assert.doesNotMatch(p0Security, /\/api\/tickets|ticket status state machine|CR-06 ticket/i, 'P0 security verification must not exercise retired ticket workflows');

const app = read('src/App.tsx');
assert.doesNotMatch(app, /getTickets|createTicket|TicketsView|CreateTicketModal|onSelectTicket/i, 'App shell must not load or expose ticket APIs/components');

const migration = read('server/migrations/106_disable_legacy_ticketing_module.sql');
assert.match(migration, /UPDATE gabah_modules[\s\S]*SET is_active = FALSE[\s\S]*WHERE module_key = 'tickets'/i);
assert.match(migration, /UPDATE gabah_permissions[\s\S]*SET is_active = FALSE[\s\S]*WHERE permission_key LIKE 'tickets\.%'/i);
assert.match(migration, /UPDATE gabah_roles[\s\S]*SET is_active = FALSE[\s\S]*WHERE role_key IN \('admin_tiket_me', 'pemohon_tiket_me'\)/i, 'Ticket-only role templates must be retired');
assert.match(migration, /UPDATE gabah_notification_rule_settings[\s\S]*SET is_active = FALSE[\s\S]*WHERE rule_id = 'rule-sla'/i, 'Legacy SLA notifications must be disabled');
assert.doesNotMatch(migration, /DELETE FROM\s+(tickets|gabah_permissions|gabah_modules)/i, 'Decommissioning must preserve legacy records and catalog history');

const persistence = read('server/persistence.ts');
assert.match(persistence, /tickets:\s*db\.tickets/, 'Legacy ticket records remain in compatibility snapshots');
assert.doesNotMatch(persistence, /INSERT INTO tickets|UPDATE tickets/i, 'V2 persistence must not mutate legacy ticket records');
assert.doesNotMatch(persistence, /Ticket category normalization/i, 'V2 boot must not rewrite legacy ticket records');
const seed = read('server/db.ts');
assert.doesNotMatch(seed, /Seed Tickets|TKT-2026-000[0-9]/i, 'V2 must not create fake ticket records at bootstrap');

const workflow = read('.github/workflows/ci.yml');
assert.doesNotMatch(workflow, /test:ticket-|Ticket reporter|Ticket lifecycle|ticket assignment|ticket queue/i, 'Ticket workflows must not be part of V2 CI acceptance');
const pkg = JSON.parse(read('package.json'));
assert.doesNotMatch(Object.keys(pkg.scripts).join('\n'), /test:ticket-|pibc-me-ticket/i, 'Ticket tests must not remain registered as V2 product scripts');

console.log('No-ticketing product boundary verification passed (UI removed, route denied, module/permissions deactivated, legacy data preserved).');
