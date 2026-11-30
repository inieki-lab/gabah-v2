import fs from 'node:fs';
const source = fs.readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
const authSource = fs.readFileSync(new URL('../server/auth.ts', import.meta.url), 'utf8');
const routeStart = source.indexOf("app.patch('/api/users/:id'");
const routeEnd = source.indexOf("app.delete('/api/users/:id'", routeStart);
if (routeStart < 0 || routeEnd < 0) throw new Error('User PATCH route not found');
const route = source.slice(routeStart, routeEnd);
const createStart = source.indexOf("app.post('/api/users'");
const createEnd = source.indexOf("app.post('/api/users/bulk-import'", createStart);
const bulkStart = createEnd;
const bulkEnd = source.indexOf("app.patch('/api/users/:id'", bulkStart);
if (createStart < 0 || createEnd < 0 || bulkStart < 0 || bulkEnd < 0) throw new Error('User create/bulk-import routes not found');
const createRoute = source.slice(createStart, createEnd);
const bulkRoute = source.slice(bulkStart, bulkEnd);
const checks = [
  ['Single and bulk user creation use CSPRNG UUIDs', (source.match(/id: `USR-\$\{crypto\.randomUUID\(\)\}`/g) || []).length === 2],
  ['User creation no longer derives IDs from timestamps or Math.random', !/id: `USR-\$\{Date\.now\(\)/.test(source) && !/id: `USR-\$\{Date\.now\(\)[^`]*Math\.random/.test(source)],
  ['POST user creation rechecks the active Superadmin assignment in PostgreSQL', /isActiveSuperadminInDatabase\(actor\.id\)/.test(createRoute)],
  ['PATCH validates string types and length limits', /stringFields: Array<\[string, unknown, number\]>/.test(route)],
  ['PATCH validates email syntax', /Format email tidak valid/.test(route)],
  ['PATCH validates built-in primary role labels', /const validRoles = \['Admin GABAH'/.test(route)],
  ['PATCH only treats an actual primary-role transition as Superadmin demotion', /const wouldDemoteSuperadmin = role !== undefined && primaryRole !== targetUser\\.role && primaryRole !== 'Admin GABAH'/.test(route)],
  ['PATCH rejects non-boolean is_active', /typeof is_active !== 'boolean'/.test(route)],
  ['PATCH validates password type and length', /password\.trim\(\)\.length < 8/.test(route)],
  ['PATCH checks duplicate email before mutating target user', route.indexOf('db.users.some') < route.indexOf('targetUser.name = normalizedName')],
  ['PATCH checks offboarding custody before mutating target user', route.indexOf('if (accountDeactivated)') < route.indexOf('targetUser.name = normalizedName')],
  ['PATCH does not Boolean-coerce is_active', !/targetUser\.is_active = Boolean\(is_active\)/.test(route)],
  ['bulk import revokes sessions after primary-role change only after Superadmin guard', /usersToRevokeSessions\.add\(existing\.id\)[\s\S]*for \(const userId of usersToRevokeSessions\) revokeUserSessions\(userId\)/.test(bulkRoute)],
  ['bulk import runs under the shared last-Superadmin advisory lock', /withLastSuperadminGuard\(async \(\) =>[\s\S]*isActiveSuperadminInDatabase\(actor\.id\)/.test(bulkRoute)],
  ['bulk import rolls back staged users and audit entries if it would remove the last active Superadmin', /superadminDemotionCandidates[\s\S]*activeCount - effectiveDemotions < 1[\s\S]*db\.users\.splice\(0, db\.users\.length, \.\.\.usersBeforeImport\)[\s\S]*db\.auditLogs\.splice\(0, db\.auditLogs\.length, \.\.\.auditLogsBeforeImport\)/.test(bulkRoute)],
  ['single-user role/password/deactivation path revokes sessions', /if \(passwordChanged \|\| privilegeChanged \|\| accountDeactivated\) \{\s*revokeUserSessions\(targetUser\.id\);/.test(route)],
];

const deleteStart = source.indexOf("app.delete('/api/users/:id'");
const deleteEnd = source.indexOf("// P1#2", deleteStart);
if (deleteStart < 0 || deleteEnd < 0) throw new Error('User DELETE route not found');
const deleteRoute = source.slice(deleteStart, deleteEnd);
checks.push(
  ['DELETE protects active loan and assigned-asset custody', /activeBorrowerLoans\.length > 0 \|\| assignedAssets\.length > 0/.test(deleteRoute)],
  ['DELETE retains legacy service-record ownership references', /const activeLegacyServiceRecords = \(db\.tickets \|\| \[\]\)\.filter\(record =>[\s\S]*record\.reporter_id === targetId \|\| record\.assigned_agent_id === targetId[\s\S]*String\(record\.status\)\.toLowerCase\(\) !== 'closed'/.test(deleteRoute)],
  ['DELETE blocks removal while active loans, assigned assets, or legacy service references remain', /activeBorrowerLoans\.length > 0 \|\| assignedAssets\.length > 0 \|\| activeLegacyServiceRecords\.length > 0[\s\S]*res\.status\(409\)/.test(deleteRoute)],
);

checks.push(
  ['PATCH and DELETE preserve the last active Superadmin using RBAC authority in PostgreSQL and file-store fallback', /: targetUser\.is_active && isSuperadminActor\(targetUser\);[\s\S]*: db\.users\.filter\(u => u\.is_active && isSuperadminActor\(u\)\)\.length;/.test(source)],
);
checks.push(
  ['sanitizeUser excludes server-only authVersion from API responses', /const \{[^}]*authVersion[^}]*\.\.\.safe \} = user/.test(authSource)],
);

let failed = false;
for (const [name, passed] of checks) {
  console.log((passed ? 'PASS' : 'FAIL') + ' ' + name);
  if (!passed) failed = true;
}
if (failed) process.exit(1);
