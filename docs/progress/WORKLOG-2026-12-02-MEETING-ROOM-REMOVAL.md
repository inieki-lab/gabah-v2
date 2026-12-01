# Worklog — Exclude Meeting-Room Booking from GABAH V2

**Date:** 2 December 2026  
**Repository:** `inieki-lab/gabah-v2`  
**Branch:** `fix/remove-meeting-room-module-20261202`  
**Base:** `docs/v2-current-status-20261202`  
**Status:** Documentation scope corrected; navigation entry removed, tab hard-denied, and retired API families now return 404 before legacy handlers. Deletion of dormant UI/service/type code remains in progress. No test/build is claimed.

## Owner decision applied

GABAH V2 must not provide meeting-room booking/reservation. The existing meeting-room application remains separate. GABAH must not expose meeting-room menus, modules, APIs, permissions, notifications, dashboard metrics, reservation workflows, or migrate meeting reservation records.

Helpdesk/ticketing remains excluded from GABAH V2. Asset maintenance is a maintenance register/workflow, not ticketing.

## Changes committed on this branch

- `README.md`: removed meeting-room integration from the future-scope list and made the product boundary explicit.
- `docs/PROJECT-CONTEXT.md`: replaced the former future-room-booking statement with the explicit exclusion.
- `docs/v2/PRD.md`: changed meeting-room booking from an optional GABAH module to a non-goal; removed meeting-room metrics and migration into GABAH from the acceptance/product definition.
- `docs/v2/ROADMAP-AND-ACCEPTANCE.md`: replaced the optional-module verification task with an explicit exclusion gate.
- `docs/v2/SOURCE-BASELINE-AND-CONFLICT-REGISTER.md`: classified legacy room-reservation code as excluded; historical migrations/data must be preserved, not activated or migrated.

## Runtime audit evidence — removal not yet complete

### Implemented in this branch

- `src/navigation/roleNavigation.ts`: `meeting_rooms` is denied even when the principal has wildcard permission; it is no longer in default navigation order.
- `src/components/Sidebar.tsx`: removed the meeting-room navigation item and changed dashboard copy so it no longer references documentation requests.
- `src/App.tsx`: removed the meeting-room view import/render path, room data fetches, room state reset and reservation action handlers from the active app shell. The dashboard still has legacy room-related widgets to remove.
- `server.ts`: added an authenticated early 404 guard for `/api/meeting-rooms`, `/api/room-reservations`, `/api/meeting-types`, and `/api/meeting-facilities`, ahead of the legacy route handlers.

These are access-closure controls, not proof that all dormant source has been deleted.

The current source on the base branch still contains active meeting-room implementation:

- `src/App.tsx`: active view/fetch/handler paths have been removed; the room-reservation state is still passed as an empty collection to legacy dashboard/header props until those widgets are removed.
- `src/components/Sidebar.tsx`: meeting-room item is removed; some now-unused capability props/helpers remain to be cleaned.
- `src/components/views/DashboardView.tsx`: contains meeting-room permission checks and dashboard cards/actions navigating to `meeting_rooms`.
- `src/services/gabahApi.ts`: exposes meeting-room, reservation, meeting-type and facility API client methods.
- `server.ts`: still classifies meeting-room endpoints as a managed module and mounts `/api/meeting-rooms`, `/api/room-reservations`, `/api/meeting-types`, and `/api/meeting-facilities` handlers.
- `src/types.ts` and `src/services/gabahService.ts`: retain meeting-room domain types/helpers.
- `package.json`: still exposes meeting-room and room-domain test scripts.

Therefore, documentation alignment is not equivalent to implementation removal. The feature is not considered removed until UI/dashboard, API client, backend routes/services, active module/permission registration, seeds/notifications and tests are reconciled.

## Safe implementation constraints

1. Do not delete or rewrite historical SQL migration files.
2. Preserve existing meeting-room application data; do not migrate it into GABAH V2.
3. Remove active GABAH V2 workflow paths and deny retired API families (404/410).
4. Remove room-specific dashboard/navigation and all request/fetch paths.
5. Remove active permission/module registration and room-related seed/demo data, while preserving unrelated shared infrastructure.
6. Replace obsolete room workflow tests with a negative-scope regression test.
7. Run lint/build, relevant RBAC/module/API tests, migration upgrade tests and exact-commit CI before considering the change complete.

## Verification

- GitHub source inspection only; confirmed navigation hard-deny and API 404 guard are committed.
- No local build, lint, automated test, Docker test, migration test or browser UAT was run in this worklog.
