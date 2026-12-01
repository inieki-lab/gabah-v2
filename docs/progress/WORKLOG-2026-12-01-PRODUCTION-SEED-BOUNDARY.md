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
