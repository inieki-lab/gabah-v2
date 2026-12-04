import fs from 'node:fs';
import assert from 'node:assert/strict';

const contractsService = fs.readFileSync(new URL('../server/contracts.ts', import.meta.url), 'utf8');
const notificationLogMethod = contractsService.slice(contractsService.indexOf('getNotificationLogs('));
assert.ok(notificationLogMethod.includes('isSuperadminActor(user) || isAuditorActor(user)'),
  'contract notification logs must use effective Superadmin/audit permission');
assert.ok(!notificationLogMethod.includes("user.role === 'Admin GABAH'"),
  'stored primary profile label must not grant global contract log visibility');

const source = fs.readFileSync(new URL('../src/components/views/ContractsView.tsx', import.meta.url), 'utf8');
const createModal = fs.readFileSync(new URL('../src/components/modals/CreateContractModal.tsx', import.meta.url), 'utf8');

assert.doesNotMatch(contractsService, /hasLegacyContractCapability|hasLegacyContractDivisionScope/,
  'contract authorization must not infer grants from legacy IT/GA roles or profile division');
assert.match(contractsService, /if \(!owner \|\| !isPostgresPersistenceActive\(\)\) return false/,
  'contract owner reads must fail closed without PostgreSQL Dynamic RBAC');
assert.match(contractsService, /canManageContracts\(user: ServerUser\)[\s\S]*if \(!isPostgresPersistenceActive\(\)\) return false/,
  'contract management must fail closed without PostgreSQL Dynamic RBAC');
assert.match(contractsService, /canCreateContract\(user: ServerUser\)[\s\S]*isPostgresPersistenceActive\(\)[\s\S]*hasRbacPermission\(String\(user\.id\), 'contracts\.create'\)/,
  'contract creation requires the explicit permission');
assert.match(contractsService, /canEditContract\(user: ServerUser, contract: ServerContract\)[\s\S]*if \(!owner \|\| !isPostgresPersistenceActive\(\)\) return false/,
  'contract edits and uploads fail closed without PostgreSQL Dynamic RBAC');

const checks = [
  [
    'Contract owner filter options come from persisted owner_division values',
    source.includes('const ownerDomains = useMemo')
      && source.includes('contract.owner_division')
      && source.includes("options: ['ALL', ...ownerDomains], label: 'Owner'"),
  ],
  [
    'Contract create, upload, and renewal actions use explicit permissions with read-only deny precedence',
    source.includes("hasPermission('contracts.create')")
      && source.includes("hasPermission('contracts.documents.upload')")
      && source.includes("hasPermission('contracts.renewal.decide')")
      && source.includes('const isReadOnly = GabahService.isReadOnly(currentUser)')
      && !source.includes('hasLegacyCapability')
      && !/currentUser\.role\s*===\s*['"](?:IT|GA)['"]/.test(source),
  ],
  [
    'Contract creation form independently enforces contracts.create and read-only deny-write',
    createModal.includes("const isReadOnly = GabahService.isReadOnly(currentUser)")
      && createModal.includes("const canCreateContract = !isReadOnly")
      && createModal.includes("currentUser.permission_keys!.includes('contracts.create')")
      && createModal.includes('if (!canCreateContract) return;')
      && createModal.includes('disabled={saving || !canCreateContract}')
      && !createModal.includes('hasLegacyCapability')
      && !/currentUser\.role\s*===\s*['"](?:IT|GA)['"]/.test(createModal),
  ],
  [
    'Contract creation owner choices are loaded from the configurable master, not a hard-coded role/division list',
    createModal.includes('gabahApi.getDivisions()')
      && createModal.includes('ownerDomains.map')
      && !createModal.includes('OWNER_DIVISION_OPTIONS')
      && !createModal.includes("['GA', 'IT', 'SC', 'PIBC', 'Sekretariat Direksi', 'Humas', 'Komersial', 'Keuangan', 'SDM']"),
  ],
  [
    'Contract creation filters location-only legacy codes and fails closed without an active owner',
    createModal.includes("new Set(['SC', 'SUPPLY CHAIN', 'PIBC', 'RPC'])")
      && createModal.includes('ownerDomains.some(option => option.code === ownerDivision)')
      && createModal.includes('lokasi, bukan owner kontrak otomatis'),
  ],
];

let failed = 0;
for (const [name, passed] of checks) {
  console.log((passed ? 'PASS' : 'FAIL') + ' | ' + name);
  if (!passed) failed += 1;
}
console.log('TOTAL: ' + checks.length + ' | PASS: ' + (checks.length - failed) + ' | FAIL: ' + failed);
process.exit(failed === 0 ? 0 : 1);
