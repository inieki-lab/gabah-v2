# GABAH V2 — Implementation Truth Register

**Repository:** `inieki-lab/gabah-v2`  
**Review baseline:** `ai/chatgpt/core-ci-doc-alignment-20261130` at `6f96656d19b7e4d4718d8d8068b817b4b319d002`  
**Review date:** 1 December 2026  
**Status:** Source-inspection snapshot plus explicitly identified CI evidence; not a production-readiness approval.

This register distinguishes owner-approved intent from code behavior. A source match is not proof of end-to-end workflow correctness. CI claims are tied to the exact run/commit stated below; pending or failed checks must not be described as green.

## 1. Verified implementation and known deviations

| Area | Current source behavior | Status / evidence |
|---|---|---|
| Runtime entry point | `server.ts` is the active Express runtime; `server/server.ts` and parts of `server/app` are incomplete scaffolding and are not the production entry point. | Source inspected; keep README and deployment scripts aligned with the active entry point. |
| Database | PostgreSQL 17 is the authoritative production store; ordered SQL migrations run through the persistence initialization path. | Source inspected; exact-head clean-install and upgrade CI remain release gates. |
| API authentication | Browser sessions use HttpOnly `gabah_session` cookies; mutating cookie-authenticated requests require same-origin validation. Bearer/`x-auth-token` transports remain for non-browser/legacy compatibility. | Source inspected in `server.ts`, `server/auth.ts`, `server/runtime-hardening.ts`, and `src/services/gabahApi.ts`; browser UAT and production HTTPS/proxy validation remain. |
| PostgreSQL Dynamic RBAC | `server/rbac-policy.ts` loads assigned roles, permissions, and module-scoped data scopes from PostgreSQL. Policy refresh is periodic; failed refresh clears stale grants and authorization fails closed. | Source inspected; CI includes dynamic RBAC foundation, module-scope fail-closed, role assignment, and effective-permission checks. Exact-head full CI is pending. |
| Primary employee profile | `users.role` is limited to `Admin GABAH` and `Karyawan`; job level, unit, office location, owner domain, physical asset location, custodian, and Dynamic RBAC grants are separate dimensions. | Migration 048 normalizes legacy profile labels; migration 107 retires SC/PIBC placeholder organization records without rewriting history. |
| Humas/Sekretariat Direksi | Migration 108 deletes their legacy role templates and user-role assignments. These names are not valid primary profiles, role keys, or authorization fallbacks. Documentation/priority tasks must use explicit permissions on administrator-configured roles. | Migration 108 inspected. UI/sidebar role-name fallbacks were still present on the reviewed baseline; PR #9 removes them and updates regression assertions. PR #9 exact-head CI run #273 is pending. |
| Other operational roles | IT, GA, Auditor, Finance, ME, and future functions must be administrator-configured Dynamic RBAC records; no fixed function-role catalogue is an approved product rule. | PARTIAL: several legacy compatibility paths and role-key-specific policies remain; see the read-only policy gap below. |
| Auditor/read-only policy | `isAuditorUserId()`, `isReadOnlyUserId()`, and related guards still special-case role key `auditor` in addition to the explicit `security.read_only` permission. | KNOWN DEVIATION: custom roles cannot yet express every Auditor-specific visibility behavior solely through generic permissions/scopes. Do not claim fully generic read-only policy until this is refactored and tested. |
| Login identity | `server.ts` resolves the account by exact email or exact email local-part, then verifies the password. It does not resolve identity from department, profile label, or a Humas/Sekretariat Direksi role alias. | Source inspected around `POST /api/auth/login`; legacy account aliases should be retired only through a separately reviewed account/UAT migration. |
| Asset authorization | Asset mutation uses explicit permission and owner scope; asset create rejects inactive/unknown/location-only owner codes and uses server-derived create options. IT workstation read access for GA is a separate read-only capability. | Source and CI scripts inspected. Recheck list/search/detail/dashboard/export parity and all alternate mutation paths on exact-head CI. |
| Asset and contract numbering | PostgreSQL sequence tables reserve numbers transactionally; file-store fallback is development-only. | Source inspected; restart/multi-instance behavior must remain covered by the corresponding CI integration tests. |
| Loans | Loan workflows include borrower scoping, owner-domain authorization, approval, handover, return, and state-transition checks. | CI run #265 on an earlier PR #4 head reported loan authorization 69/69 PASS. CI run #269 on PR #5 head also reported loan authorization 69/69 PASS. Exact current PR head must still rerun the full suite. |
| Meeting-room reservations | Room reservation/documentation remains an optional lifecycle-controlled module that may coexist with the existing room-booking application. API paths are guarded by module status and Dynamic RBAC; organizer/resource checks and delegated permissions apply. | CI run #269 reported meeting-room stage-3 35/35 PASS and room mutation rollback 13 PASS. A separate room-capability UI verifier failed because stale tests expected Humas/Sekdir role fallbacks; PR #9 updates the UI and tests. |
| Ticketing/helpdesk | IT Helpdesk, ticket queues, ticket intake, and ticket workflows are excluded from GABAH V2. Historical migrations/records may remain for safe upgrade and retention; they are not active product features. | Migration 106 disables the legacy tickets module and ticket permissions. The no-ticketing product-boundary verifier passed in the inspected CI runs before later unrelated failures. |
| Production demo seeding | Production must bootstrap only the Admin GABAH identity and must not seed synthetic users/assets/loans/contracts/notifications. Development/test/UAT may use deterministic fixtures. | NOT YET MERGED on this baseline. PR #5 implements the boundary; its exact-head CI run #275 is in progress. Do not assume production seed behavior is corrected until PR #5 and clean PostgreSQL smoke pass. |

## 2. Current CI evidence (1 December 2026)

| Run | Branch / commit | Result | Interpretation |
|---|---|---|---|
| #253 | `main` / `6498199c902deacb2c030154ca7c162079e5e4f5` | SUCCESS | Main branch baseline CI passed; it does not include the pending PR changes below. |
| #265 | PR #4 earlier head `ed2b99578491062e1a49e645dd81d88f387c2e78` | FAILURE | Loan authorization passed 69/69; meeting-room stage-3 failed 4 assertions before dynamic fixture updates. |
| #269 | PR #5 head `19c793cd592c12dab80e7ded36e932338ad9a6af` | FAILURE | Loan authorization 69/69 and meeting-room stage-3 35/35 passed; the room-capability UI contract failed because it expected retired Humas/Sekdir role-name checks. |
| #273 | PR #9 head `c7a83e71a14e91e557ccbc713e3f6cd2f9134111` | IN PROGRESS at review | Dynamic room UI and navigation regression updates; await exact-head result. |
| #274 | Core alignment PR #4 current branch head | IN PROGRESS at review | Await exact-head result; no merge decision made. |
| #275 | PR #5 current branch head | IN PROGRESS at review | Production demo-seed boundary checks pending. |
| #276 | Documentation alignment PR #10 head | QUEUED at review | Documentation-only checks pending. |

Previous failures are not evidence that the current head is broken or fixed; always inspect the exact head and failed step.

## 3. Product and authorization interpretation

- The only primary profiles are Admin GABAH and Karyawan.
- Operational roles are configurable data, not a fixed application allowlist.
- Department names, job titles, office locations, and user display labels do not grant permission.
- Humas and Sekretariat Direksi are not role templates. If documentation or director-priority work is required, grant the relevant permission to an ordinary user through a neutral custom role.
- Room reservation/documentation is optional and lifecycle-controlled; ticketing/helpdesk is excluded.
- Module visibility is not authorization. Backend routes and domain services must enforce permission, scope, ownership, resource state, and module lifecycle.
- Historical migrations and data must not be rewritten or deleted to make the current catalogue appear clean. Use forward-only retirement migrations and preserve audit history.

## 4. Required follow-up gates

1. Complete exact-head CI for PR #4, PR #5, PR #8/#9, and the documentation alignment branch; fix the first real failure, not merely the last visible one.
2. Merge the Humas/Sekdir UI cleanup only after the navigation-policy and room-capability UI verifiers pass with no role-name fallback.
3. Reconcile PR #8 organizer check-in/out resource authorization with the dynamic delegated-permission model; preserve denial for unrelated users and double-transition conflicts.
4. Generalize Auditor/read-only behavior so custom roles can receive explicit read-only permissions and per-module scopes without a hard-coded `auditor` role-key exception. Preserve last-Superadmin protection and test all mutation routes.
5. Complete production-mode clean PostgreSQL boot and upgrade rehearsal; verify exactly one bootstrap administrator and zero synthetic demo records on a fresh production database.
6. Run browser UAT by user assignment, module visibility, landing page, asset/loan/maintenance/contract workflows, room reservation if enabled, and backend authorization.
7. Verify backup/restore, deployment/rollback, reverse-proxy/session settings, and owner sign-off before production approval.

## 5. Evidence discipline

- Report exact branch, HEAD SHA, changed files, CI run, and failed/passed step names.
- Do not cite historical PR numbers from the legacy `gabah-gas` repository as proof for `gabah-v2`.
- Do not mark a workflow complete because a static verifier or typecheck passes; require runtime PostgreSQL integration and browser UAT where applicable.
- Do not merge to `main` while any required exact-head check is failing, pending, or not run.
