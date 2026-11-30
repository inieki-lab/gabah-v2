import assert from 'node:assert/strict';
import { filterDashboardAttentionItems } from '../server/dashboard-attention-scope';

const items = [
  { id: 'legacy-ticket', link_type: 'ticket', link_id: 't-old' },
  { id: 'loan-own', link_type: 'loan', link_id: 'l-own' },
  { id: 'loan-owner-scope', link_type: 'loan', link_id: 'l-it' },
  { id: 'loan-other', link_type: 'loan', link_id: 'l-ga' },
  { id: 'asset-visible', link_type: 'asset', link_id: 'a-visible' },
  { id: 'asset-hidden', link_type: 'asset', link_id: 'a-hidden' },
  { id: 'unknown-type', link_type: 'reconciliation', link_id: 'x' },
];

const scope = {
  actorId: 'user-1',
  isGlobalReader: false,
  visibleAssetIds: new Set(['a-visible']),
  loans: [
    { id: 'l-own', borrower_id: 'user-1', owner_division: 'GA' },
    { id: 'l-it', borrower_id: 'user-2', owner_division: 'IT' },
    { id: 'l-ga', borrower_id: 'user-2', owner_division: 'GA' },
  ],
  canReadOwnerScope: (_module: 'loans', owner: string) => owner === 'IT',
};

assert.deepEqual(
  filterDashboardAttentionItems(items, scope).map(item => item.id),
  ['loan-own', 'loan-owner-scope', 'asset-visible'],
  'non-global users see only owned/scoped loans and visible assets; legacy ticket links and unknown types fail closed',
);
assert.equal(filterDashboardAttentionItems(items, { ...scope, isGlobalReader: true }).length, items.length,
  'Superadmin/Auditor global read scope preserves all attention cards');
console.log('Dashboard attention scope: PASS (personal loans, owner scope, asset scope, legacy-ticket fail-closed, global reader)');
