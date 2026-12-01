# Production Seed Boundary — 1 December 2026

## Scope
Keep synthetic demo users and operational demo fixtures out of production. Development, test, and UAT may continue using controlled canonical fixtures. A fresh production database may bootstrap only the designated Admin GABAH identity and must require an operator-supplied bootstrap password.

## Implementation
- `server/persistence.ts` defines `isDemoSeedMode()` from `GABAH_APP_MODE` with safe `NODE_ENV` fallback.
- Canonical account password provisioning filters to Admin GABAH in production.
- A fresh production database creates the Admin GABAH bootstrap identity if absent and fails clearly when `GABAH_INITIAL_ADMIN_PASSWORD` is not supplied.
- Synthetic asset/loan/contract/notification/ticket fixtures are seeded only in development/test/UAT.
- Production Docker smoke explicitly selects production mode and verifies no operational demo records were seeded.
- PostgreSQL persona integration explicitly opts into UAT mode; production fail-fast remains a separate production-mode test.

## Verification changes
- Updated the vendor/knowledge RBAC verifier to assert explicit Dynamic RBAC, PostgreSQL owner scopes for vendor writes, and no legacy IT/GA role fallback or file-store permission bypass.
- Exact-head CI for the latest branch commit has not yet been observed after the verifier correction.

## Branch and integration status
- Original implementation branch: `fix/production-seed-boundary-current` (PR #27), which was dirty/diverged from the core alignment branch.
- The production-seed delta has now been ported into `ai/chatgpt/core-ci-doc-alignment-20261130` (PR #4) to avoid a dirty sibling-branch merge.
- Core branch commit after port: `917fbb5d64e65cb98571060f5607677773963cac`.
- PR #27 is pending closure as superseded after exact-head CI confirms the port; no changes are lost.
- Do not merge until exact-head CI, clean PostgreSQL bootstrap, upgrade migration checks, and production-mode smoke all pass.

## Data safety
No production data was changed. Existing user/asset records are not automatically deleted by this change; cleanup of any previously seeded records requires a separate reviewed migration and backup/rollback plan.


## Critical pre-persistence seed-order correction — 1 December 2026

- A deeper review found the initial seed-boundary port was incomplete: server.ts still called seedInitialData() unconditionally before initializePersistence(), so a fresh production database could receive synthetic users before the mode guard ran.
- Removed top-level seeding from server.ts. Demo seeding now occurs only inside initializePersistence() after persistence mode is known:
  - PostgreSQL: seed only when database is empty and isDemoSeedMode() is true.
  - Standalone file-store: seed only when no state file exists and isDemoSeedMode() is true.
  - Production: ensure/provision only the Admin GABAH bootstrap identity, then persist the resulting state.
- Strengthened production-seed verifier to assert there is no pre-persistence seed call and both persistence modes guard their seed call.
- Commits: 2789f3b (standalone guard), 633ed70 (remove entrypoint seed), 9a02ab0 (verifier).
- This closes the actual fresh-production synthetic-user leak path found during code review. Exact-head CI and production Docker database-count smoke remain pending.

- Tightened generated bootstrap-password fallback to use isDemoSeedMode(), not only NODE_ENV. An explicit GABAH_APP_MODE=production now requires GABAH_INITIAL_ADMIN_PASSWORD even if NODE_ENV is accidentally set to development. The production verifier asserts this boundary (commits `10e9921`, `52d451f`).

- Production mode now fails closed if PostgreSQL is not configured at all; standalone file-store persistence is restricted to development/test/UAT. This enforces the project decision that PostgreSQL is the only production source of truth (commits `5a63a23`, `68d6a4b`).
