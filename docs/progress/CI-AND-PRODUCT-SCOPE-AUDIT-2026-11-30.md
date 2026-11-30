# GABAH V2 — CI and Product-Scope Audit Worklog

**Date:** 30 November 2026 (Asia/Jakarta)  
**Repository:** `inieki-lab/gabah-v2`  
**Work branch:** `ai/chatgpt/core-ci-doc-alignment-20261130`  
**Branch HEAD at worklog creation:** `52cba8be84653072c0a65941cbf5509788aff6be`  
**Related security branch:** `fix/production-demo-seed-boundary` at `6a8d483747147d099988c7367155c5f1529df1a8`

## Changes made

1. Fixed `scripts/loan-status-contract-verify.mjs`: the return-method boundary no longer searches for retired `static createTicket()`; it uses the next method documentation boundary.
2. Fixed `scripts/loan-borrower-return-verify.mjs`: the route boundary no longer searches for the removed `// Helpdesk Tickets` section; it uses the next Express route declaration.
3. Fixed `scripts/loan-timezone-verify.mjs`: the return-service boundary no longer depends on retired ticket code.
4. Corrected `docs/v2/README.md`: native meeting-room booking is explicitly outside the V2 first release.
5. Corrected `docs/v2/ROADMAP-AND-ACCEPTANCE.md`: meeting-room decommissioning is now an explicit incomplete task rather than implying the active application is already separate.

## CI evidence

- PR #3 prior head `33189314b9a961e55cb30e108253727b13ce9323`, run [#46415213360](https://github.com/inieki-lab/gabah-v2/actions/runs/46415213360): failed at `test:asset-scope-policy`, 111/112 assertions passed. The failing assertion was a brittle literal check across a wrapped UI comment; the fix is present in the PR #4 branch.
- PR #4 previous head `53dd6004242c918fc30df4d8a5c5919a299935e6`, run [#46428048572](https://github.com/inieki-lab/gabah-v2/actions/runs/46428048572): asset-scope checks passed; loan status verifier failed because its boundary still referenced `createTicket()`.
- Security branch previous head `88b4f8f2ddc172d2fcee45cbf8fd2b8b2af211fa`, run [#46433497171](https://github.com/inieki-lab/gabah-v2/actions/runs/46433497171): loan status verifier passed after the first fix; next failure was the borrower-return verifier's stale `// Helpdesk Tickets` boundary.
- Current PR #4 branch head `52cba8be84653072c0a65941cbf5509788aff6be`, run [#46434001361](https://github.com/inieki-lab/gabah-v2/actions/runs/46434001361): in progress when recorded.
- Current security branch head `6a8d483747147d099988c7367155c5f1529df1a8`, run [#46434009588](https://github.com/inieki-lab/gabah-v2/actions/runs/46434009588): in progress when recorded.

No current-head CI result is claimed as green yet. The prior failure logs also contain expected PostgreSQL negative-test errors; those log lines alone are not evidence of a failing test.

## Product-scope discrepancy found

The V2 PRD excludes native meeting-room reservation/documentation workflows, but the active branch still contains:
- `MeetingRoomsView` rendering and room data/actions in `src/App.tsx`;
- `/api/meeting-rooms`, `/api/room-reservations`, `/api/meeting-types`, and `/api/meeting-facilities` routes in `server.ts`;
- an active `meeting_rooms` module seed in migration 042;
- meeting-room regression scripts in `package.json` and CI.

Issue [#6](https://github.com/inieki-lab/gabah-v2/issues/6) tracks decommissioning this V2 surface while preserving historical reservation records and the separate meeting-room application. No room data, tables, or migration history were deleted.

## Repository / branch governance observation

The repository default branch currently reports as `phase1/foundation-sync`; `main` points to the same initial foundation commit (`4e8159b26832`). GitHub compare evidence confirms:
- `fix/runtime-entrypoint-recovery` (PR #2 head `2423bdeb80ba`) is an ancestor of `sync-All-into-foundation` (17 commits ahead, 0 behind), so the runtime recovery is included in the foundation line.
- `fix/core-foundation-no-ticketing` (PR #3 head `33189314b9a9`) descends from the runtime-recovery commit (207 commits ahead, 0 behind).
- PR #3 targets `sync-All-into-foundation`; PR #4 targets PR #3's branch; PR #5 targets PR #4's branch. These are intentionally stacked changes, not independent release-ready branches.
- The initial `main` and `phase1/foundation-sync` refs currently point to the same foundation commit. The repository default is still `phase1/foundation-sync`.

Do not merge or retarget the stack blindly. Preserve the dependency order, verify each exact head, and obtain product-owner approval before moving changes into the production branch.

## Next work

1. Wait for exact-head CI runs #46434001361 and #46434009588; fix the next genuine failing assertion rather than weakening product behavior.
2. Complete a dependency/ancestry review of PRs #2–#5 before any merge.
3. Implement issue #6: disable the meeting-room module and permissions, remove V2 UI/dashboard/client calls, block direct API access in both PostgreSQL and UAT/file-store modes, and replace old room-workflow CI checks with a no-meeting-room boundary test.
4. Continue core verification for dynamic RBAC, asset lifecycle, loan lifecycle, maintenance, vendor/contracts, and module/menu administration.

## Safety

- No merge to `main` or the repository default branch.
- No destructive changes to production data, historical room records, migrations, or the separate meeting-room application.
- No claim of local Docker/browser UAT from this GitHub-only audit.
