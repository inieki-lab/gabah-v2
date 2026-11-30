# GABAH V2 Worklog — Runtime Entry-Point Recovery

**Date:** 30 November 2026  
**Repository:** `inieki-lab/gabah-v2`  
**Branch:** `fix/runtime-entrypoint-recovery`  
**Base:** `main` (created from `phase1/foundation-sync`)  
**Baseline:** `4e8159b2683282df23be7fcb77927b07ba4bef72`  
**Status:** IN PROGRESS — runtime files restored from legacy repository; build and tests NOT RUN.

## Evidence and change
The V2 baseline did not contain the runtime files required by its own `package.json` and README. The following files were absent in V2 but exist in the legacy `inieki-lab/gabah-gas` repository and have been restored byte-for-byte from its current default branch:
- `server.ts` (legacy Express application entry point)
- `Dockerfile`
- `docker-compose.yml`
- `vite.config.ts`
- `tsconfig.json`
- `index.html`
- `scripts/build-server.cjs`
- `deploy.sh`
- `scripts/provision-postgres-app-role.sh`
- `scripts/docker-runtime-smoke.sh`
- `.env.example`
- `.dockerignore`
- `.gitignore`
- `.github/workflows/ci.yml`

A root `AGENTS.md` was added as the repository-specific instruction entrypoint.

## Important remaining gaps
- Restored 98 CI verification scripts from the matching legacy source repository because all 98 script paths invoked by the inherited CI workflow were absent in the V2 baseline. Their presence is not a PASS result; they still need to execute successfully on V2.
- The newly added modular scaffold under `server/server.ts` and `server/app/routes.ts` is not the runtime entry point used by the restored legacy build script. Its login route still returns HTTP 501 and must not be represented as production-ready. The restored `server.ts` is the legacy application entry point; gradual modularization requires an explicit route-by-route migration plan.
- GitHub Actions has executed `npm ci`, lint, build, Docker image build, and the initial regression checks. Docker runtime smoke and PostgreSQL integration remain pending in the latest run; local Docker Compose startup and browser UAT have NOT been executed in this session.
- The migration directory includes a nested duplicate tree. Migration-loader behavior must be traced before any deletion.
- CI run #46379625965 failed at the first missing script (`scripts/production-dependency-policy-verify.mjs`, `MODULE_NOT_FOUND`). After restoring the 98 referenced scripts, run #46380216379 started on head `6c2d267`; its final result is still pending at this worklog update.

## Additional work and CI evidence
- Restored all 98 verification scripts referenced by the inherited CI workflow from the same legacy source repository; initial CI failures due to missing scripts were resolved.
- CI run #46380267893 confirmed the first five regression checks passed, then exposed five TypeScript errors (one Express request typing error and four JSX key typing errors).
- Fixed the Express middleware request typing and the two component prop typings. CI run #46380543502 then passed the full set of checks reached through TypeScript lint, UAT credential mode, PostgreSQL role configuration, upload security, Superadmin administration, RBAC, asset/loan/ticket/dashboard checks, production build and Docker image build. Production runtime smoke was still running at the time of inspection.
- Removed 51 nested duplicate migration files. Every nested file had the exact same Git blob SHA as its canonical counterpart in `server/migrations/`; the runtime migration loader reads only direct `.sql` files via non-recursive `readdirSync`; GitHub code search found no references to the nested path. Canonical migrations remain untouched.
- Latest branch head after cleanup: `027d4f358b38c35b58fa2bf97d14c4a491989a77`. CI run #46380663650 is checking that exact head; it had reached the production Docker image build with no failures at last inspection.

## Next actions
1. Wait for exact-head CI run #46380663650 to finish; inspect runtime smoke and PostgreSQL integration logs if either fails.
2. Reconcile the legacy application entry point with the new modular scaffold. Do not switch runtime to the placeholder scaffold until auth, route registration, session cookies, RBAC, frontend API contracts and tests are complete.
3. Rehearse local Docker/PostgreSQL on a clean isolated test database and verify upgrade migrations without touching legacy production data.
4. Perform persona browser UAT and security review; CI alone is not production approval.
5. Synchronize the committed branch to `/home/ekky/projapps/gabah-v2`; this session cannot access the user's local filesystem.
