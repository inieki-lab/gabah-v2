import fs from 'node:fs';

const migration = fs.readFileSync('server/migrations/045_rpc_location_label_consistency.sql', 'utf8');
const locationDivisionMigration = fs.readFileSync('server/migrations/107_retire_location_only_division_codes.sql', 'utf8');
const db = fs.readFileSync('server/db.ts', 'utf8');
const persistence = fs.readFileSync('server/persistence.ts', 'utf8');
const services = fs.readFileSync('server/services.ts', 'utf8');
const server = fs.readFileSync('server.ts', 'utf8');
const readme = fs.readFileSync('README.md', 'utf8');
const projectContext = fs.readFileSync('docs/PROJECT-CONTEXT.md', 'utf8');
const businessRules = fs.readFileSync('docs/product/BUSINESS-RULES.md', 'utf8');
const batchQrUi = fs.readFileSync('src/components/modals/BatchQRPrintModal.tsx', 'utf8');
const gabahServiceUi = fs.readFileSync('src/services/gabahService.ts', 'utf8');
const mockData = fs.readFileSync('src/data/mockData.ts', 'utf8');
const app = fs.readFileSync('src/App.tsx', 'utf8');
const sidebar = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');
const checks = [
  ['Office location OFF-RPC is displayed as RPC in migration and defaults', migration.includes("name = 'RPC'") && migration.includes("WHERE id = 'OFF-RPC'") && db.includes("id: 'OFF-RPC', name: 'RPC'") && persistence.includes("id: 'OFF-RPC', name: 'RPC'")],
  ['Legacy unit ID remains stable but inactive as a location placeholder', migration.includes("WHERE id = 'UNIT-SC'") && db.includes("id: 'UNIT-SC', name: 'RPC (legacy location reference)'") && db.includes("id: 'UNIT-SC', name: 'RPC (legacy location reference)', division_code: 'SC', is_active: false") && persistence.includes("id: 'UNIT-SC', name: 'RPC (legacy location reference)'") && locationDivisionMigration.includes("'UNIT-SC', 'UNIT-PIBC'")],
  ['Legacy SC/PIBC division keys are retained but inactive location references', locationDivisionMigration.includes("RPC/SC (legacy location reference)") && locationDivisionMigration.includes("PIBC (legacy location reference)") && db.includes("code: 'SC', name: 'RPC/SC (legacy location reference)', is_active: false") && db.includes("code: 'PIBC', name: 'PIBC (legacy location reference)', is_active: false")],
  ['Ordinary Karyawan UAT account is explicitly located at RPC without using a legacy SC role label', db.includes("email: 'karyawan@foodstation.co.id'") && db.includes("role_label: 'Karyawan'") && db.includes("office_location_id: 'OFF-RPC'") && persistence.includes('getCanonicalUsersForCurrentMode')],
  ['New assets cannot use SC/PIBC as owner domains', services.includes("['SC', 'PIBC', 'UNASSIGNED']") && server.includes("!['SC', 'PIBC'].includes(owner.code)")],
  ['Location migration preserves existing assets and user role assignments', !/UPDATE (assets|users|gabah_user_roles)|DELETE FROM (assets|users|gabah_user_roles)/i.test(migration + '\\n' + locationDivisionMigration)],
  ['README and project context distinguish RPC/PIBC locations from asset ownership', readme.includes('RPC/SC and PIBC are operational locations, not organizational roles or divisions') && readme.includes('Asset ownership is separate from location') && projectContext.includes('RPC/SC and PIBC are office/operational locations, not application roles, divisions, organizational units, or automatic asset-owner domains.')],
  ['Business rules preserve legacy owner records pending per-asset review', businessRules.includes('owner code') && businessRules.includes('SC/PIBC') && businessRules.includes('ditinjau satu per satu')],
  ['Batch QR owner filters are derived from actual owner domains, not a fixed division list', batchQrUi.includes('ownerOptions = Array.from(new Set(') && batchQrUi.includes('filterOwnerDomain') && !/option value="Supply Chain"|option value="PIBC"/.test(batchQrUi)],
  ['Legacy SC/PIBC values are grouped as review-only labels in QR output', batchQrUi.includes("new Set(['SC', 'SUPPLY CHAIN', 'PIBC', 'RPC'])") && batchQrUi.includes('LEGACY_LOCATION_OWNER') && batchQrUi.includes('Legacy owner code (RPC)') && batchQrUi.includes('Legacy owner code PIBC') && batchQrUi.includes('Lokasi RPC (bukan owner domain)')],
  ['Legacy owner badges no longer call SC/PIBC active divisions', gabahServiceUi.includes('Kode owner legacy (RPC)') && gabahServiceUi.includes('Kode owner legacy PIBC') && gabahServiceUi.includes('Lokasi RPC (bukan owner domain)') && !gabahServiceUi.includes('Divisi Supply Chain') && !gabahServiceUi.includes('Divisi Pasar PIBC')],
  ['Mock SC assets remain historical fixtures, not active Supply Chain ownership claims', mockData.includes('Legacy SC owner-code fixtures retained for per-asset review') && !mockData.includes('// SC Assets - Owned by Supply Chain')],
  ['V2 active navigation and app shell do not expose a ticket/helpdesk page', !fs.existsSync('src/components/views/TicketsView.tsx') && !app.includes('TicketsView') && !/['\"]tickets['\"]/.test(sidebar)],
];

for (const [name, pass] of checks) console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}`);
const failed = checks.filter(([, pass]) => !pass);
console.log(`TOTAL: ${checks.length} | PASS: ${checks.length - failed.length} | FAIL: ${failed.length}`);
if (failed.length) process.exit(1);
