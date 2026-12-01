# Worklog — Exclude Meeting-Room Booking from GABAH V2

**Date:** 2 December 2026  
**Repository:** `inieki-lab/gabah-v2`  
**Branch:** `fix/remove-meeting-room-module-20261202`  
**Base:** `docs/v2-current-status-20261202`  
**Status:** Product scope and active UI/API paths corrected on this branch. Draft PR #41 is open against `docs/v2-current-status-20261202`. GitHub reports the PR mergeable, but no CI workflow runs are attached to the latest head. Build, lint, automated tests, migration tests, and browser UAT have not yet been run; this branch is not declared green.

## Owner decisions enforced

- Meeting-room booking/reservations belong to a separate application, not GABAH V2.
- GABAH must not expose room menus, dashboards, notifications, reservation actions, API client methods, or backend routes.
- Historical meeting-room migrations and stored data are preserved; no destructive migration is included.
- Maintenance remains an asset-management workflow (schedule, work order, service history), not an end-user service desk.
- Roles remain dynamic; README no longer describes a fixed two-profile account model.

## Changes on this branch

- Product docs: corrected README, PROJECT-CONTEXT, V2 PRD, roadmap/acceptance, and source conflict register to make meeting-room booking an explicit non-goal.
- Navigation: removed meeting-room menu from default navigation and hard-denied the legacy tab even for wildcard permission. The internal tab key remains as a fail-closed compatibility sentinel until all historical references are audited.
- Dashboard: rebuilt employee dashboard sections from the base source to remove photo documentation queue and room cards; removed room reservation props, calculations, and copy. Confirmed no meeting-room or reservation references remain in `DashboardView.tsx`.
- App shell: removed room reservation state, refresh/reset handling, header/sidebar props, and dashboard props.
- Header: removed room reservation notification queues and navigation actions; notifications now count pending asset loans only. Removed the obsolete room-only icon and permission dependencies.
- Sidebar: removed room-specific capability calculations and props.
- API client: removed meeting-room, reservation, meeting-type, and facility methods/imports.
- Backend: removed legacy room route handlers and room module path classification. An explicit 404 guard remains ahead of legacy paths so retired URLs cannot become available accidentally.
- User deletion flow: removed automatic cancellation of room reservations.
- Package scripts: removed the obsolete meeting-room test script.
- README and API comments: removed obsolete Helpdesk/service-desk terminology; confirmed README no longer contains the old term.
- No historical SQL migration or existing room data was deleted or migrated.

## Remaining dormant legacy structures

The following are intentionally not deleted in this pass because their use in legacy persistence and historical migrations needs a dependency/migration audit first:

- Legacy room-reservation types and state shape in shared domain storage.
- Historical room-related SQL migrations and any old fixture/test files not wired into the active runtime.
- The internal `meeting_rooms` tab sentinel, which is hard-denied and absent from default navigation.

These are not exposed as an active GABAH V2 feature. They must not be reactivated by permissions or wildcard grants.

## Verification status

- GitHub source inspection: completed for README, App, DashboardView, HeaderNavbar, Sidebar, roleNavigation, gabahApi, server, and package.json.
- Confirmed no room-reservation references remain in active App, DashboardView, HeaderNavbar, Sidebar, or API client.
- Confirmed backend route handlers and module path classification were removed; retired paths retain explicit 404 denial.
- Confirmed package.json parses after removal of the retired script.
- Not run: npm ci, build, lint, unit/integration tests, Docker, migration upgrade tests, API smoke tests, browser UAT.
- Do not merge until CI and local/runtime acceptance are green.

## Review handoff

- Draft PR: https://github.com/inieki-lab/gabah-v2/pull/41
- Latest reviewed head at worklog update: `403c326b4efacfe24c87033fe70bfef26dc434c1`.
- PR base: `docs/v2-current-status-20261202` at `0de23e7a1941f2622e3c490d2bfc57f010615327`.
- PR is intentionally draft and is not merged to `main`.
