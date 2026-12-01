import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import type { Asset, Loan, UserProfile } from '../src/types';
import {
  filterDashboardAssets,
  filterDashboardLoans,
  filterPersonalAssets,
  filterPersonalLoans,
  filterMaintenanceForRole,
  filterContractsForRole,
} from '../src/dashboard/roleDashboardScope';
import { isExactIdentityNameMatch } from '../src/utils/identityMatching';

const asset = (id: string, owner_division: string, category_type: 'IT' | 'GA' | 'License' | 'General') =>
  ({ id, owner_division, category_type } as Asset);
const loan = (id: string, owner_division: string, category_type: 'IT' | 'GA' | 'License' | 'General') =>
  ({ id, owner_division, category_type } as Loan);

const assets = [
  asset('it-device', 'IT', 'IT'),
  asset('it-license', 'IT', 'License'),
  asset('ga-device', 'GA', 'GA'),
  asset('rpc-device', 'RPC', 'General'),
  asset('pibc-device', 'PIBC', 'General'),
];
const loans = [
  loan('it-loan', 'IT', 'IT'),
  loan('ga-loan', 'GA', 'GA'),
  loan('rpc-loan', 'RPC', 'General'),
  loan('pibc-loan', 'PIBC', 'General'),
];

const user = {
  id: 'user-1',
  name: 'Alice Example',
  email: 'alice@example.test',
  role: 'Karyawan',
} as UserProfile;

// Dashboard helpers must preserve the server-authorized result. They must not
// re-derive owner visibility from primary role, department, or function labels.
assert.deepEqual(filterDashboardAssets(assets, user), assets);
assert.deepEqual(filterDashboardLoans(loans, user), loans);

assert.equal(isExactIdentityNameMatch('Budi Santoso', 'budi santoso'), true);
assert.equal(isExactIdentityNameMatch('Budi', 'Budi Santoso'), false);
assert.equal(isExactIdentityNameMatch('Budi Santoso', 'Budi Santoso Putra'), false);
assert.equal(isExactIdentityNameMatch('', 'Budi Santoso'), false);

const personalAssets = [
  { ...asset('assigned-to-alice', 'IT', 'IT'), assigned_to: { id: 'user-1', name: 'Alice Example', department: 'IT' } },
  { ...asset('assigned-to-alice-substring', 'IT', 'IT'), assigned_to: { id: 'user-2', name: 'Alice Example Putri', department: 'IT' } },
  asset('loaned-to-alice', 'GA', 'GA'),
] as Asset[];
const personalLoans = [
  { ...loan('alice-loan', 'GA', 'GA'), borrower_id: 'user-1', borrower_name: 'Alice Example', asset_id: 'loaned-to-alice', status: 'active' },
  { ...loan('similar-name-loan', 'GA', 'GA'), borrower_id: 'user-2', borrower_name: 'Alice Example Putri', asset_id: 'not-visible', status: 'active' },
] as Loan[];
assert.deepEqual(filterPersonalLoans(personalLoans, user).map(x => x.id), ['alice-loan']);
assert.deepEqual(filterPersonalAssets(personalAssets, personalLoans, user).map(x => x.id), ['assigned-to-alice', 'loaned-to-alice']);

const schedules = [
  { id: 'it-schedule', owner_division: 'IT' },
  { id: 'ga-schedule', owner_division: 'GA' },
  { id: 'rpc-schedule', owner_division: 'RPC' },
  { id: 'pibc-schedule', owner_division: 'PIBC' },
];
assert.deepEqual(filterMaintenanceForRole(schedules, user), schedules,
  'maintenance visibility must already be server-authorized');

const contracts = [
  { id: 'it-contract', owner_division: 'IT', pic_user_id: 'other-user' },
  { id: 'ga-contract', owner_division: 'GA', pic_user_id: 'other-user' },
  { id: 'pic-contract', owner_division: 'RPC', pic_user_id: 'user-1' },
];
assert.deepEqual(filterContractsForRole(contracts, user), contracts,
  'contract visibility must already be server-authorized');

console.log('Dashboard scope: PASS (server-authorized dashboard data and personal ownership scopes)');

// Dashboard behavior is permission-driven; department/function labels never create personas.
const dashboardSource = readFileSync('src/components/views/DashboardView.tsx', 'utf8');
assert.match(dashboardSource, /const canReadDocumentationQueue = !isSuperAdmin && hasEffectivePermission\('room_reservations\.documentation\.read'\)/);
assert.doesNotMatch(dashboardSource, /const isHumas|const isSekdir|\['Humas'\]|\['Sekretaris Direksi'\]/);
assert.match(dashboardSource, /: isSuperAdmin\s*\? adminDescription/);
console.log('Dashboard persona: PASS (dynamic permissions do not create department-specific roles)');

assert.match(dashboardSource, /\{canCreateLoan && \([\s\S]*?Ajukan Peminjaman Sekarang[\s\S]*?\)\}/);
console.log('Dashboard quick-action permissions: PASS (loan creation CTA follows effective capabilities)');
