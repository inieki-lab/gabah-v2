# Worklog — Exclude Meeting-Room Booking from GABAH V2

**Date:** 2 December 2026  
**Repository:** `inieki-lab/gabah-v2`  
**Branch:** `fix/remove-meeting-room-module-20261202`  
**Base:** `docs/v2-current-status-20261202`  
**Status:** Product scope and active UI/API paths corrected on this branch. Draft PR #41 is open against `docs/v2-current-status-20261202`. CI now runs on the PR. The first CI attempts exposed a pre-existing high-severity `ws` dependency advisory and then a typecheck regression from accidentally removing Dynamic RBAC API client methods; `ws` was upgraded to 8.23.0 and the RBAC methods were restored. A fresh CI run for the corrected head is queued/in progress. The branch is not declared green.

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
- Domain layer: removed all meeting-room domain methods and rollback snapshot helpers from `server/services.ts`; removed frontend room helpers from `gabahService.ts` and room-only contracts from `src/types.ts`. Historical DB storage definitions remain untouched.
- App shell: removed room reservation state, refresh/reset handling, header/sidebar props, and dashboard props.
- Header: removed room reservation notification queues and navigation actions; notifications now count pending asset loans only. Removed the obsolete room-only icon and permission dependencies.
- Sidebar: removed room-specific capability calculations and props.
- API client: removed meeting-room, reservation, meeting-type, and facility methods/imports.
- Backend: removed legacy room route handlers, module path classification, room-domain service methods, rollback snapshot helper, permission helper, and frontend room helper/types. An explicit 404 guard remains ahead of legacy paths so retired URLs cannot become available accidentally.
- User deletion flow: removed automatic cancellation of room reservations.
- Package scripts and CI: removed the old room-feature tests and replaced them with `test:no-meeting-room-scope`, a negative-scope regression check. Removed the obsolete room UI view, three room reservation/master modals, and four room-specific feature test scripts.
- Security: upgraded the transitive production dependency `ws` from 8.22.0 to patched 8.23.0 after CI's production vulnerability gate identified the high-severity memory-exhaustion advisory.
- Typecheck correction: restored all Dynamic RBAC administration methods in `gabahApi.ts` after CI caught that the initial API cleanup had removed methods located after the legacy room API block.
- README and API comments: removed obsolete Helpdesk/service-desk terminology; confirmed README no longer contains the old term.
- Fresh file-store seeds no longer create room/facility/type/reservation fixtures; the room reference in the seeded knowledge article was removed.
- Added migration `110_disable_meeting_room_module.sql`: deactivates the `meeting_rooms` module and all room-related permissions while preserving historical role assignments, room records, and old migration files. Module registry listing, audit, and status APIs now permanently reject/hide `meeting_rooms`; the lifecycle UI filters it out so Superadmin cannot reactivate it.
- No historical SQL migration or existing room data was deleted or migrated.

## Remaining dormant legacy structures

The following are intentionally not deleted in this pass because their use in legacy persistence and historical migrations needs a dependency/migration audit first:

- Legacy room-reservation persistence shape and server-side record types in `server/db.ts`, plus historical SQL migrations. They remain only to preserve/recognize historical data; no room domain service methods, UI types, helpers, or API client methods remain.
- Historical room-related SQL migrations and any old fixture/test files not wired into the active runtime.
- The internal `meeting_rooms` tab sentinel, which is hard-denied and absent from default navigation.

These are not exposed as an active GABAH V2 feature. They must not be reactivated by permissions or wildcard grants.

## Verification status

- GitHub source inspection: completed for README, App, DashboardView, HeaderNavbar, Sidebar, roleNavigation, gabahApi, server, and package.json.
- Confirmed no room-reservation references remain in active App, DashboardView, HeaderNavbar, Sidebar, or API client.
- Confirmed the retired room view/modals and feature-specific test scripts are deleted; CI now checks their absence.
- Confirmed backend route handlers and module path classification were removed; retired paths retain explicit 404 denial.
- Confirmed package.json parses after removal of the retired script.
- `npm ci`: passed in GitHub Actions.
- Production dependency vulnerability gate: passed after upgrading `ws` to 8.23.0.
- Typecheck (lint): earlier CI runs exposed missing non-room API client methods because the first cleanup cut too far into `gabahApi.ts`. The file was rebuilt from the branch base with only room API methods removed; maintenance, vendor, knowledge, audit, and Dynamic RBAC client methods are preserved. Latest CI after the full domain cleanup is still pending.
- Not yet verified on the corrected head: typecheck, full build, unit/integration tests, Docker runtime smoke, migration upgrade tests, API smoke tests, browser UAT.
- Do not merge until CI and local/runtime acceptance are green.

## Review handoff

- Draft PR: https://github.com/inieki-lab/gabah-v2/pull/41
- Latest reviewed head at worklog update: `403c326b4efacfe24c87033fe70bfef26dc434c1`.
- PR base: `docs/v2-current-status-20261202` at `0de23e7a1941f2622e3c490d2bfc57f010615327`.
- PR is intentionally draft and is not merged to `main`.

## CI evidence

- Earlier failing CI run: https://github.com/inieki-lab/gabah-v2/actions/runs/46761427708 — dependency audit passed; typecheck found missing Dynamic RBAC client methods. Those methods were restored in commit `734ea5bd1b4f7263625cdcbe43f6543ec1153ceb`.
- Latest corrected-head run is queued/in progress; check PR #41 before considering this work green.

- The latest source cleanup also removes the server room-domain service methods and frontend room types/helpers. The next CI run must validate this final removal plus the negative-scope test.

## Database and module lifecycle enforcement

- `server/migrations/110_disable_meeting_room_module.sql` disables the global module and room permission catalogue; it does not delete existing reservations or rewrite historical migrations.
- `server/db.ts` keeps empty legacy persistence collections but no longer seeds sample rooms, facilities, meeting types, or reservations into fresh file-store state.
- The module registry API omits `meeting_rooms`; status/audit endpoints reject attempts to access or reactivate it; the lifecycle panel hides it.
- CI regression `test:no-meeting-room-scope` now checks the UI, API client, domain services, frontend types, seed data, migration, module registry, and retired source files.

## Dynamic role and location consistency follow-up

- Bulk user import now accepts only the primary account profiles (`Admin GABAH`, `Karyawan`, with `Superadmin` as a normalized compatibility alias). `Supply Chain`, `SC`, and `PIBC` cannot be imported as profile roles.
- Bulk import no longer infers office location from a role string or accepts SC/PIBC as division values. The office location must be supplied explicitly through `office_location_id`.
- Imported profile labels are normalized to the primary profile; stale labels such as `Karyawan — Lokasi RPC/PIBC` are no longer generated or preserved by bulk import.
- User edit and CSV preview no longer offer legacy Supply Chain/SC/PIBC role aliases or SC/PIBC division/unit assignments. Organizational master unit creation no longer offers SC/PIBC as division codes.
- Added regression assertions to the primary-role policy suite. This is an additional correction discovered during the same core-scope audit, not a change to the meeting-room product boundary.

- Asset category, numbering-rule, and numbering-preview owner selectors now load active owner domains from the organization master and exclude legacy SC/PIBC location codes. Labels were corrected to `Owner Domain`; historical owner references remain untouched.

## Regression suite reconciliation

- CI exposed legacy assertions that still expected room queues/permissions in dashboard, header, asset-scope, employee-normalization, Dynamic RBAC, and asset ID verification scripts. Those obsolete expectations have been removed or replaced with explicit negative-scope assertions.
- `test:asset-status-workflow-guard` no longer expects UUID generation for retired room reservation/type/facility records; UUID assertions remain for active asset, loan, log, and notification records.
- `test:dashboard-scope` now verifies that dashboard source contains no retired room workflow references. `test:dashboard-owner-summary` applies the same boundary to dashboard and header.
- CI run `46765362270` reached 105/105 checks in asset-scope and then exposed the next stale dashboard assertion; CI run `46765667402` confirmed dashboard-owner-summary passes after its update and reached the next stale dashboard-scope assertion. The latest head has these corrections; final CI is still pending.

## PostgreSQL integration correction

- Fresh PostgreSQL integration exposed an outdated lifecycle test that still expected 11 modules and used `meeting_rooms` as the sample module for enable/disable checks. That test contradicted the new product boundary.
- Updated the active V2 registry expectation to 10 modules; it now asserts `meeting_rooms` is inactive, room permissions are inactive, and the historical `room_reservations` table remains present.
- Generic module lifecycle integration now exercises the `knowledge` module (authorization, boolean validation, reason validation, disable enforcement, audit immutability, and reactivation). Separate assertions verify room API/module/audit endpoints stay unavailable and cannot be reactivated.
- Updated the static module registry contract to the 10-module V2 baseline. The PostgreSQL run that exposed the stale test reached 181/190 assertions before stopping on those 9 obsolete module-lifecycle expectations; the corrected integration test is queued for re-verification.

- The PostgreSQL integration now passes its 194/194 CR-04/CR-05 assertions and the revised module lifecycle checks. The next P0 live-security suite exposed one final legacy CR-06 room PATCH test; that test was removed because the room API is deliberately 404 and the negative-scope test already verifies all retired room API families.

- The CI bulk-import contract test still expected old SC/PIBC/Supply Chain role aliases to be converted into locations. Replaced that obsolete expectation with the approved rule: only Karyawan/Admin GABAH profiles are accepted; PIBC/RPC are supplied explicitly in `office_location_id`, and IT/PIBC/Supply Chain are rejected as primary role aliases. The test now checks both explicit location assignment and rejection of location/function role aliases.

- CI also caught a stale no-ticketing static contract that expected the module registry to filter only `tickets`. Updated it to assert both `tickets` and `meeting_rooms` are excluded and both lifecycle APIs fail closed.

- CI found one more obsolete UI regression assertion requiring logout to clear `meetingRooms`/`roomReservations` state. Those state stores no longer exist in V2; removed the stale assertions while preserving all active role-scoped reset checks.

- CI found a mixed-purpose loan datetime contract test that still loaded `MeetingRoomsView.tsx` and asserted room table layout. Removed those unrelated room assertions; loan datetime-local, timezone, collision, and loanability checks remain intact.

- CI found that the live sidebar connectivity script still treated `/api/meeting-rooms` and `/api/room-reservations` as active menus. Removed both from the active-menu matrix; the dedicated meeting-room exclusion regression continues to assert the 404 boundary.

## Final verification checkpoint

- Final successful CI HEAD: `08402e9eaedbd5e1032cdec4a6c54450322bf7a3`.
- CI passed typecheck, production build, Docker image/runtime smoke, P0 live security, PostgreSQL CR-04/CR-05 integration (194/194), dynamic RBAC, module lifecycle, asset/loan/contract/notification tests, and no-ticketing/no-meeting-room scope checks.
- Draft PR #41 remains open and unmerged for owner review: https://github.com/inieki-lab/gabah-v2/pull/41.
