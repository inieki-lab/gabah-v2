# Core Remediation Worklog — 30 November 2026

## Scope correction applied

The product owner has explicitly confirmed that GABAH V2 does **not** include IT Helpdesk, ticketing, ticket queues, ticket intake, SLA ticket workflows, or ticket APIs. This supersedes older repository text that treated ticketing as core.

Updated on this branch:
- `docs/PROJECT-CONTEXT.md`: removed ticket routing and ticket-queue assumptions; clarified maintenance is not ticketing.
- `docs/v2/PRD.md`: removed ticketing from product scope and FR-09; retained vendor/contract administration and asset maintenance as separate domains.
- `docs/v2/ROADMAP-AND-ACCEPTANCE.md`: replaced ticketing implementation requirement with explicit exclusion/legacy classification.
- `README.md`: removed helpdesk from product summary/core modules and clarified the active runtime boundary.
- `package.json`: renamed package from `gabah-asset-helpdesk-portal` to `gabah-v2`.

## Source inspection findings — not yet remediated

1. The active runtime is the root `server.ts`, as confirmed by `package.json` build script and current deployment documentation.
2. `server/server.ts` and `server/app/routes.ts` are a separate, incomplete scaffold. The scaffold's `POST /api/auth/login` returns HTTP 501 and must not replace the active runtime.
3. The scaffold's `server/auth/service.ts` contains an access-token generator based on concatenated secret/user/time/user-agent values and placeholder password-reset functions. It is currently not the active runtime; do not wire it in without a complete security redesign and tests.
4. The scaffold's `server/authorization/policy.ts` queries legacy `roles`, `role_permissions`, `user_roles`, `data_scopes`, and `location_scopes`, while the active runtime's RBAC policy uses the `gabah_*` tables. This is a second, incompatible authorization model.
5. The active frontend still imports and renders ticket views/modals, requests ticket data, exposes ticket navigation/actions, and includes ticket fields in dashboard/notification paths.
6. The active root `server.ts` still contains ticket endpoints, ticket-related user-deletion constraints, owner-scope checks, and ticket metrics.
7. Historical migrations and test scripts include ticket-specific schema, seeds, and assertions. Do not rewrite already-applied migrations or delete historical records. A reviewed forward migration and safe legacy-data policy are required.
8. Initial RBAC migrations seed example role records (including IT, GA, Supply Chain, PIBC and others). The live product rule is dynamic role configuration; legacy seeds need a safe forward normalization/retirement plan, not edits to migration history.

## Core work still outstanding

- Remove ticketing from active frontend, backend APIs, persistence/domain models, notifications, dashboard/reporting, permission catalog, module registry, tests and current documentation, while preserving any records needed for separately approved legacy retention.
- Select and document one authoritative runtime and one authoritative RBAC schema. Keep the current root runtime until a tested replacement exists; do not route traffic to the incomplete scaffold.
- Verify authentication/session lifecycle, login throttling/lockout, password change/reset, logout/revocation and session invalidation against the active runtime.
- Verify dynamic roles, multiple assignments, permission catalog, data scopes and location scopes from database through backend endpoints and UI administration.
- Verify organization, job title and work location are independent of role/permission.
- Verify module/menu visibility is not treated as backend authorization.
- Run fresh PostgreSQL migration tests, API authorization matrix tests, frontend build/typecheck, Docker runtime smoke and persona UAT.

## Verification status

- Repository source inspection: performed through GitHub file/tree APIs.
- Runtime execution, npm lint/build, PostgreSQL migration tests, browser UAT and Docker smoke: **NOT RUN in this session**. The available GitHub connection can read and write repository contents but does not provide a shell/runtime in which to execute these checks.
- No production branch was changed. No PR was merged. No production database or historical migration was modified.

## Handoff

Continue implementation from this branch's product-scope correction. Prioritize a safe, testable removal of ticketing and consolidation around the active root runtime. Do not claim core completion until the verification gates above have evidence.
