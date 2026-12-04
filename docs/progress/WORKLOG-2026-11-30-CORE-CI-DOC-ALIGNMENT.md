# Core CI and Documentation Alignment — 30 November 2026

## Branch and scope

- Task branch: `ai/chatgpt/core-ci-doc-alignment-20261130`
- Base: `fix/core-foundation-no-ticketing`
- Base HEAD inspected: `33189314b9a961e55cb30e108253727b13ce9323`
- Scope: repair one false-negative regression assertion and remove contradictory agent/governance instructions that still described IT Helpdesk as core.

## Evidence and changes

1. GitHub Actions CI run #170 on base HEAD `33189314b9a961e55cb30e108253727b13ce9323` failed at `npm run test:asset-scope-policy`.
2. The failing check was `User import preview passes legacy values to server-side preservation checks only`. Source inspection confirmed the UI comment and allowlists were correct, but a literal substring assertion expected a sentence across a line break. The assertion now accepts the whitespace/newline between the words; no product behavior or authorization rule was changed.
3. `AGENTS.md` now explicitly excludes Helpdesk/ticketing/ticket queues/ticket SLAs from V2 and keeps maintenance separate.
4. `docs/GABAH-DOCUMENTATION-CONTROL.md` now states the same approved product boundary.
5. `docs/ops/BRANCH-AND-AI-COLLABORATION.md` now identifies the V2 repository and removes stale branch/PR snapshots as operational instructions.

## Verification

- CI #170, exact base HEAD: **FAIL** at asset-scope policy script; **111/112 assertions passed** in that script. Earlier steps in the job passed, including dependency gates, typecheck, RBAC foundation, and module scope checks. Remaining steps were skipped after failure.
- Root cause: brittle test string matching across a source comment line break; not an application runtime failure.
- Local execution of the modified test: **NOT RUN** in this environment.
- CI #172 on the first task-branch head failed at the same assertion because the source comment includes `//` continuation markers between lines. The verifier was tightened to allow the comment continuation; latest branch head is `0ee7f8ef2230dd7eb834a4f74dc3f33578693a67`. A new exact-head CI run has not yet been observed.
- Browser/persona UAT, fresh PostgreSQL migration run, and full production-readiness gates: **NOT VERIFIED**.

- A full source scan of all 11 active UI files in the no-ticketing verifier found and removed the remaining asset-history and global-search ticket wording; the same scan now returns zero matches.

## Data and migration impact

- No runtime application code, schema, migration history, or operational data changed.
- No destructive operations.
- The only script change relaxes whitespace matching in a source-inspection assertion; it does not weaken the behavior being asserted.

## Next actions

1. Run exact-head CI for this branch and confirm the corrected asset-scope assertion passes.
2. Continue through remaining CI checks; fix actual failures only after inspecting source and logs.
3. Keep PR #3 draft until exact-head CI, clean/upgrade PostgreSQL verification, and persona UAT are evidenced.


CI #184 confirmed the HeaderNavbar ticket wording was gone, then found one more stale tooltip in `ReportsView.tsx` claiming tickets were attributed through assets. The tooltip now describes only the asset-owner division filter. Exact-head CI after this copy cleanup is pending.


## Parallel audit follow-up — 1 December 2026

### Repository state inspected
- Official repository: `inieki-lab/gabah-v2`.
- Repository default branch is currently `phase1/foundation-sync`, not `main`; keep this as an explicit repository-administration follow-up.
- Current `main` HEAD observed: `6498199c902deacb2c030154ca7c162079e5e4f5`.
- Core foundation branch HEAD observed: `33189314b9a961e55cb30e108253727b13ce9323`.
- Dynamic RBAC/role-retirement PR #4 head observed: `21c9c6104156e0a7ca971cc8a071dcc771635e26`.
- Production-seed boundary PR #5 head observed: `97191c9a82bf0aa733d9f12f6e9a33cc8de84d52`.

### Blockers found
1. PR #4 latest inspected CI run #252 failed at **Loan authorization and state transitions**. The runtime verifier terminated during setup with `Verification error: Missing sessions — cannot continue.` Its setup requires admin, IT, GA, and a canonical Karyawan borrower session. The failure needs a deterministic fixture/seed correction and a new exact-head CI run.
2. PR #4 still preserves meeting-room booking as an optional lifecycle-controlled module. Its branch tree still contains `MeetingRoomsView.tsx`, room-reservation modals, reservation migrations, and a meeting-room verification script. This contradicts the approved V2 boundary: **no ticketing/helpdesk and no meeting-room booking**. Vehicle borrowing remains in scope. Remove active room-booking routes/UI/seeds/tests/docs; retain immutable historical migrations only where required for safe upgrades, with a documented retirement migration.
3. The branch tree still contains historical ticket-related migrations 036, 044, and 047 alongside the no-ticketing verifier and retirement migration 106. These are migration history, not proof that active ticketing remains; verify active route/service/UI/module registry and production DB state separately. Do not rewrite historical migrations.
4. PR #5 currently reports `mergeable=false` and `mergeable_state=dirty`; it needs to be rebased onto the corrected, current core branch and rechecked before merge.
5. Repository default branch still points at `phase1/foundation-sync` rather than `main`. Correct repository settings only after confirming the intended foundation is safely represented in `main`; do not silently change it during this code audit.

### Actions taken
- Added an evidence-based review comment to PR #4 identifying the failed loan setup, the room-booking scope contradiction, and the dynamic-only Humas/Sekretariat Direksi rule.
- Added a review comment to PR #5 requiring conflict resolution/rebase and exact-head production-mode PostgreSQL verification.
- No PR was merged and no production data was touched.

### Verification status
- CI #252: **FAIL** — loan authorization/state-transition verifier stopped because expected test sessions were missing.
- All preceding CI steps in run #252 passed, including typecheck, production build/image smoke, PostgreSQL fresh-database integration, user/role normalization checks, no-ticketing product-boundary check, and effective-permission UI regression.
- Meeting-room exclusion is **NOT IMPLEMENTED** on the inspected PR #4 head.
- PR #5 is **NOT MERGEABLE** at the inspected snapshot.
- Browser UAT and a complete exact-head green CI run: **PENDING**.

### Next parallel work
1. Fix deterministic canonical loan test-user provisioning and rerun loan authorization, mutation atomicity, borrower return, and full CI.
2. Remove meeting-room booking from active V2 runtime and tests while retaining safe migration history.
3. Rebase production-seed boundary work after the core branch is stable; rerun clean production PostgreSQL boot and upgrade checks.
4. Continue full Dynamic RBAC audit: no role-name/department/title authorization fallbacks; all menus and modules permission/lifecycle-driven.
5. Reconcile documentation against the actual active runtime and remove obsolete role catalogues, ticket/helpdesk, and room-booking guidance.


## Scope correction and parallel CI fixes — 1 December 2026

### Important product-scope correction
A prior audit note incorrectly classified meeting-room booking as excluded. Rechecking the approved GABAH requirements confirms that **meeting-room booking is allowed as an optional module**, controlled by module lifecycle and Dynamic RBAC. The explicit V2 exclusion is **ticketing/helpdesk only**. Vehicle borrowing remains in scope. Humas and Sekretariat Direksi are ordinary users/functions with dynamically granted permissions, not hardcoded built-in roles.
- PR #28, which proposed retiring meeting-room booking based on the incorrect assumption, was closed without merge. Migration 109 must not be applied.
- PR #26's room organizer/check-in work may proceed if its authorization is entirely permission-driven and CI passes; no hardcoded Humas/Sekdir role checks are acceptable.

### Additional exact-head CI findings and fixes
1. Core branch CI run #332 (head `7e9b66d824ae6588e3c9f4d9a51079356f953c0b`) passed the asset-scope policy after correcting an obsolete verifier pattern, then failed Dynamic RBAC foundation at 149/150. The failing assertion expected a literal `: false;` pattern, while the implementation correctly gates owner-scope access with `isPostgresPersistenceActive() && hasRbacScope(...)`. Updated the verifier to assert the actual fail-closed condition.
2. Earlier core run #331 failed at asset-scope policy because the verifier expected an obsolete multiline `return requireRbacPermission(...)` wrapper while the current implementation uses an equivalent arrow-expression wrapper. Updated the assertion to match the actual function contract.
3. Production seed PR #27 run #331 failed because its vendor/knowledge verifier still required the retired IT/GA file-store write allowlist. Updated the test to assert the current fail-closed behavior (no legacy IT/GA role fallback; explicit PostgreSQL owner scope required).

### Actions and current status
- Core branch `ai/chatgpt/core-ci-doc-alignment-20261130` now has follow-up commits `7e9b66d` and `5a76d33`; new exact-head CI is expected after the latter.
- Production seed branch `fix/production-seed-boundary-current` now has follow-up commit `bf8df32`; new exact-head CI is expected.
- No PR merged. No production data or historical migration files changed.
- These are verifier corrections only; they do not weaken application authorization.


## Documentation cleanup and follow-up verifier alignment — 1 December 2026

### Documentation corrections completed on this branch
- Replaced the obsolete root DYNAMIC-RBAC overview with a pointer to the authoritative V2 RBAC specification. Removed stale permission-category examples that included ticketing.
- Removed the historical ADR section titled “9 Roles” from docs/architecture/DECISIONS.md. Updated the remaining meeting-room decision to use explicit permissions/scopes and optional module lifecycle; no Humas/Sekdir name-based authorization.
- Removed the legacy named employee/email/credential fixture roster from docs/architecture/RBAC.md. The file remains explicitly a historical GABAH-GAS reference, not a V2 account roster.
- Updated docs/GABAH-DOCUMENTATION-CONTROL.md so the V2 RBAC spec is authoritative and the old architecture/RBAC file is historical.
- Corrected docs/v2/LEGACY-DOCUMENTATION-MIGRATION-MAP.md: meeting-room and vehicle workflows are optional lifecycle-controlled modules; ticketing/helpdesk alone is excluded.
- Marked docs/IMPLEMENTATION-TRUTH-REGISTER.md as a historical 24-Nov baseline and corrected its Auditor/read-only description to reflect explicit audit.read and security.read_only permissions rather than a fixed Auditor role rule.

### Exact-head CI diagnosis
- CI run #332 (head 841331b) failed in vendor/knowledge fail-closed verification because that verifier still encoded an obsolete file-store IT/GA role allowlist. Replaced it with checks for explicit Dynamic RBAC, owner-scope enforcement for vendor writes, and absence of legacy role fallbacks/file-store bypass.
- CI run #333 (head 1652db5) failed one asset-scope assertion because its verifier did not allow TypeScript type annotations in the Dynamic RBAC wrapper signature. Updated the assertion to match the actual typed arrow-expression wrapper.
- Earlier source-contract failures were corrected in scripts/loan-authz-verify.mjs, scripts/asset-scope-policy-verify.mjs, scripts/dynamic-rbac-foundation-verify.mjs, and scripts/vendor-knowledge-rbac-fail-closed-verify.mjs. These changes align assertions with the current code; they do not relax application authorization.
- Current latest branch commit after these fixes: `b9ce6e263e3e055df959905099ce076ebdbe85b5`; exact-head CI is pending.
- Production seed PR branch received corresponding verifier update commit `2368ebf1c3fff9be80e0719f6e8e13f4233a2ce6`; exact-head workflow association was not returned at time of this log update.

### Remaining gates
- Obtain a complete green exact-head CI run on the core branch.
- Obtain a complete green exact-head CI run on production-seed PR #27; resolve dirty base/conflicts before considering integration.
- Re-run fresh PostgreSQL and upgrade migrations, then browser UAT for Superadmin, ordinary employee, IT, GA, Auditor/read-only, and custom permission bundles.
- Keep PR #4 and PR #27 open until these gates pass. Do not merge a failing/unstable head.


### Contract authorization hardening — 1 December 2026
- Latest CI surfaced a genuine Dynamic RBAC gap in the contract domain: file-store mode still inferred create/manage/edit/read scope from fixed IT/GA role labels and employee division.
- Removed the legacy IT/GA capability and division fallback helpers from server/contracts.ts. Non-Superadmin contract reads (except the explicit PIC self-record relationship), create/manage/edit and document upload now fail closed when PostgreSQL Dynamic RBAC is unavailable; PostgreSQL mode requires the relevant contracts.* permission and owner scope.
- Reworked scripts/contract-owner-filter-verify.mjs to assert permission-only UI gates, generic read-only precedence, explicit contract permissions/scopes, and absence of legacy IT/GA role fallbacks.
- This is an application authorization change, not merely a test relaxation. It aligns the contract domain with the approved dynamic-role model.
- Follow-up exact-head CI after commit `3faa7c6` and verifier commit `0335d56` is pending; the latest docs-only commit is `8c7df9d`.


### Contract regression fixture correction — 1 December 2026
- CI after the contract authorization change reached the contract creation/relations test. The test used an IT file-store fixture to exercise validation paths; this now correctly fails closed before validation because it has no explicit contracts.create permission.
- Updated the isolated fixture to use the designated Superadmin for validation/numbering scenarios and added explicit negative assertions that an IT employee without contracts.create cannot create or manage contracts in file-store mode.
- The contract owner-scope source verifier was also aligned with the explicit PostgreSQL-required fail-closed condition.
- Exact-head CI after commits `e770311` and `73b9a6c` is pending.


### Dashboard and primary-profile regression alignment — 1 December 2026
- CI on head `df80556` passed the asset-scope, contract, Dynamic RBAC, loan, and 190/190 + 50/50 integration/security contract groups before failing `Canonical primary-role policy regression`.
- The failing assertion used a deleted comment string as the end boundary for extracting the Dynamic RBAC role resolver. Updated it to use the stable `const requireDynamicRbacPermission` declaration boundary (commit `4e4f87c`).
- The same run exposed a stale dashboard test that expected the frontend to filter assets/loans/maintenance/contracts by primary role labels. The implementation intentionally preserves server-authorized results; personal assets/loans are filtered by immutable user ownership only. Rewrote the verifier accordingly (commit `df80556`).
- Current core branch head: `4e4f87c391261a74728576d648de398182b0980a`; exact-head CI queued.

### Branch graph / integration governance
- Repository default branch is `phase1/foundation-sync`, while `main` exists and is one commit ahead of that branch. Core foundation PR #3 is currently a draft targeting `sync-All-into-foundation`, not `main`.
- `fix/core-foundation-no-ticketing` is 190 commits ahead of `sync-All-into-foundation`; PR #4 builds on that core branch. Do not silently change repository default branch or merge target while the foundation is unstable. Before final integration, reconcile the intended mainline and move the approved foundation to `main` using a reviewed PR.
- PR #26 (room organizer/check-in) and PR #27 (production seed boundary) are sibling branches that have diverged from the current core branch. Preserve their unique changes; rebase/port them onto the stabilized core head before merging. Their dirty PR states are not merge approvals.


### Notification permission fixture parity — 1 December 2026
- CI on head `4e4f87c` reached the live notification recipient RBAC test after earlier groups passed (including 190/190 and 50/50 suites). It failed because the isolated file-store canonical employee fixtures lacked the explicit `notifications.read` permission, so all IT/GA notification API calls correctly returned 403.
- PostgreSQL migration 024 already grants `notifications.read` to the employee baseline and relevant operational roles. Updated the file-store canonical employee fixtures (IT, GA, ordinary employees, Auditor) to include the same explicit permission, and added a static regression assertion for fixture parity.
- This is a fixture permission correction; no role-name fallback was added. Notification recipient visibility remains based on explicit recipient user/role/division metadata, with `notifications.read` required for the API.
- Follow-up exact-head CI after commits `d8affb0` and `eecf764` is pending.


- Follow-up CI clarified the fixture issue: the first scripted edit updated GA but left IT unchanged because the same permission-array text occurred twice and only the first occurrence was replaced. Added the grant explicitly to the IT fixture and strengthened the verifier to assert both IT and GA records individually (commits `238d839` and `fc67c54`). New exact-head CI pending.


### Generic read-only UI policy regression — 1 December 2026
- CI on head `9b149be` passed the notification recipient integration (14/14), plus preceding source contracts and PostgreSQL CR-04/CR-05 integration groups (190/190 and 50/50), then failed the effective-permission UI verifier.
- The verifier still expected a direct Auditor-specific check inside loan approval. Current implementation correctly routes every write through `hasEffectivePermission()`, which applies the generic `security.read_only` deny-write policy to any role. Updated the verifier to assert that generic policy instead of a fixed Auditor special case.
- Latest core branch commit: `49dd05eae0813e6131572edd2adc4f482680e6a4`; exact-head CI pending.


### Critical loan owner-scope authorization fix — 1 December 2026
- CI on head `49dd05e` passed all preceding suites (including 14/14 notification recipient checks, 190/190 and 50/50 contract groups, effective-permission UI) and exposed a real file-store loan authorization gap.
- In file-store test mode, `canOperateLoan()` required the operation permission but did not require an owner-domain scope. As a result, a GA custodian with loans.handover could hand over an IT-owned asset, and a non-borrower employee with loans.return could return another user's loan. PostgreSQL mode already enforced permission + owner scope.
- Added explicit `permission_scopes` snapshots to the ServerUser test-fixture model and canonical IT/GA fixtures. File-store loan operations now require both the explicit operation permission and matching `loans` owner scope; role labels and role keys alone never grant custody authority. Borrower self-return remains allowed only for the borrower's own loan.
- Added a source-contract assertion for file-store owner-scope enforcement. Commits: `b62fef3`, `57b6e02`, `a3056ec`.
- This is a security fix, not a test relaxation. Exact-head CI after these commits is pending.


### Shared explicit-scope enforcement — 1 December 2026
- Centralized file-store test-scope resolution as `hasActorRbacScope()` in server/rbac-policy.ts. PostgreSQL continues to read the cached database policy; isolated file-store fixtures must provide explicit scope snapshots.
- Reused the same scope resolver for loan custody actions and dashboard-attention loan links. Removed the remaining file-store dashboard-attention fallback that inferred owner access from `actor.role` / `role_keys`; loan attention now also requires explicit `loans.read`.
- Updated loan and observer route verifiers to assert permission + scope enforcement and absence of role-name fallbacks.
- Commits: `1faf572`, `a71b91c`, `36a0da6`, `ce071de`, `7e18483`, `b347312`.
- Exact-head CI is pending.

- Extended the shared scope resolver to the loan-list endpoint as well, so file-store test mode and PostgreSQL mode use the same explicit owner-domain scope contract. The borrower still sees their own loan; custodians see only loans in explicitly scoped owner domains (commits `6745a2c`, `a28d636`).


- CI on head `96b118c` passed earlier suites and exposed one stale asset-scope source assertion that expected a direct PostgreSQL-only `hasRbacScope` call in the loan-list route. The route now correctly uses shared `hasActorRbacScope` for PostgreSQL and explicit file-store snapshots. Updated the verifier to assert the shared resolver (commit `7fdd120`). New exact-head CI pending.


### Production seed boundary ported into core branch — 1 December 2026
- Ported the production-seed implementation from the dirty sibling PR #27 into this core branch so the security gate is part of the same reviewable change set:
  - production-mode canonical account filtering and Admin GABAH bootstrap in server/persistence.ts;
  - dedicated production-seed verifier and package script;
  - CI step for production seed boundary;
  - production-mode Docker runtime smoke assertions for exactly one bootstrap administrator and zero demo users/assets/loans/contracts/notifications/tickets;
  - CR-04/CR-05 PostgreSQL test explicitly sets GABAH_APP_MODE and verifies production fail-fast behavior;
  - README and dedicated worklog alignment.
- Source PR #27 remains open temporarily; after this exact-head CI confirms the port, close it as superseded to avoid duplicate implementation branches.
- Port commits: `cdc9a7e`, `592b119`, `917fbb5`, `082cb64`.
- Exact-head CI after the port is pending. Production readiness remains unapproved until the full CI and PostgreSQL migration gates are green.


- Critical review of the seed-boundary port found that server.ts still seeded canonical demo data before initializePersistence() knew the application mode. Removed that pre-persistence seed call and moved guarded seeding into both standalone and PostgreSQL initialization paths. Production now bootstraps only Admin GABAH even when starting with an empty file store or fresh database. Verifier now rejects any entrypoint-level seed call. Commits `2789f3b`, `633ed70`, `9a02ab0`, `d0668a2`. Exact-head CI pending.

- Hardened bootstrap-password fallback to use isDemoSeedMode() rather than NODE_ENV alone. Explicit GABAH_APP_MODE=production now requires the operator-supplied GABAH_INITIAL_ADMIN_PASSWORD even if NODE_ENV is misconfigured as development; the production verifier asserts this (commits `10e9921`, `52d451f`).

- Enforced PostgreSQL-only production persistence: if DATABASE_URL is absent and app mode is production, initializePersistence now fails immediately instead of silently falling back to the legacy file store. File-store remains development/test/UAT-only. Production-seed verifier covers this contract (commits `5a63a23`, `68d6a4b`, `eb9307f`).


### PR consolidation
- Closed PR #27 as superseded (not merged) after porting its production-seed work into PR #4, including the additional pre-persistence seed-order and PostgreSQL-only production safeguards.
- PR #5 was not closed: comparison shows 48 unique commits across 28 files relative to the current core branch, including navigation, room UI, server and tests. Added a review comment requiring rebase and separation of genuinely unique deltas from the now-ported seed work.
- PR #26 remains a separate optional meeting-room organizer/check-in capability branch; it also requires rebase after core stabilization.

- CI on head `53c578c` passed all prior authorization, RBAC, production-seed, and 112/112 contract groups before failing the dashboard-attention middleware verifier. The verifier still expected the removed role_keys fallback and direct PostgreSQL-only scope call. Updated it to assert explicit loans.read + shared hasActorRbacScope and no role-label/role_keys fallback (commit `aa6a538`). New exact-head CI pending.


## Loan authorization CI harness follow-up — 1 December 2026

- CI run #403 and its follow-up run #405 exposed `ReferenceError: Cannot access 'loanServiceSource' before initialization` in `scripts/loan-authz-verify.mjs`.
- Moved the source read before the first assertion that uses it. No authorization assertion or runtime policy was weakened.
- Combined this correction with the CI-only test-mode environment fix in this branch so the workflow can proceed through the loan authorization and shared PostgreSQL rate-limit stages.
- Exact-head CI is pending; no claim of PASS.


## Room queue Dynamic RBAC assertion follow-up — 1 December 2026

- CI run #410 reached the meeting-room integration suite after the loan authorization harness correction and failed one stale source assertion.
- The verifier still expected `hasApplicationRole(actor, 'ga'/'it')`, but current runtime correctly requires explicit `room_reservations.it_facilities.read` and `room_reservations.documentation.read` permission keys and fails closed in file-store mode.
- Updated the verifier to assert the current permission-only policy and reject fixed GA/IT role fallback. Runtime authorization was not weakened.
- Exact-head CI rerun pending.


## Header room notification permission assertion follow-up — 1 December 2026

- CI run #413 passed the meeting-room runtime scenario matrix (35/35) and then failed the static room capability UI verifier.
- The verifier expected `Array.isArray(currentUser.permission_keys)`, while the actual HeaderNavbar implementation uses optional chaining and checks the wildcard/explicit permission keys directly.
- Updated the assertion to match the actual fail-closed permission contract and explicitly require `room_reservations.documentation.read`; no role-name fallback was added.
- Exact-head CI rerun pending.


## V2 report KPI test boundary correction — 1 December 2026

- CI run #417 passed the PostgreSQL shared rate-limit integration and failed the report KPI integrity verifier.
- The verifier still required ticket SLA metrics and ticket-to-asset ownership joins, even though the V2 ReportsView is intentionally built only from asset, loan and maintenance data and contains no ticket/SLA workflow.
- Replaced those obsolete assertions with checks that V2 reports contain no ticket/SLA references, derive KPIs from the supported records, avoid hardcoded values, and use authoritative owner_division rather than asset-number prefixes or location labels.
- Runtime ReportsView was not changed; only the stale regression contract was corrected.
- Exact-head CI rerun pending.


## Report KPI verifier word-boundary correction — 1 December 2026

- The first V2 no-ticket assertion matched the substring `sla` inside CSS class/text tokens such as `slate`, rather than an actual ticket SLA reference.
- Tightened the verifier to use word boundaries for `ticket`, `SLA`, and `resolvedTickets`; the V2 report implementation remains unchanged.
- This is a verifier-only correction. Exact-head CI rerun pending.


## Organization-model location-move test actor correction — 1 December 2026

- CI runs #431/#474 showed that the organization-model file-store regression attempted an asset owner write as the IT persona.
- The explicit file-store policy intentionally fails closed for asset owner writes because file-store has no authoritative normalized RBAC owner-scope catalogue; this is asserted by `asset-scope-policy-verify.mjs`.
- The location/asset-number invariant test now uses Superadmin for the location move. IT cross-location owner scope remains governed by PostgreSQL Dynamic RBAC migrations 022/029; no asset permission is inferred from location or primary role.
- No file-store asset scope was added to canonical users; the authoritative scope remains the normalized PostgreSQL role-scope catalogue.
- Exact-head CI rerun pending.


## Remove test-account impersonation from the production UI/API — 1 December 2026

- Found a Superadmin-only "Akun Terdaftar / pilih akun pengujian" switcher in HeaderNavbar, an App handler calling `/api/auth/switch-role`, an API client method, and a backend endpoint that rotated the admin session into another user's identity.
- This was a testing/impersonation feature, not a business workflow. It confused dynamic role assignment with identity switching and exposed a privileged impersonation surface in the application.
- Removed the account switcher and identity-switch handler/API client method/endpoint. Superadmin continues to manage users and Dynamic RBAC through Administration; each employee authenticates as their own account.
- The profile dropdown now shows only the signed-in user's profile and password-change action. User administration lists remain available in the Administration module.
- Extended primary-role regression checks to assert no impersonation endpoint, API client method or UI switcher remains.
- Exact-head CI pending.


## P0 security regression updated for removed impersonation endpoint — 1 December 2026

- P0 security CI correctly caught that its old live HTTP test still expected role-switch endpoint authorization/rotation behavior after the endpoint was intentionally removed.
- Updated the regression to require a blocked response (401/403/404) for anonymous, spoofed, invalid-token, ordinary-user and Superadmin attempts; verified a failed attempt does not revoke the original Admin GABAH session. A shared auth middleware may return 401/403 before the router's 404 fallback.
- This aligns the security test with the new no-impersonation product boundary rather than restoring the test-only endpoint.
- Exact-head CI pending.


## Effective-permission UI regression updated for no-impersonation model — 1 December 2026

- CI run #471 passed the P0 live security checks after account-switch endpoint removal, then failed the effective-permission UI verifier because it still required a Superadmin-only account directory in HeaderNavbar and a role-switch state transition in App.tsx.
- Updated the verifier to require no account/test-user switcher and to validate identity-scoped state clearing only on login/logout. The Administration module remains the authorized user-directory surface.
- Effective permission and read-only assertions remain unchanged.
- Exact-head CI rerun pending.


## Organization-model location-move test actor correction — 1 December 2026

- CI run #474 failed when the IT persona attempted to move an asset in the organization-model file-store regression.
- The explicit file-store policy intentionally fails closed for asset owner writes because file-store has no authoritative normalized RBAC owner-scope catalogue; this is asserted by `asset-scope-policy-verify.mjs`.
- Changed only the location/asset-number invariant test to use Superadmin for the location move. IT's cross-location owner-scope remains governed by PostgreSQL Dynamic RBAC migrations 022/029 and is not inferred from location or primary role.
- Exact-head CI rerun pending.


## RPC/PIBC location verifier no-ticket boundary correction — 1 December 2026

- CI run #486 passed the room and organization-model regressions, then failed the RPC/PIBC location label verifier with `ENOENT: src/components/views/TicketsView.tsx`.
- The verifier still opened a deleted legacy TicketsView and expected a ticket queue label. This contradicts the approved V2 no-ticketing boundary.
- Replaced the stale check with a source-level assertion that the active App shell/sidebar do not expose TicketsView or a tickets navigation item. RPC/PIBC owner/location checks remain unchanged.
- Exact-head CI rerun pending.


## RPC/PIBC documentation assertion refresh — 1 December 2026

- CI run #489 passed the updated no-ticket page assertion and all RPC/PIBC runtime/owner checks, then failed only because the verifier expected an obsolete exact README sentence.
- The current README and project context already state that RPC/SC and PIBC are operational locations, not roles/divisions, and that asset ownership is separate from physical location.
- Updated the documentation regression to assert the current canonical wording rather than restore the old sentence.
- Exact-head CI rerun pending.
