# Production Hydration Seed Boundary — 1 December 2026

## Branch and base
- Branch: `fix/production-hydration-seed-boundary-20261201`
- Base: `ai/chatgpt/core-ci-doc-alignment-20261130`
- Base HEAD: `2fb89e7726cfc52265fd473d933b595e5bf02816`

## Finding
- The current core branch already guards calls to `seedInitialData()` and filters password provisioning through `canonicalUsersForCurrentMode()`.
- However, `hydrateDbFromState()` still iterated over all `CANONICAL_USERS`, recreating synthetic employee accounts from a persisted snapshot even when the runtime mode was production.
- This was not caught by the existing source-contract verifier, which checked password provisioning but not hydration.

## Change
- Hydration now uses the same mode-filtered canonical-user list: development/test/UAT retain fixtures; production only rehydrates the Admin GABAH bootstrap identity.
- Added a regression assertion that production hydration cannot repopulate synthetic canonical users.

## Safety and verification
- No production database or user records accessed or changed.
- Historical user records in persisted data are not deleted; this only prevents canonical demo users from being injected again.
- Automated CI is pending. No claim of test PASS or production readiness.

## Commits
- `54d6bf2f2416783aee580466994abe42ea3dff25` — persistence fix
- `39cca7b542e95e3246de6b672ee1d3f98c4af4d2` — regression assertion


## Shared identity-security cleanup — 1 December 2026

- Removed the Superadmin test-account impersonation/switch-role UI, client method and backend endpoint. This keeps account administration separate from user identity/session switching.
- Superadmin retains user and Dynamic RBAC administration; each employee authenticates as their own account.
