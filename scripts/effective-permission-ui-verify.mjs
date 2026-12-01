import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync('src/services/gabahService.ts', 'utf8');
const header = fs.readFileSync('src/components/HeaderNavbar.tsx', 'utf8');
assert.ok(source.includes('static isSuperAdmin(user?: UserProfile): boolean'));
assert.ok(source.includes("user.is_superadmin === true"));
assert.ok(source.includes("user.role_keys?.includes('superadmin') === true"));
assert.ok(source.includes("user.permission_keys.includes('*') || user.permission_keys.includes(permission)"));
assert.ok(source.includes("this.hasEffectivePermission(user, 'assets.update')"));
assert.ok(source.includes("this.hasEffectivePermission(user, 'loans.approve')"));
assert.ok(source.includes("static hasEffectivePermission(user: UserProfile, permission: string): boolean"));
const approveLoan = source.indexOf('static canApproveLoan(');
assert.ok(source.slice(approveLoan, approveLoan + 220).includes("this.hasEffectivePermission(user, 'loans.approve')"), 'Loan approval uses the effective permission helper');
const effectivePermission = source.indexOf('static hasEffectivePermission(');
assert.ok(source.slice(effectivePermission, effectivePermission + 260).includes('if (this.isReadOnly(user)) return false;'), 'Explicit read-only policy denies writes for any Dynamic RBAC role');
assert.doesNotMatch(header, /Akun Terdaftar|Pilih akun pengujian|allUsers|onSelectUser/, 'Profile menu must not expose account impersonation or test-account switching');
console.log('PASS: Superadmin and wildcard permissions are consistent; profile menu does not impersonate accounts.');
const app = fs.readFileSync('src/App.tsx', 'utf8');
assert.match(app, /useRef/);
assert.match(app, /const dataRefreshGeneration = useRef\(0\)/);
assert.match(app, /const generation = dataRefreshGeneration\.current/);
assert.match(app, /generation !== dataRefreshGeneration\.current/);
assert.match(app, /if \(generation === dataRefreshGeneration\.current\) setIsLoading\(false\)/);
assert.match(app, /gabahApi\.getUsers\(\)\.catch\(\(\) => \[\]\)/);
assert.match(app, /const \[allUsers, setAllUsers\] = useState<UserProfile\[]>\(\[\]\)/);
assert.doesNotMatch(app, /handleSelectUser|setCurrentUser\(targetUser\)|onSelectUser/, 'Identity switching is not a supported UI workflow');
assert.match(app, /onLoginSuccess=\{\(u\) => \{\s*dataRefreshGeneration\.current \+= 1;\s*clearRoleScopedData\(\);\s*setCurrentUser\(u\)/);
assert.match(app, /if \(me\) \{\s*dataRefreshGeneration\.current \+= 1;\s*clearRoleScopedData\(\);\s*setCurrentUser\(me\)/);
assert.ok(app.includes('setActiveModuleKeys(null)'));
assert.ok(app.includes('setModuleStatusLoadFailed(false)'));
assert.match(app, /dataRefreshGeneration\.current \+= 1;\s*clearRoleScopedData\(\);\s*setCurrentUser\(null\)/);
for (const state of ['setAssets([])', 'setLoans([])', 'setAuditLogs([])', 'setAllUsers([])', 'setVendors([])', 'setKnowledgeBase([])', 'setMaintenanceSchedules([])', 'setMeetingRooms([])', 'setRoomReservations([])', 'setContracts([])', 'setMovements([])']) {
  assert.ok(app.includes(state), `Identity reset must clear ${state}`);
}
for (const transient of ["setSelectedAssetForDetail(null)","setSelectedAssetForEdit(null)","setSelectedAssetForQr(null)","setSelectedLoanForBast(null)","setIsCreateAssetModalOpen(false)","setIsCreateLoanModalOpen(false)","setIsCreateContractModalOpen(false)","setIsChangePasswordOpen(false)","setIsAssetImportOpen(false)","setIsScannerModalOpen(false)","setIsGlobalSearchOpen(false)","setIsAdministrationModalOpen(false)"]) {
  assert.ok(app.includes(transient), `Identity reset must clear transient state ${transient}`);
}
console.log('PASS: login and logout clear role-scoped data and invalidate stale in-flight refreshes; no role-switch flow remains.');
