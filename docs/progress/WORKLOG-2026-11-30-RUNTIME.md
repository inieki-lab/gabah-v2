# GABAH V2 Worklog — Runtime Entry-Point Recovery

**Date:** 30 November 2026  
**Repository:** `inieki-lab/gabah-v2`  
**Branch:** `fix/runtime-entrypoint-recovery`  
**Integration base:** `main` (created from `phase1/foundation-sync`)  
**Legacy baseline:** `4e8159b2683282df23be7fcb77927b07ba4bef72`  
**Last fully tested code commit:** `24547f0ab299ff8c78ebd0a8bce77b6e9431b155`  
**Status:** CI PASS on the code commit above; local persona UAT and production approval remain outstanding.

## Repository findings
- The V2 baseline omitted the runtime entrypoint and configuration required by its own package scripts and Docker deployment.
- The initial migration runner used only the numeric filename prefix as a migration key. This caused valid migrations sharing a prefix (including both `006_*`) to be skipped.
- Seven old migrations referenced incompatible/retired schema objects such as `roles`, `role_permissions`, `user_roles`, `office_locations` and legacy scope tables.
- The modular scaffold under `server/server.ts` and `server/app/routes.ts` is incomplete. Its login handler returns HTTP 501 and it is not the production runtime.
- The original legacy application entrypoint is root `server.ts`; it remains the active runtime while modularization is done incrementally.

## Changes in this branch
### Runtime and deployment recovery
Restored from the legacy `inieki-lab/gabah-gas` source baseline:
- `server.ts`, `Dockerfile`, `docker-compose.yml`, `vite.config.ts`, `tsconfig.json`, `index.html`
- `scripts/build-server.cjs`, `deploy.sh`, `scripts/provision-postgres-app-role.sh`, `scripts/docker-runtime-smoke.sh`
- `.env.example`, `.dockerignore`, `.gitignore`, `.github/workflows/ci.yml`
- 98 verification scripts invoked through `npm run` and 4 additional direct CI scripts
- `AGENTS.md` and this dated worklog

### V2 isolation from legacy GABAH-GAS
- Compose project name: `gabah-v2`.
- V2 image tag: `gabah-v2`.
- Removed fixed `container_name` values so Compose names containers by project.
- Host defaults: web `8080`, PostgreSQL `15432`; legacy defaults 80/5432 remain untouched.
- Compose config validation passed in CI.

### Migration safety and correctness
- Removed 51 byte-identical nested copies under `server/migrations/migrations/`; canonical files under `server/migrations/` were preserved. The migration runner reads the canonical directory non-recursively.
- Removed seven incompatible/obsolete migration files from the V2 migration set:
  - `001_add_role_permissions_unique.sql`
  - `002_add_user_roles_unique.sql`
  - `003_add_user_ownership_fkey.sql`
  - `004_create_data_scopes.sql`
  - `005_create_location_scopes.sql`
  - `007_create_role_dashboards.sql`
  - `008_add_authorization_indexes.sql`
- Changed migration identity from numeric prefix to full filename stem; widened `schema_migrations.version` to VARCHAR(120); existing ledgers remain compatible because the runner recognizes the stored migration name.
- Added `test:migration-version-identity` and a CI step to prevent prefix-collision regressions.
- Updated CR-04/CR-05 integration verification to recognize both the new filename identity and legacy numeric ledger.
- Updated RPC/PIBC location regression verification to read the authoritative `docs/PROJECT-CONTEXT.md` instead of the removed legacy root `PRD.md`.

## CI evidence
**CI PASS.** The exact code commit `24547f0ab299ff8c78ebd0a8bce77b6e9431b155` passed GitHub Actions run [#46383209776](https://github.com/inieki-lab/gabah-v2/actions/runs/46383209776): **121/121 steps, SUCCESS**.

Verified in that run:
- Docker Compose configuration and deployment/provisioning shell syntax.
- `npm ci`, production dependency audit, TypeScript lint and production build.
- All inherited regression checks, including RBAC, asset scopes, role administration, tickets, ME queue, loans, meeting-room workflows, contracts, notifications, audit, imports and module lifecycle.
- Production Docker image build and runtime smoke on Node 22 + PostgreSQL 17 with writable uploads.
- CR-04/CR-05 fresh PostgreSQL database and persistence integration: 191/191 checks passed, including restart persistence, cross-instance RBAC refresh, notification scheduling/idempotency, and fail-fast behavior when PostgreSQL is unavailable.
- Migration filename identity/collision regression and RPC/PIBC location/owner checks.

The worklog-only update after this tested code commit may create a new CI run. Do not treat a later commit as exact-head green until its own run completes.

## Remaining gaps — not production approval
- No local execution or browser UAT was performed in this session.
- Persona UAT is still required for Karyawan, IT, GA, Finance, PIBC ME, Auditor, Humas, Sekdir, Admin and Superadmin.
- The modular scaffold must not replace root `server.ts` until authentication, session/cookie lifecycle, backend RBAC, route registration, frontend API contracts and integration tests are complete.
- The 51 duplicate migration copies and seven incompatible migration files were removed from the V2 branch only; no existing database tables or production data were dropped or rewritten.
- The repository `main` branch now exists as the PR integration target, but the repository default branch is still `phase1/foundation-sync`. The default branch setting has not been changed.
- GitHub is the source of truth. This session cannot access the user's local filesystem, so `/home/ekky/projapps/gabah-v2` has not been synchronized.

## Next actions
1. Sync the runtime branch into `/home/ekky/projapps/gabah-v2` and run local Docker Compose on the isolated V2 ports/volumes.
2. Change the GitHub default branch to `main` in repository settings after owner confirmation.
3. Run persona browser UAT and security review; verify negative API cases, exports, attachments and data scopes.
4. Continue route-by-route modularization without switching runtime to the incomplete scaffold.
5. Merge neither draft PR without owner approval; keep the legacy repository and database intact.
