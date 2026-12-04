# GABAH Master Completion Tracker

> **HISTORICAL SNAPSHOT — 27 November 2026.** This tracker reflects the mainline state and evidence recorded on that date. It is not a live status dashboard; re-fetch current `main`, open PRs, exact-head CI, and UAT before relying on any item as current.

Updated: 2026-11-27
Integration branch: `main`

> **Current HERMES status:** the PR #43 section below is the current 2026-12-04 final audit at HEAD `a88cd335830f745a5bd04ca05779cc161cdf0132` (CI run `47253006435`, SUCCESS). The "Recently merged to main" section is a historical legacy-repo snapshot and is not evidence for PR #43. The authoritative final report is `docs/progress/HERMES-FINAL-INTEGRATION-REPORT.md`.

## HERMES Core Recovery — 2026-12-02

### PR #43 — Complete HERMES core recovery (meeting-room exclusion, Dynamic RBAC, asset core)
- Branch: `fix/hermes-core-recovery-20261202` (final code/audit HEAD: `a88cd335830f745a5bd04ca05779cc161cdf0132`; initial audit HEAD: `f67b6e67eaa5719edbea3fc584926893a7caee55`)
- Integration PR: https://github.com/inieki-lab/gabah-v2/pull/43
- Merge target: `phase1/foundation-sync`
- Scope:
  - Resolve V2 scope contradiction in `docs/v2/DECISIONS.md` V2-003 (meeting-room booking/vehicle booking excluded or external)
  - Merge PR #41 (meeting-room removal) and PR #42 (minimal UAT accounts) into a coherent integration branch
  - Remove dead code with hardcoded role checks (`server/role-capabilities.ts`)
  - Verify all quality gates: lint, TypeScript, asset atomicity, RBAC foundation, meeting-room scope, module lifecycle
- Verification at audit HEAD `f67b6e6` (clean PostgreSQL): t2b1 19/19, t2b2 22/22, t2b3 30/30, p0 47/47, dynamic RBAC 150/150, maintenance-authz 40/40 (file-store), build/lint PASS. CI run `46835330075` failed only at `test:t2b2` (`login gagal`) because the harness inherited the four-account UAT/development roster instead of the isolated test corpus; `t2b2`/`t2b3` now force `GABAH_APP_MODE=test` and clear the shared `GABAH_TEST_PASSWORD`, and a new `test:persona-roster` regression guards the roster/UI boundaries. CI run `47251501632` then failed only at the production-seed-boundary assertion because the new cold-file-store guard is a third guarded `seedInitialData()` path (standalone, PostgreSQL empty, resilient fallback); the test now expects 3 and passes locally. CI run `47252203972` SUCCESS at `6e5168c` (`2026-12-04T02:33:49Z`). `cr04` 202/202 after clearing the shared test password; the `gabah_role_division_scopes` query is valid (migration 010), and the fault-injection rename is now preflighted and restore-asserted. See `docs/progress/WORKLOG-2026-12-02-HERMES-CORE-RECOVERY.md` §12. Final CI run `47253006435` at `a88cd33` is **SUCCESS** (110/110 job steps, 106/106 test steps); the final work batch is `2193ca5`, `3f6c4ef`, `abf2f7b`, `5d770ae`, `6e5168c`, `a88cd33`. The authoritative final report is `docs/progress/HERMES-FINAL-INTEGRATION-REPORT.md`.
- PR #43 audit: at the initial `f67b6e6` audit, 691 commits ahead (7 merge commits / 3 first-parent); at the final `a88cd33`, 697 commits ahead (7 merge commits / 9 first-parent; the 6-commit final work batch adds 6 normal commits, no new merges). PR #41 head `9d3d2b9` and PR #42 head `b077543` are ancestors and their changes are integrated via merge commits `8f78106`/`0ce4e1b` (PR #42's four-account UAT seed is asserted by `minimal-uat-seed-verify.ts`). The earlier room-organizer merge was later removed by PR #41; the final tree has no active meeting-room feature. Final audited diff at `a88cd33`: 265 files, **+18,015 / -12,109** (127 added, 72 modified, 66 deleted); the initial `f67b6e6` audit was 260 files, +17,592/-12,085. The 66 deletions are 51 duplicate nested migration copies, 7 superseded root migrations, 7 retired UI modules, and 1 refactored `role-capabilities.ts`. Final migration inventory: 57 active top-level migrations, 0 nested files, 0 duplicate basenames. Scope migrations 106/108/110 are explicit and preserve historical records/data per their comments.
- Status: **FINAL — CI GREEN ON `a88cd33` (run `47253006435`; 110/110 job steps, 106/106 test steps)**; PR #43 is ready for the owner's merge decision and has **not** been merged. PR #41/#42 remain open/draft and are superseded; do not merge them separately.

### PR #41 — Remove meeting-room booking from GABAH V2
- Branch: `fix/remove-meeting-room-module-20261202` (draft)
- Status: **DRAFT** — merged into HERMES integration branch (PR #43) as `8f78106`

### PR #42 — Minimize UAT accounts and isolate test personas
- Branch: `fix/uat-minimal-seed-accounts-20261202` (draft)
- Status: **DRAFT** — merged into HERMES integration branch (PR #43) as `0ce4e1b`

---

## Recently merged to main

### PR #341 — Vendor and Knowledge Base Dynamic RBAC
- Merge commit: `20c6e82e9e69f1d8f8fef713a047588bf1dc6bd7`
- Exact-head CI: PASS, run [45909210166](https://github.com/inieki-lab/gabah-gas/actions/runs/45909210166).
- Vendor create/update and Knowledge Base create/update use Dynamic RBAC permissions in PostgreSQL mode.
- Vendor owner scopes are checked for both existing and requested owner.
- Development file-store retains only its bounded legacy allowlist; production startup fails if PostgreSQL is unavailable.

### PR #344 — Asset owner authority and multi-asset loan preflight
- Merge commit: `040d30288fc4c912294c379a83c680f6ac540f1f`
- Exact-head CI: PASS, run [45910357029](https://github.com/inieki-lab/gabah-gas/actions/runs/45910357029).
- New asset owner is taken from resolved category taxonomy; caller input is not copied directly to the final owner.
- Shared categories retain supported resolver hints, while final ownership remains taxonomy-derived.
- Multi-asset loan requests preflight every asset before the first loan, notification, audit entry, or sequence allocation.
- Existing route-level rollback remains as a second safeguard.
- Runtime loan authorization and asset managing-unit regressions passed.

## Known limitations and outstanding work

1. **Loan concurrency across multiple app instances:** the preflight prevents partial mutations within one application process, and the full CI loan suites are green on `a88cd33` (the earlier 10/69 fixture failures were resolved in the final work batch). PostgreSQL transaction-level locking/constraint behavior for simultaneous overlapping loan requests across multiple app instances still needs a dedicated integration test if the production deployment is multi-instance.
2. **User and role administration:** continue endpoint audit for profile updates, bulk import, role assignments, and session revocation.
3. **Role-by-role UAT:** automated persona-roster/cr04 tests cover the four UAT accounts and the test-only Auditor read-only surface; manual browser testing for Superadmin, IT, GA, Auditor, and ordinary staff remains pending after the owner merge decision.
4. **Numbering standard:** server-managed numbering rules and sequence CRUD are present. Do not impose a final corporate number format until the company standard is confirmed.
5. **Production deployment:** no production data changes or deployment have been performed.
6. **HERMES core recovery (PR #43):** FINAL — CI green on `a88cd33` (run `47253006435`); awaiting the owner's merge decision into `phase1/foundation-sync`. Not merged. The final report is `docs/progress/HERMES-FINAL-INTEGRATION-REPORT.md`.

## Verification baseline

- TypeScript/lint: PASS on PR #43 (Hermes core recovery) and PR #344 exact-head runs.
- Production build: PASS on PR #44.
- Docker image build and runtime smoke (Node 22 + PostgreSQL 17): PASS on PR #44.
- PostgreSQL fresh-database/persistence integration: PASS on PR #44.
- Loan authorization and state-transition runtime suite: PASS on PR #44.
- Asset managing-unit regression: PASS on PR #44.
- Manual local UAT by the user: pending.

## Next actions

- Owner review of the final diff/migration inventory and merge decision for PR #43 into `phase1/foundation-sync` (merge not performed by Hermes)
- Close PR #41/#42 as superseded after the owner's decision
- Run the exact-HEAD CI on the final documentation commit (docs-only) and record the final run/result
- Execute browser UAT on the merged target with the canonical accounts and the four UAT accounts
