import fs from 'node:fs';

const source = fs.readFileSync(new URL('../src/components/views/DashboardView.tsx', import.meta.url), 'utf8');
const header = fs.readFileSync(new URL('../src/components/HeaderNavbar.tsx', import.meta.url), 'utf8');

const checks = [
  ['Division dashboard label follows visible owner domains', source.includes('visibleOwnerDomains = Array.from(new Set(') && source.includes('visibleOwnerDomains.join(\' / \')')],
  ['Dashboard owner counts are dynamic, not fixed IT/GA/SC/PIBC buckets', source.includes('const ownerAssetCounts = dashboardAssets.reduce') && source.includes('Object.entries(ownerAssetCounts)') && !['const itAssets = dashboardAssets.filter', 'const gaAssets = dashboardAssets.filter', 'const scAssets = dashboardAssets.filter', 'const pibcAssets = dashboardAssets.filter'].some(value => source.includes(value))],
  ['Legacy SC/PIBC owners and unclassified records are identified', source.includes('legacy owner — review') && source.includes('unclassifiedOwnerAssets')],
  ['Global dashboard summary uses dynamic owner summary', source.includes("ownerAssetSummary || 'Belum ada owner terklasifikasi'")],
  ['Custom operational roles receive the operational dashboard persona', source.includes('operationalManagementPermissions = [') && source.includes('hasOperationalManagementAccess = operationalManagementPermissions.some') && source.includes('const isDivisionDashboard = !isGlobalDashboard && hasOperationalManagementAccess')],
  ['Custom non-operational job roles receive the self-service dashboard without legacy role-name coupling', source.includes('const isEmployee = !isAuditor && !hasOperationalManagementAccess') && source.includes('const employeeDescription =') && source.includes('const roleDescription = isAuditor') && !source.includes('roleDescriptions') && !source.includes('const isStaff = currentUser?.role')],
  ['Loan and asset quick actions require separate effective permissions', source.includes("canCreateLoan = hasEffectivePermission('loans.create'") && source.includes("canCreateAsset = hasEffectivePermission('assets.create'") && source.includes('{canCreateLoan && (') && source.includes('{canCreateAsset && (')],
  ['Read-only users cannot use dashboard write shortcuts', source.includes('if (isReadOnly) return false;') && source.includes('const canCreateLoan = hasEffectivePermission') && source.includes('const canCreateAsset = hasEffectivePermission')],
  ['Dashboard Superadmin status uses stable metadata and limits legacy Admin GABAH fallback to file-store', source.includes('const hasPermissionMetadata = Array.isArray(currentUser.permission_keys)') && source.includes("!hasPermissionMetadata && currentUser.role === 'Admin GABAH'") && source.includes('const isGlobalDashboard = isSuperAdmin || isAuditor')],
  ['Dashboard contains no Helpdesk or ticket content', !/ticket|helpdesk/i.test(source)],
  ['Dashboard and header do not expose retired room reservation queues or permission badges', !/room_reservations|meeting_rooms|room-reservations|meeting-rooms/i.test(source) && !/room_reservations|meeting_rooms|room-reservations|meeting-rooms/i.test(header)],
];

let failed = 0;
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} | ${name}`);
  if (!passed) failed += 1;
}
console.log(`TOTAL: ${checks.length} | PASS: ${checks.length - failed} | FAIL: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
