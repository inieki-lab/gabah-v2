import fs from 'node:fs';

const source = fs.readFileSync(new URL('../server/runtime-hardening.ts', import.meta.url), 'utf8');
const start = source.indexOf('function scopedAttention(');
const end = source.indexOf('\n}\n', start);
if (start < 0 || end < 0) throw new Error('scopedAttention() not found');
const block = source.slice(start, end + 2);
const checks = [
  ['Loan attention requires explicit loans.read before borrower or owner-scope visibility',
    /const canReadLoans = isPostgresPersistenceActive\(\)[\s\S]*actor\.permission_keys\?\.includes\('loans\.read'\)[\s\S]*if \(!canReadLoans\) return false/.test(block)],
  ['PostgreSQL and file-store loan attention use the shared explicit owner-scope resolver',
    /hasActorRbacScope\(actor, 'division', owner, 'loans'\)/.test(block)],
  ['Loan attention never infers owner access from primary role labels or role_keys',
    !/actor\.role|actor\.role_keys/.test(block)],
];
let failed = 0;
for (const [name, pass] of checks) {
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}`);
  if (!pass) failed += 1;
}
console.log(`TOTAL: ${checks.length} | PASS: ${checks.length - failed} | FAIL: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
