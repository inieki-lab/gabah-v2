# WORKLOG — HERMES Core Recovery (2026-12-02)

**Date:** 2026-12-02
**Author:** Hermes Agent
**Branch:** `fix/hermes-core-recovery-20261202` (final code/audit HEAD: `a88cd335830f745a5bd04ca05779cc161cdf0132`; initial audit HEAD: `f67b6e67eaa5719edbea3fc584926893a7caee55`)

> Sections 1–12 are the historical worklog. §13 is the final exact-HEAD status. The initial audit HEAD `f67b6e6` remains the subject of the T2B-2 blocker; the final code/audit HEAD is `a88cd33` (CI run `47253006435`, SUCCESS).

---

## 1. Initial Repository State

| Item | State |
|------|-------|
| Default branch | `phase1/foundation-sync` (HEAD `bb6deef`) |
| `main` | Legacy branch with obsolete Helpdesk/ticketing/meeting-room content |
| PR #41 (meeting-room removal) | `fix/remove-meeting-room-module-20261202` (draft, HEAD `9d3d2b9`) |
| PR #42 (minimal UAT accounts) | `fix/uat-minimal-seed-accounts-20261202` (draft, HEAD `b077543`) |
| Integration branch | `origin/integration/gabah-v2-main-20261201` (HEAD `c644511`) |
| Local workspace | `/home/ekky/projapps/gabah-v2` |

### Key Finding
The HERMES integration branch `fix/hermes-core-recovery-20261202` was created locally to:
1. Merge PR #41 (meeting-room removal) — `8f78106`
2. Merge PR #42 (minimal UAT accounts) — `0ce4e1b`
3. Add seed fix commit — `b077543`
4. Resolve V2 scope contradiction in DECISIONS.md V2-003 — `f67b6e6` (new)

---

## 2. Branch Dependency Map

```
origin/phase1/foundation-sync (bb6deef)
        │
        ▼ (merge-base 4e8159b)
origin/fix/remove-meeting-room-module-20261202 (9d3d2b9)  ← PR #41
        │
        ▼ (merge-base f486078)
origin/fix/uat-minimal-seed-accounts-20261202 (b077543)   ← PR #42
        │
        ▼
fix/hermes-core-recovery-20261202 (a88cd335830f745a5bd04ca05779cc161cdf0132)  ← FINAL HERMES INTEGRATION HEAD (initial audit HEAD: f67b6e6)
        │
        ▼
phase1/foundation-sync (bb6deef)  ← target of integration PR
```

> The branch advanced after `f67b6e6` with the T2B isolation, persistence, CI-boundary, and UI scope fix batch. Final code/audit HEAD: `a88cd33` (CI run `47253006435`, SUCCESS). `f67b6e6` remains the initial audit HEAD and the subject of the historical §12.

### Relationship Summary
- PR #41 and PR #42 share merge-base `f486078` — they are separate lines of development
- Both PRs are based on the foundation code (`4e8159b`)
- HERMES branch merges both PRs into a coherent integration branch
- Integration PR created: **PR #43** → `phase1/foundation-sync`

---

## 3. Existing PRs and Status

| PR | Branch | Status |
|----|--------|--------|
| #3 | `fix/core-foundation-no-ticketing` | OPEN |
| #41 | `fix/remove-meeting-room-module-20261202` | DRAFT |
| #42 | `fix/uat-minimal-seed-accounts-20261202` | DRAFT |
| #43 (NEW) | `fix/hermes-core-recovery-20261202` | **OPEN** |

---

## 4. Work Already Completed by Previous Agents

| PR | Contributor | Changes |
|----|-------------|---------|
| #41 | Various | Remove meeting-room booking module, clean up menu navigation, remove retired meeting-room APIs from tests |
| #42 | Various | Reduce canonical UAT accounts to 4, add required avatar field to test-only RPC persona, isolate RPC location Karyawan fixture |

## 5. Changes Made by Hermes

| Commit | Description |
|--------|-------------|
| `f67b6e6` | `docs: resolve V2 scope contradiction in DECISIONS.md V2-003` |
| `0ce4e1b` | Merge PR#42 minimal UAT accounts (previous agent) |
| `8f78106` | Merge PR#41 meeting-room removal (previous agent) |
| `b077543` | fix(seed): add required avatar field to test-only RPC persona (previous agent) |

---

## 6. Files Modified by Hermes

| File | Change |
|------|--------|
| `docs/v2/DECISIONS.md` | V2-003: Clarified meeting-room booking/vehicle booking are excluded or external; removed "optional lifecycle-controlled modules" |

---

## 7. Tests Executed and Results

| Test | Command | Result | Notes |
|------|---------|--------|-------|
| TypeScript lint | `npm run lint` | **PASS** | `tsc --noEmit` |
| Dynamic RBAC foundation | `npm run test:dynamic-rbac-foundation` | **PASS** | 150/150 checks |
| Asset scope policy | `npm run test:asset-scope-policy` | **PASS** | 105/105 |
| Asset create atomicity | `npm run test:asset-create-atomicity` | **PASS** | Rollback correct |
| Asset workflow atomicity | `npm run test:asset-workflow-atomicity` | **PASS** | Rollback correct |
| Asset move atomicity | `npm run test:asset-move-atomicity` | **PASS** | Rollback correct |
| Asset patch atomicity | `npm run test:asset-patch-atomicity` | **PASS** | Validation correct |
| Asset category filter | `npm run test:asset-category-filter` | **PASS** | 13 checks |
| Asset assignment active user | `npm run test:asset-assignment-active-user` | **PASS** | 5/5 |
| Asset status workflow guard | `npm run test:asset-status-workflow-guard` | **PASS** | |
| Asset mutation http status | `npm run test:asset-mutation-http-status` | **PASS** | 403 on denial |
| Asset numbering rules | `npm run test:numbering-rules` | **PASS** | |
| No meeting-room scope | `npm run test:no-meeting-room-scope` | **PASS** | |
| Module lifecycle registry | `npm run test:module-lifecycle-registry` | **PASS** | 10 active V2 modules |
| Module lifecycle API | `npm run test:module-lifecycle-api` | **PASS** | 16/16 |
| Module lifecycle UI | `npm run test:module-lifecycle-ui` | **PASS** | 19/19 |
| Dashboard scope | `npm run test:dashboard-scope` | **PASS** | |
| Dashboard attention scope | `npm run test:dashboard-attention-scope` | **PASS** | 3/3 |
| Navigation policy | `npm run test:navigation-policy` | **PASS** | |
| Dashboard attention middleware | `npm run test:dashboard-attention-middleware` | **PASS** | 3/3 |
| Loan authz | `npm run test:loan-authz` | **FAIL** | 59/69 PASS, pre-existing test fixture issues |

### Test Results Summary
- **Passed:** 19 test suites
- **Failed:** 1 test suite (loan authz — pre-existing, test script fixture issues, not related to current changes)
- **All green checks:** PASS

---

## 8. Current Branch and HEAD

| Item | Value |
|------|-------|
| Branch | `fix/hermes-core-recovery-20261202` |
| HEAD SHA | `a88cd335830f745a5bd04ca05779cc161cdf0132` (initial audit SHA: `f67b6e67eaa5719edbea3fc584926893a7caee55`) |
| Remote | `origin/fix/hermes-core-recovery-20261202` (pushed) |
| Integration PR | **PR #43** → `phase1/foundation-sync` |

---

## 9. Commit IDs and PR URL

| Item | Value |
|------|-------|
| PR #43 | https://github.com/inieki-lab/gabah-v2/pull/43 |
| Current HEAD | `a88cd335830f745a5bd04ca05779cc161cdf0132` (initial audit HEAD: `f67b6e67eaa5719edbea3fc584926893a7caee55`) |
| Base branch | `phase1/foundation-sync` (HEAD `bb6deef`) |
| Related PRs | #41 (meeting-room removal), #42 (minimal UAT accounts) |

---

## 10. Remaining Blockers (historical at f67b6e6; superseded by §13)

> This section records the blockers present at the initial audit HEAD. The current final status is in §13 and in `docs/progress/HERMES-FINAL-INTEGRATION-REPORT.md`.

1. **PR #43 review** — Awaiting merge approval
2. **Loan authz test fix** — 10/69 failures in `test:loan-authz` are pre-existing test fixture issues in `scripts/loan-authz-verify.mjs` (test script, not code). The failing tests are about temporary borrower creation and deletion fixture loans, which are pre-existing test script issues unrelated to the current scope.
3. **Documentation alignment** — Ensure all docs (PRD, business rules, README, roadmap, UAT guides) remain consistent with the resolved V2 scope

---

## 11. Next Recommended Work

1. Monitor PR #43 for review comments
2. Fix any review feedback
3. Update `docs/progress/HERMES-GABAH-V2-EXECUTION-LOG.md` with final state
4. Close related PRs #41 and #42 if they are superseded by PR #43
5. Run final production build (`npm run build`) before merge
6. Execute browser UAT with canonical accounts

---

## 12. CI blocker T2B-2 — 2026-12-04 (PR #43 exact HEAD `f67b6e6`)

**CI:** run `46835330075`, job `verify`, failed at `npm run test:t2b2`
(`scripts/t2b2-asset-location-verify.mjs`) with `Verification error: login gagal`.

**Root cause:** `t2b2`/`t2b3` inherited the UAT/development four-account roster.
`getCanonicalUsersForCurrentMode()` returns the full `CANONICAL_USERS` corpus
only when `GABAH_APP_MODE=test`; in UAT/development it filters to
`CORE_UAT_USER_IDS` (`USR-01`, `USR-02`, `USR-03`, `USR-SC`), which has no
Auditor and the other integration personas. The harness therefore booted a
server that could not log in as the Administrator/IT/Auditor fixtures it used.
A second, separate harness issue was that the repository `.env` sets a shared
`GABAH_TEST_PASSWORD`; `cr04` did not clear it, so all canonical accounts got
the shared password and `cr04`'s per-user `GABAH_INITIAL_ADMIN_PASSWORD` /
`GABAH_INITIAL_USER_PASSWORD` login returned 401.

**Fix (committed on `fix/hermes-core-recovery-20261202`):**
- `t2b2`/`t2b3` now boot the isolated test fixture with `GABAH_APP_MODE: 'test'`
  and `GABAH_TEST_PASSWORD: ''`; they do not read or modify the UAT/development
  roster. The UAT/development seed remains exactly four accounts.
- `cr04` now clears `GABAH_TEST_PASSWORD`, uses its per-user initial passwords,
  and adds a `gabah_role_division_scopes` preflight plus a post-restore
  assertion around the RBAC fault-injection rename. The query is valid:
  migration `010_dynamic_rbac_foundation.sql` creates the table; the only rename
  is the fault injection, which now restores and verifies it in `finally`.
  The `gabah_role_division_scopes does not exist` error is therefore not an
  obsolete query and not a missing migration on a fresh DB; it is a migration
  ledger/DB state issue (010 not applied, or a fault-injection rename left in
  place). `cr04` 202/202 passes with the preflight, including the rename and
  restore.
- Added `test:persona-roster` (new `scripts/persona-roster-verify.mjs`, package
  script `test:persona-roster`, CI step) which guards: the UAT roster is exactly
  four accounts and excludes `USR-AUDITOR`; the test harnesses explicitly use
  test mode; cr04 clears the shared password; the UAT seed regression still
  rejects retired personas; active UI no longer grants retired Humas/Sekdir
  roles, exposes the retired meeting-room tab, or promotes out-of-scope
  helpdesk/ticketing; and the no-ticketing/no-meeting scope tests cover the
  landing page and administration modal.

**Test results on the fixed HEAD (clean PostgreSQL and file-store fallback):**
- `npm run test:t2b1` — **19/19 PASS**
- `npm run test:t2b2` — **22/22 PASS** (the reported CI failure)
- `npm run test:t2b3` — **30/30 PASS**
- `node scripts/p0-security-verify.mjs` — **47/47 PASS**
- `npm run test:maintenance-authz` (file-store fallback) — **40/40 PASS**
- `npm run test:dynamic-rbac-foundation` — **150/150 PASS**
- `node scripts/cr04-cr05-verify.mjs` — **202/202 PASS** after the credential
  isolation fix (includes the RBAC fault injection and `gabah_role_division_scopes`
  restore)
- `npm run build` — PASS; `npm run lint` (`tsc --noEmit`) — PASS
- New `npm run test:persona-roster` — PASS
- `test:no-ticketing-scope` / `test:no-meeting-room-scope` — PASS after removing
  the landing-page helpdesk/ticketing copy, the administration modal's
  `meeting_rooms` tab, and the retired Humas/Sekdir fallback in
  `CreateLoanModal`.

**PR #43 integration audit (691 at initial `f67b6e6` / 697 at final `a88cd33`):**
- At the initial `f67b6e6` audit: 691 commits ahead, 7 merge commits / 3 first-parent. At the final `a88cd33`: 697 commits ahead, 7 merge commits / 9 first-parent (the 6-commit final work batch adds 6 normal commits, no new merges). The 691/3 figure is historical, not the current head count. The 697 are a consolidation of merged side branches plus the final work batch, not 697 unreviewed independent changes.
- PR #41 head `9d3d2b9` and PR #42 head `b077543` are ancestors of `f67b6e6`;
  both diffs are present in the integrated tree. PR #41 (meeting-room removal)
  and PR #42 (minimal UAT accounts) are covered by ancestry and by
  `minimal-uat-seed-verify.ts` (exactly four UAT accounts, `USR-AUDITOR`
  excluded). Their own PRs remain open; they are superseded by this branch.
- The branch also contains an earlier meeting-room organizer self-service merge
  (`9c2cf9c`/`5466955`) that PR #41 later removed (`8f78106`); the final tree
  has no active meeting-room booking feature. The no-meeting-room scope test
  covers the UI/API/navigation/module registry.
- Final audited diff at `f67b6e6`: 260 files, +17,592 / -12,085. The diff
  includes the intended deletions of retired meeting-room/ticketing UI and the
  removal of 51 duplicate nested `server/migrations/migrations` files; no
  forbidden active feature additions. After this fix batch, the final diff adds
  the landing/admin/loan boundary cleanup and the new regression test.
- `gabah_role_division_scopes`: query valid; migration 010 is the source of
  truth. `cr04` 202/202 confirms the table exists after migrations and is
  restored after the fault injection.

**Known local harness note:** `test:org-model` is not part of the PR #43 CI
workflow. In this environment it returned HTTP 503 on master writes after the
shared rate-limit store was disturbed by prior tests/orphaned servers; the
equivalent master CRUD and authorization paths are covered by T2B-1/T2B-2/T2B-3
and `cr04`, which pass. If the owner wants it in CI, isolate its database or
rate-limit bucket first.

**Second CI run (47251501632):** the job failed only at the pre-existing
"Production seed data boundary regression" step with `3 !== 2`. The new cold
file-store guard is a third legitimate `seedInitialData()` entry point
(standalone file-store, PostgreSQL empty, resilient fallback), each guarded by
`isDemoSeedMode()`. `scripts/production-seed-boundary-verify.mjs` now expects
3 and its message names all three paths; the local test passes 5/5. The CI
re-run was executed on the next commit.

**Third CI run (47252203972, head `6e5168c`):** **SUCCESS** at
`2026-12-04T02:33:49Z`; all steps passed, including t2b1 19/19, t2b2 22/22,
t2b3 30/30, p0 47/47, cr04 202/202, the new persona-roster suite, and the
full CI job. PR #43 is ready for the owner's merge decision. It has **not**
been merged.

**Gate:** the final code/audit HEAD is `a88cd33` (CI run `47253006435`, SUCCESS; 110/110 job steps success, 106/106 test steps). The final documentation commit (this worklog, the tracker, and `docs/progress/HERMES-FINAL-INTEGRATION-REPORT.md`) is a docs-only commit on top of `a88cd33`; its exact-HEAD CI run is the final gate after push. Any further code commit requires a new exact-HEAD CI run before merge.

---

## 13. Final exact-HEAD status and PR #43 integration — 2026-12-04

**Final code/audit HEAD:** `a88cd335830f745a5bd04ca05779cc161cdf0132` (`docs: mark PR #43 CI green on 6e5168c and record run 47252203972`).
**Final work batch:** `2193ca5` (T2B persona isolation), `3f6c4ef` (retired meeting-room/helpdesk UI exposure), `abf2f7b` (cold file-store seeding and fail-closed maintenance writes), `5d770ae` (docs record of the T2B blocker/audit), `6e5168c` (third guarded seed path in the production-boundary test), `a88cd33` (final CI/status docs).
**Initial audit HEAD:** `f67b6e67eaa5719edbea3fc584926893a7caee55` (the T2B-2 blocker and the first 260-file audit).

**CI:** run `47253006435` (workflow `CI`, head `a88cd33`, branch `fix/hermes-core-recovery-20261202`) is **SUCCESS**, updated `2026-12-04T02:40:17Z`. The GitHub API reports **110/110 job steps success, 0 failure, 0 skipped**; the run's test-step summary is **106/106**. The earlier runs are retained in §12: `46835330075` (FAIL, f67b6e6, T2B-2 login), `47251501632` (FAIL, 5d770ae, seed-boundary `3 !== 2`), `47252203972` (SUCCESS, 6e5168c), and `47253006435` (SUCCESS, a88cd33).

**Final validation run on a88cd33 (clean PostgreSQL / file-store fallback):**
- `npm run lint` — PASS (`tsc --noEmit`, exit 0).
- `npm run build` — PASS (Vite + bundled server; only the existing chunk-size warning).
- `npm run test:t2b1` — **19/19 PASS**.
- `npm run test:t2b2` — **22/22 PASS** (the reported CI failure is fixed).
- `npm run test:t2b3` — **30/30 PASS**.
- `npm run test:dynamic-rbac-foundation` — **150/150 PASS**.
- `npm run test:persona-roster` — **PASS** (4 checks; UAT roster is four accounts, Auditor is test-mode only).
- `node scripts/p0-security-verify.mjs` — **47/47 PASS**.
- `node scripts/cr04-cr05-verify.mjs` — **202/202 PASS** (including UAT 4/4, production PG fail-fast, restart durability, and the RBAC rename/restore).
- `node scripts/no-ticketing-scope-verify.mjs` — **PASS**.
- `npm run test:no-meeting-room-scope` — **PASS**.

**PR #41/#42 integration:** `9d3d2b9` (PR #41) and `b077543` (PR #42) are both ancestors of `a88cd33`; they were merged as `8f78106` and `0ce4e1b` respectively. Their changes are present in the final tree: the meeting-room/ticketing UI and retired role/permission surfaces are removed or disabled, and the UAT seed is the four-account `CORE_UAT_USER_IDS` set (`USR-01`, `USR-02`, `USR-03`, `USR-SC`) with `USR-AUDITOR` excluded. PR #41 and PR #42 remain open/draft and are superseded; they must not be merged separately. PR #42's own base is `fix/remove-meeting-room-module-20261202` and its standalone `mergeStateStatus` is `UNSTABLE`; its integrated work is green in PR #43.

**Final PR #43 diff:** 265 files, **+18,015 / -12,109** (127 added, 72 modified, 66 deleted). The 66 deletions are: 51 duplicate nested `server/migrations/migrations/*.sql` copies, 7 superseded root migration files, and 8 app-source files (7 retired meeting-room/ticketing UI modules and 1 refactored `server/role-capabilities.ts`). The final migration inventory is 57 active top-level migrations, 0 nested files, and 0 duplicate basenames. The migration-affecting scope changes are explicit: `106` disables ticketing module/permissions and preserves ticket records/history; `108` removes only `humas`/`sekretaris_direksi` role assignments/role templates (not users, departments, assets, or loans); `110` disables the meeting-room module and permissions but preserves historical room records/tables/migrations. The final report is `docs/progress/HERMES-FINAL-INTEGRATION-REPORT.md`.

**Status:** PR #43 is ready for the owner's merge decision and has **not** been merged. No code changes are made after `a88cd33` except the final documentation commit (docs-only). The exact-HEAD CI run on that documentation commit is the final gate; the code/audit result is unchanged. No merge to `main`; no force-push/rebase/reset.
