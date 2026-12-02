import assert from 'node:assert/strict';
import { GabahService } from '../src/services/gabahService';
import type { Asset, UserProfile } from '../src/types';

const asset = { id: 'ASSET-IT-001', owner_division: 'IT' } as Asset;
const auditorWithOperationalRole = {
  id: 'USR-AUDITOR-CAPABILITY',
  name: 'Auditor Capability Test',
  email: 'auditor-capability-test@example.invalid',
  role: 'IT',
  role_label: 'IT + Audit Reader',
  department: 'IT',
  avatar: '',
  role_keys: ['it'],
  permission_keys: ['assets.update', 'loans.approve', 'audit.read', 'security.read_only'],
} as UserProfile;

assert.equal(GabahService.isAuditor(auditorWithOperationalRole), true);
assert.equal(GabahService.canEditAsset(auditorWithOperationalRole, asset), false,
  'additional read-only policy must deny asset edit even when IT grants assets.update');
assert.equal(GabahService.canApproveLoan(auditorWithOperationalRole), false,
  'additional read-only policy must deny loan approval even when another role grants loans.approve');

const primaryAuditor = {
  ...auditorWithOperationalRole,
  role: 'Custom Audit Observer',
  role_keys: undefined,
} as UserProfile;
assert.equal(GabahService.isAuditor(primaryAuditor), true);
assert.equal(GabahService.canEditAsset(primaryAuditor, asset), false);

const operationalUser = {
  ...auditorWithOperationalRole,
  role: 'IT',
  role_keys: ['it'],
  permission_keys: ['assets.update', 'loans.approve'],
} as UserProfile;
assert.equal(GabahService.isAuditor(operationalUser), false);
assert.equal(GabahService.canEditAsset(operationalUser, asset), true,
  'non-read-only user with effective assets.update retains the edit action');


const canonicalItEmployee = {
  ...operationalUser,
  role: 'Karyawan',
  role_keys: ['it'],
  permission_keys: undefined,
} as UserProfile;
assert.equal(GabahService.canEditAsset(canonicalItEmployee, asset), false,
  'secondary role keys must not grant asset writes without explicit permission metadata');

const canonicalGaEmployee = {
  ...operationalUser,
  role: 'Karyawan',
  role_keys: ['ga'],
  permission_keys: undefined,
} as UserProfile;
const gaAsset = { id: 'ASSET-GA-001', owner_division: 'GA' } as Asset;
assert.equal(GabahService.canEditAsset(canonicalGaEmployee, gaAsset), false,
  'secondary role keys must not grant GA asset writes without explicit permission metadata');
assert.equal(GabahService.canEditAsset(canonicalGaEmployee, asset), false,
  'GA role labels do not grant IT asset writes');

const customReadOnlyRole = {
  ...canonicalItEmployee,
  id: 'USR-CUSTOM-READONLY',
  role: 'Karyawan',
  role_keys: ['custom_facilities_operator'],
  permission_keys: ['security.read_only', 'assets.update', 'loans.approve'],
} as UserProfile;
assert.equal(GabahService.isAuditor(customReadOnlyRole), false,
  'read-only policy and audit visibility are separate permissions');
assert.equal(GabahService.isReadOnly(customReadOnlyRole), true,
  'security.read_only must apply to any custom Dynamic RBAC role');
assert.equal(GabahService.canEditAsset(customReadOnlyRole, asset), false,
  'generic read-only policy must deny asset edits even when another role grants assets.update');
assert.equal(GabahService.canApproveLoan(customReadOnlyRole), false,
  'generic read-only policy must deny loan approval even when another role grants loans.approve');

console.log('Read-only policy and audit permission separation regression: PASS');
