import type { Asset, Loan, UserProfile, UserRole } from '../types';

/**
 * Presentation helpers never infer visibility from primary role labels.
 * The API has already applied effective RBAC and data-scope authorization.
 * Keep server-authorized results intact; only personal views narrow by ownership.
 */
export function filterDashboardAssets(items: Asset[], _roleOrUser: UserRole | UserProfile): Asset[] {
  return items;
}

export function filterDashboardLoans(items: Loan[], _roleOrUser: UserRole | UserProfile): Loan[] {
  return items;
}

export function filterPersonalLoans(items: Loan[], user: UserProfile): Loan[] {
  return items.filter(item => item.borrower_id === user.id);
}

export function filterPersonalAssets(items: Asset[], loans: Loan[], user: UserProfile): Asset[] {
  const assigned = items.filter(asset => asset.assigned_to?.id === user.id);
  const activeLoanAssetIds = new Set(
    filterPersonalLoans(loans, user)
      .filter(loan => ['approved', 'active', 'overdue'].includes(loan.status))
      .map(loan => loan.asset_id)
  );
  const visibleIds = new Set([...assigned.map(asset => asset.id), ...activeLoanAssetIds]);
  return items.filter(asset => visibleIds.has(asset.id));
}

export function filterMaintenanceForRole<T>(items: T[], _roleOrUser: UserRole | UserProfile): T[] {
  return items;
}

export function filterContractsForRole<T extends { pic_user_id?: string }>(items: T[], _user: UserProfile): T[] {
  return items;
}
