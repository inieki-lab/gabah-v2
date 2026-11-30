# Production Seed Boundary — 30 November 2026

## Branch and scope

- Branch: `fix/production-demo-seed-boundary`
- Base branch: `fix/core-foundation-no-ticketing`
- Base HEAD inspected: `33189314b9a961e55cb30e108253727b13ce9323`
- Purpose: stop production initialization from creating and password-provisioning synthetic employee personas and demo operational records.

## Source findings

- `server/db.ts` defines synthetic canonical employee personas and a large demo dataset (assets, loans, notifications, audit entries, vendors, knowledge articles, meeting rooms/reservations and contracts).
- `server/persistence.ts` previously merged every canonical persona into hydrated state, provisioned passwords for every canonical persona, and called `seedInitialData()` whenever the PostgreSQL asset list was empty, without checking production mode.
- This made demo/test personas part of the production bootstrap path, even though the product model has only two primary profiles: Admin GABAH and Karyawan. Function access remains Dynamic RBAC.

## Changes

1. Added `isDemoSeedMode()`, honoring explicit `GABAH_APP_MODE` and defaulting safely from `NODE_ENV`.
2. Development, test and UAT retain the synthetic persona fixture list for repeatable workflow/persona verification.
3. Production hydration and password provisioning use only the Admin GABAH bootstrap identity; synthetic employee personas are not re-added or newly password-provisioned.
4. Production PostgreSQL initialization skips `seedInitialData()` when the asset catalogue is empty, instead of creating demo assets and operational records.
5. `ensureCanonicalAdministrator()` now reuses an existing Admin GABAH identity (including a non-seed ID) or creates the canonical bootstrap record if absent, then normalizes its primary profile. Password provisioning also reuses that existing Admin GABAH identity.
6. Added `test:production-seed-boundary` and a CI step; clarified the README UAT boundary.

## Data safety

- No existing user, asset, loan, contract, notification, or audit record is deleted or bulk-modified by this change.
- Existing persisted synthetic rows are deliberately retained pending an inventory and owner-approved cleanup plan. This PR prevents new production bootstrap injection; it does not claim to clean already-persisted demo data.
- No SQL migration or schema change.

## Verification

- Static verifier added: `scripts/production-seed-boundary-verify.mjs` (4 assertions).
- Local execution: **NOT RUN** in this environment.
- CI #176 on the first branch head failed at the same brittle source-comment assertion (111/112 checks passed). The assertion now tolerates the comment continuation; latest fix commit: `7351fff36ad65fd6d500aa55f92b5d8155884919`.
- CI #180 then reached PostgreSQL CR-04/CR-05 and failed 54 assertions with HTTP 401 because the integration harness booted with `NODE_ENV=production` but did not explicitly set `GABAH_APP_MODE=uat`; the new production seed boundary correctly withheld synthetic personas. The harness now explicitly uses UAT for persona integration and production for the dead-PostgreSQL fail-fast scenario. The boundary verifier now checks this split.
- PR #182 confirmed the UAT harness correction: PostgreSQL CR-04/CR-05, shared rate-limit integration, legacy migration preservation, and P0 security all passed. It then failed the no-ticketing boundary because the PR's child branch still carried the old HeaderNavbar copy while the parent PR branch had removed it. The same two copy strings are now removed from this branch as well.
- The no-ticketing source scan also found a stale Reports filter tooltip referring to tickets. That UI copy has been removed from this branch as well; exact-head CI is pending.
- Exact-head CI after the inherited UI-copy correction: **PENDING**.
- Fresh production PostgreSQL boot and upgrade test: **NOT RUN**.
- UAT persona workflow tests remain available in explicit development/test/UAT modes.

## Next actions

1. Verify exact-head CI, especially the production seed boundary, authentication bootstrap, PostgreSQL integration, and existing role/persona suites.
2. Test a clean production-mode database: exactly one bootstrap Admin GABAH account, no synthetic employee personas or demo operational records.
3. Separately inventory existing persisted demo records before any deactivation/deletion; preserve records with asset custody, audit, loan, or contract references.
