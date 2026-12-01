# Worklog — Dynamic Role Boundary Cleanup (30 November 2026)

## Status
Implementation committed to the dedicated branch. Exact-head CI and PostgreSQL migration verification are still pending; this work is not merged to `main`.

## Product rule
- All operational roles are administrator-defined Dynamic RBAC records.
- Humas and Sekretariat Direksi are not built-in roles, employee personas, or name-based authorization rules.
- Any future Humas/Sekretariat workflow must be granted as ordinary configurable permissions to any selected role/user; no code path may infer access from a department, title, label, or role name.
- The account profile field is identity compatibility data, not the authorization role catalogue.

## Changes
- Added migration `108_retire_humas_sekdir_role_templates.sql`: remove old user-role assignments, then delete the two obsolete role templates. Earlier migrations remain immutable as migration history.
- Removed Humas/Sekdir role-name fallbacks from backend authorization and notification/dashboard logic.
- Changed room reservation priority override and documentation queue access to require explicit Dynamic RBAC permissions; file-store fallback fails closed.
- Removed the unused hard-coded `server/role-capabilities.ts` helper.
- Updated user administration copy to call the legacy field an account profile, not an access role.
- Removed the obsolete Humas/Sekdir demo users from both `src/data/mockData.ts` and the server's `CANONICAL_USERS` seed in `server/db.ts`; removed their role-targeted sample notifications and cleared the two sample laptop assignments rather than leaving orphaned user IDs.
- Kept Humas/Sekretariat office/unit master data as organization/location metadata, not as roles. The optional meeting-room module remains in scope; its sample reservation is no longer tied to a Sekdir role/user.
- Updated file-store compatibility normalization so old Humas/Sekdir profile labels become ordinary employee profiles and stale role keys are not restored.
- Updated RBAC documentation and regression checks to require the new retirement policy.

## Main files
- `server/migrations/108_retire_humas_sekdir_role_templates.sql`
- `server/persistence.ts`
- `server.ts`
- `server/services.ts`
- `src/components/views/DashboardView.tsx`
- `src/components/HeaderNavbar.tsx`
- `src/components/modals/AdministrationModal.tsx`
- `src/data/mockData.ts`
- `src/navigation/roleNavigation.ts`
- `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`
- `docs/v2/DECISIONS.md`
- `docs/v2/PRD.md`
- `docs/PRIMARY-ROLE-AND-LOCATION-MAPPING.md`
- `scripts/employee-role-normalization-verify.mjs`
- `scripts/dynamic-rbac-foundation-verify.mjs`
- `scripts/asset-scope-policy-verify.mjs`

## Verification
- Source audit confirms no Humas/Sekdir role-specific checks remain in `server.ts`, `server/services.ts`, or the user administration UI.
- Static regression checks were updated for retirement semantics.
- GitHub Actions runs during intermediate commits exposed a TypeScript compatibility error from a helper signature change and a stale regression assertion. Both were corrected.
- Exact-head CI for the final branch HEAD is pending.
- PostgreSQL 17 fresh-database/persistence integration passed 190/190 checks on run #46437776394, including an execution of migration 108 against temporary legacy role assignments. The latest exact-head CI run #46438898599 is still in progress after the final RBAC test-contract updates.
- Corrected the product boundary: meeting-room reservation/documentation and vehicle borrowing remain optional lifecycle-controlled modules; issue #6, which incorrectly proposed decommissioning meeting rooms, was closed as not planned.

## Safety
- No merge to `main`.
- No legacy migration files were rewritten.
- No production data was accessed or modified.
- Humas/Sekdir organizational-unit master records, if used as organizational data, are not authorization roles and are not deleted by this change.
