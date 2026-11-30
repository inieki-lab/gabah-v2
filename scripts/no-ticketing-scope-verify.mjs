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
];
for (const file of activeUi) {
  assert.doesNotMatch(read(file), /ticket|helpdesk/i, `Out-of-scope ticketing reference remains in active UI: ${file}`);
}

const navigation = read('src/navigation/roleNavigation.ts');
assert.doesNotMatch(navigation, /\| 'tickets'|tickets:\s*\['tickets\.read'\]/, 'Ticket page and permission must not exist in V2 navigation types');
assert.doesNotMatch(navigation, /'tickets',\s*'knowledge'/, 'Ticket page must not be part of core navigation');

const server = read('server.ts');
assert.doesNotMatch(server, /\/api\/tickets|tickets\.(read|create|update|assign)/i, 'Active backend runtime must not expose ticket routes or permissions');

const app = read('src/App.tsx');
assert.doesNotMatch(app, /getTickets|createTicket|TicketsView|CreateTicketModal|onSelectTicket/i, 'App shell must not load or expose ticket APIs/components');

const migration = read('server/migrations/106_disable_legacy_ticketing_module.sql');
assert.match(migration, /UPDATE gabah_modules[\s\S]*module_key = 'tickets'[\s\S]*is_active = FALSE/i);
assert.match(migration, /UPDATE gabah_permissions[\s\S]*permission_key LIKE 'tickets\.%'[\s\S]*is_active = FALSE/i);
assert.match(migration, /UPDATE gabah_roles[\s\S]*admin_tiket_me[\s\S]*pemohon_tiket_me[\s\S]*is_active = FALSE/i, 'Ticket-only role templates must be retired');
assert.match(migration, /UPDATE gabah_notification_rule_settings[\s\S]*rule_id = 'rule-sla'[\s\S]*is_active = FALSE/i, 'Legacy SLA notifications must be disabled');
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
