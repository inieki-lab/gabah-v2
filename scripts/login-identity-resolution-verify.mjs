import assert from 'node:assert/strict';
import fs from 'node:fs';

const server = fs.readFileSync('server.ts', 'utf8');
const start = server.indexOf('const inputEmail = email.trim().toLowerCase();');
const end = server.indexOf('const loginIdentifier =', start);
assert.ok(start >= 0 && end > start, 'Login identity resolver must exist');
const resolver = server.slice(start, end);

assert.match(resolver, /const user = db\.users\.find\(u =>/);
assert.match(resolver, /uEmail === inputEmail/);
assert.match(resolver, /uEmail\.split\('@'\)\[0\] === inPrefix/);
const resolverCode = resolver.replace(/\/\/.*$/gm, '');
assert.doesNotMatch(resolverCode, /role|department|role_keys|role-based|alias mapping/i,
  'Login identity must never be inferred from a role, department, persona, or alias list');

console.log('Login identity resolution verification passed (exact email or exact email local-part only).');
