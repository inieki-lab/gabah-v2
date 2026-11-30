import fs from 'node:fs';
import assert from 'node:assert/strict';

const persistence = fs.readFileSync('server/persistence.ts', 'utf8');
const server = fs.readFileSync('server.ts', 'utf8');
const services = fs.readFileSync('server/services.ts', 'utf8');
const dashboard = fs.readFileSync('src/components/views/DashboardView.tsx', 'utf8');
const header = fs.readFileSync('src/components/HeaderNavbar.tsx', 'utf8');
const mockData = fs.readFileSync('src/data/mockData.ts', 'utf8');
const dynamic = fs.readFileSync('scripts/dynamic-rbac-foundation-verify.mjs', 'utf8');
const migration = fs.readFileSync('server/migrations/048_dynamic_employee_profile_normalization.sql', 'utf8');
const retirement = fs.readFileSync('server/migrations/108_retire_humas_sekdir_role_templates.sql', 'utf8');
const legacyFallbackSources = [
  'src/services/gabahService.ts',
  'src/components/modals/CreateContractModal.tsx',
  'src/components/modals/MeetingMasterSettingsModal.tsx',
  'src/components/views/ContractsView.tsx',
  'src/components/views/KnowledgeBaseView.tsx',
  'src/components/views/LicensesView.tsx',
  'src/components/views/MyAssetsView.tsx',
  'src/components/views/VendorsView.tsx',
].map(path => [path, fs.readFileSync(path, 'utf8')]);

assert.ok(persistence.includes('function collectLegacyEmployeeCapabilityAssignments'));
assert.ok(persistence.includes('if (!Array.isArray(existingUser.role_keys) && Array.isArray(cu.role_keys))'));
assert.ok(persistence.includes('existingUser.role_keys = [...cu.role_keys]'));
assert.ok(persistence.includes('an explicit empty array remains an intentional revocation') || persistence.includes('explicit empty array remains an intentional revocation'));
assert.ok(persistence.includes('function normalizeLegacyEmployeeProfileRoles'));
assert.match(persistence, /await backfillNormalizedTables\(\);\s*const legacyCapabilities = collectLegacyEmployeeCapabilityAssignments\(\);\s*await ensureEmployeeCapabilityAssignments\(legacyCapabilities\);\s*normalizeLegacyEmployeeProfileRoles\(\);/);
assert.ok(persistence.includes('INSERT INTO gabah_user_roles (user_id, role_id, is_primary, assigned_by_user_id) VALUES ($1, $2, FALSE, NULL)'));
assert.ok(['IT: \'it\'', 'GA: \'ga\'', 'Auditor: \'auditor\''].every(value => persistence.includes(value)));
assert.ok(!persistence.includes("Humas: 'humas'"));
assert.ok(!persistence.includes("'Sekretaris Direksi': 'sekretaris_direksi'"));
assert.doesNotMatch(server, /humas|sekretaris_direksi|sekretaris direksi|sekretariat direksi/i);
assert.doesNotMatch(services, /humas|sekretaris_direksi|sekretaris direksi|sekretariat direksi/i);
assert.ok(persistence.includes("!['humas', 'sekretaris_direksi'].includes(key.toLowerCase())"));
assert.ok(persistence.includes("WHEN 'Admin GABAH' THEN 'superadmin' ELSE 'karyawan' END"));
assert.ok(persistence.includes("user.role = 'Karyawan'"));
assert.ok(persistence.includes("user.office_location_id = 'OFF-RPC'"));
assert.ok(persistence.includes("user.office_location_id = 'OFF-PIBC'"));
assert.match(persistence, /INSERT INTO users \([\s\S]*job_level_code,unit_id,office_location_id/);
assert.match(persistence, /office_location_id=CASE WHEN \$16::boolean THEN EXCLUDED\.office_location_id ELSE users\.office_location_id END/);
assert.match(persistence, /unit_id=CASE WHEN \$15::boolean THEN EXCLUDED\.unit_id ELSE users\.unit_id END/);
assert.ok(migration.includes("SET role = 'Karyawan'"));
assert.ok(dashboard.includes("hasEffectivePermission('room_reservations.documentation.read')"));
assert.ok(dashboard.includes("hasEffectivePermission('loans.create')"));
assert.ok(!dashboard.includes("['Humas']"));
assert.ok(!dashboard.includes("['Sekretaris Direksi']"));
assert.ok(header.includes("hasEffectivePermission('room_reservations.documentation.read')"));
assert.ok(!header.includes("role_keys?.includes('humas')"));
assert.ok(!mockData.includes("role_keys: ['humas']"));
assert.ok(!mockData.includes("role_keys: ['sekretaris_direksi']"));
assert.ok(retirement.includes("DELETE FROM gabah_user_roles"));
assert.ok(retirement.includes("role_key IN ('humas', 'sekretaris_direksi')"));
assert.ok(retirement.includes('DELETE FROM gabah_roles'));
assert.ok(dashboard.includes('const isEmployee = !isAuditor && !hasOperationalManagementAccess'));
assert.ok(dashboard.includes('const employeeDescription ='));
assert.ok(dashboard.includes('const roleDescription = isAuditor'));
assert.ok(!dashboard.includes('roleDescriptions'));
assert.ok(dynamic.includes('Legacy function roles are assigned after normalized user rows exist'));
for (const [path, source] of legacyFallbackSources) {
  assert.doesNotMatch(source, /hasLegacyCapability|legacyRoles/,
    `${path} must not restore role-name UI fallbacks`);
}

console.log('Employee role normalization: all source contracts passed');
