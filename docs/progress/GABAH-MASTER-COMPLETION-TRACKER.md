# GABAH Master Completion Tracker

> **HISTORICAL SNAPSHOT — 27 November 2026.** This tracker reflects the mainline state and evidence recorded on that date. It is not a live status dashboard; re-fetch current `main`, open PRs, exact-head CI, and UAT before relying on any item as current.

Updated: 2026-11-27
Integration branch: `main`

## HERMES Core Recovery — 2026-12-02

### PR #43 — Complete HERMES core recovery (meeting-room exclusion, Dynamic RBAC, asset core)
- Branch: `fix/hermes-core-recovery-20261202` (HEAD: `f67b6e6`)
- Integration PR: https://github.com/inieki-lab/gabah-v2/pull/43
- Merge target: `phase1/foundation-sync`
- Scope:
  - Resolve V2 scope contradiction in `docs/v2/DECISIONS.md` V2-003 (meeting-room booking/vehicle booking excluded or external)
  - Merge PR #41 (meeting-room removal) and PR #42 (minimal UAT accounts) into a coherent integration branch
  - Remove dead code with hardcoded role checks (`server/role-capabilities.ts`)
  - Verify all quality gates: lint, TypeScript, asset atomicity, RBAC foundation, meeting-room scope, module lifecycle
- Verification at audit HEAD `f67b6e6` (clean PostgreSQL): t2b1 19/19, t2b2 22/22, t2b3 30/30, p0 47/47, dynamic RBAC 150/150, maintenance-authz 40/40 (file-store), build/lint PASS. CI run `46835330075` failed only at `test:t2b2` (`login gagal`) because the harness inherited the four-account UAT/development roster instead of the isolated test corpus; `t2b2`/`t2b3` now force `GABAH_APP_MODE=test` and clear the shared `GABAH_TEST_PASSWORD`, and a new `test:persona-roster` regression guards the roster/UI boundaries. CI run `47251501632` then failed only at the production-seed-boundary assertion because the new cold-file-store guard is a third guarded `seedInitialData()` path (standalone, PostgreSQL empty, resilient fallback); the test now expects 3 and passes locally. CI run `47252203972` SUCCESS at `6e5168c` (`2026-12-04T02:33:49Z`). `cr04` 202/202 after clearing the shared test password; the `gabah_role_division_scopes` query is valid (migration 010), and the fault-injection rename is now preflighted and restore-asserted. See `docs/progress/WORKLOG-2026-12-02-HERMES-CORE-RECOVERY.md` §12.
- PR #43 audit: 691 commits = 7 merge commits / 3 first-parent; PR #41 head `9d3d2b9` and PR #42 head `b077543` are ancestors and their changes are integrated (PR #42's four-account UAT seed is asserted by `minimal-uat-seed-verify.ts`). The earlier room-organizer merge was later removed by PR #41; the final tree has no active meeting-room feature. Final audited diff: 260 files, +17,592/-12,085, with intentional forbidden-path deletions and 51 duplicate nested migrations removed.
- Status: **FIXES COMMITTED — CI GREEN ON 6e5168c (run 47252203972)**; PR #43 is ready for the owner's merge decision and has **not** been merged. PR #41/#42 remain open but are superseded by this branch.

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

1. **Loan concurrency across multiple app instances:** the preflight prevents partial mutations within one application process. PostgreSQL transaction-level locking/constraint behavior for simultaneous overlapping loan requests still needs a dedicated integration test (10/69 failures in `test:loan-authz` are pre-existing test fixture issues, unrelated to current scope).
2. **User and role administration:** continue endpoint audit for profile updates, bulk import, role assignments, and session revocation.
3. **Role-by-role UAT:** manual browser testing for Superadmin, IT, GA, Auditor, and ordinary staff remains pending.
4. **Numbering standard:** server-managed numbering rules and sequence CRUD are present. Do not impose a final corporate number format until the company standard is confirmed.
5. **Production deployment:** no production data changes or deployment have been performed.
6. **HERMES core recovery (PR #43):** Open — awaiting review and merge into `phase1/foundation-sync`.

## Verification baseline

- TypeScript/lint: PASS on PR #43 (Hermes core recovery) and PR #344 exact-head runs.
- Production build: PASS on PR #44.
- Docker image build and runtime smoke (Node 22 + PostgreSQL 17): PASS on PR #44.
- PostgreSQL fresh-database/persistence integration: PASS on PR #44.
- Loan authorization and state-transition runtime suite: PASS on PR #44.
- Asset managing-unit regression: PASS on PR #44.
- Manual local UAT by the user: pending.

## Next actions

- Monitor PR #43 for review comments and merge
- Fix any review feedback
- Update `docs/progress/HERMES-GABAH-V2-EXECUTION-LOG.md` with final state
- Close related PRs #41 and #42 if they are superseded by PR #43
- Run final production build before merge
- Execute browser UAT with canonical accounts
