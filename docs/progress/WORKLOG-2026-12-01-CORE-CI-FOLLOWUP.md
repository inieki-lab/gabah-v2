# Core CI Follow-up — 1 December 2026

## Branch
- `fix/core-ci-followup-20261201`
- Base: `fix/ci-shared-rate-limit-test-mode-20261201`
- The base includes the explicit CI-only `GABAH_APP_MODE=test` and `GABAH_TEST_PASSWORD` for the PostgreSQL shared rate-limit integration.

## Findings and changes
1. The shared rate-limit integration's production bootstrap failure was caused by missing explicit test app mode in CI. The base branch now supplies test-only credentials while preserving `NODE_ENV=production`.
2. Production snapshot hydration still iterated over all canonical synthetic users. It now uses `canonicalUsersForCurrentMode()`, preventing demo-user reinsertion in production. Existing historical user records are not deleted.
3. Division reference verifier was stale: it expected the old `ticketsCount` identifier while the server now preserves a compatibility-only legacy service reference as `legacyServiceReferenceCount`. Updated the verifier's language and assertions; this preserves historical-reference deletion safeguards and does not restore ticket routes/workflows.
4. README, owner context, and documentation control now explicitly state Humas/Sekdir are ordinary users, not built-in roles/templates, and no fixed operational role catalog exists. Removed implied Admin GA role marker.

## Files
- `.github/workflows/ci.yml` (inherited from base branch)
- `server/persistence.ts`
- `scripts/production-seed-boundary-verify.mjs`
- `scripts/division-reference-integrity-verify.mjs`
- `README.md`
- `docs/PROJECT-CONTEXT.md`
- `docs/GABAH-DOCUMENTATION-CONTROL.md`
- This worklog

## Verification
- Root causes were checked against exact GitHub Actions job logs.
- Existing no-ticketing boundary intentionally preserves legacy ticket records as compatibility data and rejects ticket routes/UI. The division guard only protects historical references; it does not expose a ticket workflow.
- Exact-head CI pending; do not claim green or production readiness until the new head completes all checks.

## Safety
- No production database was accessed or changed.
- No existing records were deleted.
- No direct main-branch changes.


## API fallback regression — 1 December 2026

- CI exposed that GET /api/tickets fell through to the SPA middleware and returned HTTP 200 with an HTML shell instead of a real API 404. The menu connectivity test still expected a ticket array, which contradicted the no-ticketing boundary.
- Added a final /api fallback before Vite/static SPA middleware. Unknown API paths now return JSON HTTP 404 with code API_ROUTE_NOT_FOUND in both development and production.
- Updated menu connectivity checks to remove Helpdesk from the sidebar collection list and explicitly verify that both the retired /api/tickets path and an arbitrary unknown API path return the JSON 404 contract.
- Exact-head CI pending.


## Maintenance authorization test alignment — 1 December 2026

- CI run #516 reached the live maintenance authorization matrix: 107 earlier checks passed, then 10 assertions failed because the verifier still expected legacy file-store owner-domain writes and role-based queue visibility.
- Current runtime intentionally fails closed for maintenance writes in file-store mode: it has no authoritative owner-scope catalogue. PostgreSQL mode is the supported mode for configurable operational owner scopes.
- Updated canonical UAT fixtures with explicit maintenance.read permission for IT, GA, Auditor and Karyawan, matching the intended read grants; Supply Chain and PIBC remain ordinary location users without implicit maintenance permission.
- Updated file-store verifier expectations: IT/GA may read only personal-asset schedules (none in this fixture), location users without a grant receive 403, and IT/GA writes fail closed with 403. Validation/state-transition tests use Superadmin so they exercise the intended validation logic rather than failing earlier at authorization.
- This changes tests/fixtures to match the fail-closed runtime policy; it does not weaken authorization or grant owner scopes in file-store mode. Exact-head CI pending.


## Maintenance dynamic-scope contract verifier — 1 December 2026

- CI run #519 passed the live maintenance authorization matrix (40/40 assertions) after fixture and expectation updates, but the following source-contract verifier still asserted the retired IT/GA role-name fallback in file-store mode.
- Updated the verifier to require the current fail-closed file-store rule: only personally assigned assets can contribute maintenance visibility, and IT/GA role names alone cannot grant branch-wide schedule access. PostgreSQL continues to use explicit dynamic asset scopes.
- This is a verifier alignment only; no runtime authorization was loosened.


## Maintenance input-validation contract verifier — 1 December 2026

- CI run #520 passed the live maintenance authorization matrix (40/40) and the updated dynamic-scope contract verifier (11/11), then exposed a stale source assertion that still required an IT/GA role-name branch before input validation.
- Updated the verifier to require explicit `maintenances.create` / `maintenances.update` permission guards and explicitly reject IT/GA role-name authorization shortcuts. Input validation and lifecycle assertions remain unchanged.
- Exact-head CI pending.
