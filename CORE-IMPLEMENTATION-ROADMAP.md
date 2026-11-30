# Core Implementation Roadmap — GABAH V2 (Phase 1)

> Step-by-step implementation plan, ordered by priority. Each step builds on
> previous steps. Branch: `phase1-foundation-reconstruction`.

---

## Execution Phases

### 0. Pre-requisite (done)

- [x] Skill inventory (Hermes skills)
- [x] Repository audit (src, server, migrations, docs)
- [x] Architecture assessment (ARCHITECTURE-ASSESSMENT.md)
- [x] Core architecture proposal (CORE-ARCHITECTURE.md)
- [x] Database design (DATABASE-DESIGN.md)
- [x] ERD (ERD.md)
- [x] Authentication & session design
- [x] Dynamic RBAC design
- [x] Module/menu engine design
- [x] UI/UX design system
- [x] Security baseline
- [x] Testing strategy
- [x] Branch `phase1-foundation-reconstruction`

---

## 1. Database Layer (da/001–008)

> **Priority: Critical.** Extend schema with constraints + indexes. Never drop.

- [ ] `migrations/001_add_role_permissions_unique.sql` — composite UNIQUE
- [ ] `migrations/002_add_user_roles_unique.sql` — composite UNIQUE
- [ ] `migrations/003_add_user_ownership_fkey.sql` — explicit FK
- [ ] `migrations/004_create_data_scopes.sql` — dynamic data scope table
- [ ] `migrations/005_create_location_scopes.sql` — location scope table
- [ ] `migrations/006_create_client_sessions.sql` — session store
- [ ] `migrations/007_create_role_dashboards.sql` — role→dashboard mapping
- [ ] `migrations/008_add_authorization_indexes.sql` — indexes for authz queries

### Verification
- Run `npm run db:migrate:status` → all migrations applied
- Run `npm run db:migrate:status` again → idempotent

---

## 2. Configuration & Infrastructure Layer (da/009–018)

- [ ] `server/config/config.ts` — env config + validation
- [ ] `server/infrastructure/db.ts` — pooled Postgres client
- [ ] `server/infrastructure/password.ts` — bcrypt wrapper
- [ ] `server/infrastructure/session-store.ts` — client_sessions access
- [ ] `server/infrastructure/logger.ts` — structured JSON logger
- [ ] `server/types.ts` — shared Express + Postgres types

### Verification
- `NODE_ENV=development npx tsx server/config/config.ts` → loads correctly
- `NODE_ENV=production npx tsx server/config/config.ts` → errors if required vars missing

---

## 3. Authentication Layer (da/019–024)

- [ ] `server/auth/schema.ts` — zod schemas
- [ ] `server/auth/service.ts` — login, refresh, logout, reset
- [ ] `server/auth/repository.ts` — session + password persistence
- [ ] `server/auth/6fa.ts` — 2FA token verification (placeholder)
- [ ] `server/app/policy.ts` — request policies (authz + session)

### Login flow (reference)
```
1. POST /api/auth/login → username, password
2. Validate → 401 if invalid
3. Check account status → 403 if locked/disabled
4. Hash password (bcrypt) → compare
5. On success → create access + refresh tokens
6. Store tokens in session store
7. Return secure cookies
```

### Verification
- `npx tsx server/auth/service.test.ts` → all auth tests pass

---

## 4. RBAC Layer (da/025–028)

- [ ] `server/authorization/policy.ts` — `hasRbacPermission`, `hasRbacScope`,
  `hasRbacLocationScope`
- [ ] `server/authorization/repository.ts` — role/permission/data-scope queries
- [ ] `server/authorization/matcher.ts` — role+permission+scope matching
- [ ] `server/authorization/session-invalidate.ts` — session revocation
- [ ] `server/app/request-policies.ts` — middleware: auth + authz + scope

### Middleware pipeline
```
1. authenticateRequest → 401 if no token
2. validateSession → 401 if revoked/expired
3. hasRbacPermission → 403 if no permission
4. hasRbacScope → 403 if out of data scope
5. hasRbacLocationScope → 403 if out of location scope
6. Serve request
```

### Verification
- `npx tsx server/authorization/policy.test.ts` → RBAC matrix tests pass

---

## 5. Module/Menu Engine (da/029–031)

- [ ] `server/module-menu/repository.ts` — module/menu queries
- [ ] `server/module-menu/service.ts` — CRUD + assignment
- [ ] `server/module-menu/visibility.ts` — `isMenuVisible(user, menuKey)`
- [ ] `server/app/routes.ts` — `GET /api/menu-items`, `POST /api/module`,
  `PUT /api/menu-items/:key/visibility`

### Verification
- `npx tsx server/module-menu/service.test.ts` → visibility tests pass

---

## 6. Application Layer (da/032–036)

- [ ] `server/application/user.use-case.ts` — user management
- [ ] `server/application/role.use-case.ts` — role lifecycle
- [ ] `server/application/permission.use-case.ts` — permission assignment
- [ ] `server/application/module.use-case.ts` — module lifecycle
- [ ] `server/application/menu.use-case.ts` — menu CRUD + visibility
- [ ] Transaction helper (`server/infrastructure/transaction.ts`)

### Verification
- All use-case tests pass

---

## 7. Frontend Foundation (da/037–042)

- [ ] `src/styles/design-tokens.css` — CSS variables
- [ ] `src/components/ui/Button.tsx`
- [ ] `src/components/ui/TextField.tsx`
- [ ] `src/components/ui/Select.tsx`
- [ ] `src/components/ui/Checkbox.tsx`
- [ ] `src/components/ui/Table.tsx`
- [ ] `src/components/ui/Dialog.tsx`
- [ ] `src/components/ui/ConfirmDialog.tsx`
- [ ] `src/components/ui/Toast.tsx`
- [ ] `src/components/layout/PageLayout.tsx`
- [ ] `src/components/layout/Sidebar.tsx`
- [ ] `src/components/layout/Header.tsx`
- [ ] `src/components/layout/ResponsiveDrawer.tsx`
- [ ] `src/components/common/Skeleton.tsx`
- [ ] `src/components/common/EmptyState.tsx`
- [ ] `src/components/common/ErrorState.tsx`
- [ ] `src/components/common/ToastProvider.tsx`
- [ ] `src/main.tsx` — app bootstrap + global styles

### Verification
- `npm run build` → success

---

## 8. Dashboard & Navigation (da/043–045)

- [ ] `src/dashboard/roleDashboardScope.ts` — dynamic dashboard lookup
- [ ] `src/navigation/roleNavigation.ts` — dynamic navigation tree
- [ ] `src/services/gabahService.ts` — refactored as app facade

### Verification
- `npm run test:ui` → dashboard + navigation tests pass

---

## 9. CI/CD (da/046–050)

- [ ] `.github/workflows/ci.yml` — lint, typecheck, test, build, migration check
- [ ] `.github/workflows/security.yml` — npm audit + security lint
- [ ] `scripts/vitest.config.ts`
- [ ] `scripts/vitest.setup.ts`
- [ ] `scripts/test/rbac-matrix.test.ts`
- [ ] `scripts/test/auth.test.ts`

### Verification
- Trigger CI on PR → all gates pass

---

## 10. Documentation (da/051–055)

- [ ] `CORE-ARCHITECTURE.md` (done)
- [ ] `DATABASE-DESIGN.md` (done)
- [ ] `ERD.md` (done)
- [ ] `AUTHENTICATION-AND-SESSION.md` (done)
- [ ] `DYNAMIC-RBAC.md` (done)
- [ ] `MODULE-AND-MENU-ENGINE.md` (done)
- [ ] `UI-UX-DESIGN-SYSTEM.md` (done)
- [ ] `SECURITY-BASELINE.md` (done)
- [ ] `TESTING-STRATEGY.md` (done)
- [ ] `CORE-IMPLEMENTATION-ROADMAP.md` (this file)
- [ ] `docs/v2/` — update existing V2 docs to reference Phase 1

---

## Commit Plan Summary

Branch: `phase1-foundation-reconstruction`

```
da/001–008: database layer (migrations + indexes)
da/009–018: config + infrastructure
da/019–024: authentication layer
da/025–028: RBAC layer
da/029–031: module/menu engine
da/032–036: application layer
da/037–042: frontend foundation (UI primitives)
da/043–045: dashboard + navigation
da/046–050: CI/CD
da/051–055: documentation
```

---

## Phase 1 Completion Criteria

Phase 1 is complete when:

- [ ] Architecture documented (CORE-ARCHITECTURE.md)
- [ ] Database design + ERD (DATABASE-DESIGN.md + ERD.md)
- [ ] Authentication & session designed and tested
- [ ] Dynamic RBAC designed and proven via testing
- [ ] Module/menu engine designed
- [ ] UI/UX foundation available
- [ ] Security baseline applied
- [ ] Automated tests running (unit + integration + RBAC matrix)
- [ ] Build succeeds
- [ ] Docker Compose runs
- [ ] No conflicts with V2 PRD
- [ ] No destructive legacy changes

---

## Risks

| Risk | Mitigation |
|---|---|
| DB migration failure | Additive only; dry run; CI test |
| Session invalidation breaks | CI test; `session-invalidate.ts` |
| RBAC change affects sessions | Test role change invalidation |
| UI changes break workflows | Feature flags; no legacy deletion |
| Tests drift from CI | Port scripts to vitest; CI test |
