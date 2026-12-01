import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('server.ts', 'utf8');
const persistence = fs.readFileSync('server/persistence.ts', 'utf8');

const helperStart = source.indexOf('const requireDynamicRbacPermission');
const helperEnd = source.indexOf('const requireRbacPermission', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart,
  'Dynamic RBAC wrapper must be defined before the base permission guard');
const wrapper = source.slice(helperStart, helperEnd);
assert.match(wrapper, /requireRbacPermission\(req, res, permissionKey\)/,
  'Dynamic RBAC wrapper must delegate to the canonical permission guard');
assert.doesNotMatch(wrapper, /if\s*\(!isPostgresPersistenceActive\(\)\)\s*return\s+true/,
  'file-store mode must never bypass the permission guard');

assert.match(persistence,
  /if \(process\.env\.NODE_ENV === 'production'\)[\s\S]{0,260}Refusing to fall back to the file store/,
  'production startup must fail instead of silently switching to file-store');

const routes = [
  { path: "app.post('/api/vendors'", key: 'vendors.create' },
  { path: "app.patch('/api/vendors/:id'", key: 'vendors.update' },
  { path: "app.post('/api/knowledge'", key: 'knowledge.create' },
  { path: "app.patch('/api/knowledge/:id'", key: 'knowledge.update' },
];
for (const route of routes) {
  const start = source.indexOf(route.path);
  assert.ok(start >= 0, 'route exists: ' + route.path);
  const nextRoute = source.indexOf('\n  app.', start + route.path.length);
  const body = source.slice(start, nextRoute < 0 ? source.length : nextRoute);
  assert.match(body, new RegExp('requireDynamicRbacPermission\\(req, res, [\'"]' + route.key + '[\'"]\\)'),
    route.path + ' must require its explicit Dynamic RBAC permission');
  assert.doesNotMatch(body, /hasApplicationRole\(actor/,
    route.path + ' must not infer write access from legacy role labels');
}

const vendorCreate = source.slice(
  source.indexOf("app.post('/api/vendors'"),
  source.indexOf("app.patch('/api/vendors/:id'")
);
const vendorUpdate = source.slice(
  source.indexOf("app.patch('/api/vendors/:id'"),
  source.indexOf('// =========================\n  // Knowledge Base')
);
assert.match(vendorCreate, /isPostgresPersistenceActive\(\)[\s\S]{0,160}hasRbacScope\(String\(actor\.id\), 'division', requestedOwner, 'vendors'\)/,
  'vendor create must require explicit owner scope in PostgreSQL mode');
assert.match(vendorUpdate, /hasRbacScope\(String\(actor\.id\), 'division', existingOwner, 'vendors'\)/,
  'vendor update must verify existing owner scope');
assert.match(vendorUpdate, /hasRbacScope\(String\(actor\.id\), 'division', requestedOwner, 'vendors'\)/,
  'vendor update must verify requested owner scope');

console.log('PASS: Vendor and Knowledge Base writes use explicit Dynamic RBAC; vendor writes require owner scopes; no legacy role fallback or file-store bypass remains.');
