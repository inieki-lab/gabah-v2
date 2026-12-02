import assert from 'node:assert/strict';
import { db, seedInitialData } from '../server/db';

seedInitialData();

const ids = db.users.map(user => user.id).sort();
assert.deepEqual(ids, ['USR-01', 'USR-02', 'USR-03', 'USR-SC'].sort(),
  'UAT seed must contain only Admin GABAH, IT, GA, and one Karyawan account');

const karyawan = db.users.find(user => user.id === 'USR-SC');
assert.ok(karyawan, 'the ordinary Karyawan UAT account must exist');
assert.equal(karyawan.email, 'karyawan@foodstation.co.id');
assert.equal(karyawan.role, 'Karyawan');
assert.equal(karyawan.division, 'Umum');
assert.equal(karyawan.office_location_id, 'OFF-RPC');
assert.ok(karyawan.permission_keys?.includes('loans.create'), 'ordinary Karyawan must be able to request eligible asset loans');
assert.ok(karyawan.permission_keys?.includes('loans.return'), 'ordinary Karyawan must be able to return own loans');
assert.ok(karyawan.permission_keys?.includes('assets.read'), 'ordinary Karyawan must be able to read asset catalogue');

const assignedPc = db.assets.find(asset => asset.assigned_to?.id === 'USR-SC');
assert.ok(assignedPc, 'the Karyawan UAT account must have an assigned PC');
assert.match(assignedPc.name, /OptiPlex|Desktop|PC/i);
const gaPc = db.assets.find(asset => asset.assigned_to?.id === 'USR-02');
assert.ok(gaPc, 'the GA staff UAT account must retain its assigned desktop PC');

assert.ok(!db.users.some(user => ['USR-04', 'USR-PIBC', 'USR-AUDITOR', 'USR-05', 'USR-RPC-READONLY'].includes(user.id)),
  'legacy demo personas must not appear in UAT seed users');
assert.equal(db.assets.find(asset => asset.id === 'AST-HLT-001')?.status, 'available',
  'assets assigned to retired seed personas must return to the available pool');
assert.equal(db.loans.find(loan => loan.id === 'LOAN-003')?.status, 'rejected',
  'pending loans belonging to retired seed personas must be rejected');
assert.equal(db.contracts.find(contract => contract.id === 'CTR-SEED-003')?.pic_user_id, 'USR-01',
  'seed contracts must not retain a PIC reference to a retired persona');

console.log('PASS | UAT seed contains exactly four approved accounts');
console.log('PASS | one ordinary Karyawan is explicitly located at RPC and has an assigned PC');
console.log('PASS | retired demo users and their active asset/loan references are reconciled');
