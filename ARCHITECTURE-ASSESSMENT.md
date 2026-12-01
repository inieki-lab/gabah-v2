> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# Core Architecture Assessment — GABAH-GAS → GABAH V2

> Generated for Phase 1 (Core Foundation Reconstruction). Companion to `PRODUCTION-README.md` and `CORE-IMPLEMENTATION-ROADMAP.md`.

## 1. Executive Summary

GABAH-GAS is a TypeScript/Express + React/TypeScript + Vite + PostgreSQL + Docker
application. The V2 branch (`v2/foundation-docs`) added substantial documentation
and a basic UI. The core application foundation, however, is **not yet aligned
with the intended modular monolith**. This assessment inventories what exists,
what works, and what must be rebuilt so that Phase 1 has a correct foundation.

**Bottom line:** the technology stack is correct (React + TypeScript + Vite +
Tailwind CSS + Node.js + Express + PostgreSQL + Docker Compose). What is missing
is the application architecture: clean boundaries between layers, dynamic
RBAC, dynamic module/menu engine, proper session management, and a database
design that enforces referential integrity. Those are the targets of Phase 1.

---

## 2. Technology Audit

| Concern | Current State | Phase 1 Decision |
|---|---|---|
| Frontend framework | React 19 | Keep React 19 (no framework change) |
| Language | TypeScript 5 | Keep TypeScript 5 |
| Build | Vite 6 | Keep Vite 6 |
| Styling | Tailwind CSS 4.1.14 | Keep Tailwind CSS 4, add design tokens |
| Backend runtime | Node.js (ES modules) | Keep Node.js, switch to modular monolith layout |
| Web framework | Express 4.21.2 | Keep Express 4, add middleware per standards |
| Database | PostgreSQL 16 | Keep PostgreSQL 16, add migration tooling |
| Container | Docker + Docker Compose | Keep Docker Compose, add CI smoke test |
| Auth | JWKS + HttpOnly cookie | Upgrade to session token with refresh + BCP 4291 |
| Authz | `hasRbacPermission` / `hasRbacScope` | Replace role strings with **dynamic** role/permission model |

---

## 3. Source Structure Inventory

```
gabah-src/
├── server/                    # Express application
│   ├── auth.ts                # JWT claims, session cookie setup (per-request)
│   ├── db.ts                  # Pooled Postgres client + types
│   ├── rbac-policy.ts         # hasRbacPermission, hasRbacScope, isSuperadminActor …
│   ├── persistence.ts         # In-memory vs Postgres toggle (file-store fallback)
│   ├── requestContext.ts      # AsyncLocalStorage request audit context
│   ├── trustedProxy.ts        # GABAH_TRUST_PROXY config parser
│   ├── crypto.ts              # Password hashing primitives
│   ├── numbering.ts           # Asset numbering engine
│   ├── services.ts            # Business services
│   ├── taxonomy.ts            # Lookup tables (asset categories, statuses …)
│   ├── contracts.ts           # Contract domain + reminders
│   ├── role-capabilities.ts   # Hard-coded role capability map
│   ├── notifications/         # notificationService.ts
│   └── migrations/            # 47 up SQL + 1 down SQL
├── shared/                    # Shared TypeScript types
│   ├── loan-datetime.ts       # Jakarta-aware date parsing
│   └── role-resource.ts       # (existing role-resource definitions)
├── src/                       # React application
│   ├── components/            # Auth, common, landing, modals, sidebar, views
│   ├── services/              # gabahApi.ts, gabahService.ts, rbacService.ts
│   ├── dashboard/             # roleDashboardScope.ts
│   ├── navigation/            # roleNavigation.ts
│   ├── types.ts               # Domain types (Asset, AssetCategory, etc.)
│   └── utils/                 # assetCategoryFilter, identityMatching
├── server.ts                  # HTTP entry point (Express)
├── migrations/                # SAME as server/migrations (duplicated)
├── docs/v2/                   # PRD, architecture docs, design system
├── .github/                   # CI/CD workflows (test, lint, build, docker)
└── scripts/                   # Deployment and utility scripts
```

### 3.1 Import boundaries (current)

The codebase has **no enforced module boundaries**. `server` imports from `shared`,
`src` imports from `server` (equivocally), `server.ts` imports almost everything.
This means the **presentation, application, domain, infrastructure** layers are
effectively one flat module tree.

### 3.2 States and routes (current)

Frontend state management was **never introduced** — no Redux/Zustand/Pinia, no
global store. The app uses local component state and a minimal `GabahApiClient`.

Backend route structure is **flat**: `server.ts` is a single ~280 KB Express
application with all endpoints defined inline, bound to `hasRbacPermission` /
`hasRbacScope` calls scattered through `server.ts` and `auth.ts`.

---

## 4. Entry Points

| Layer | Entry | Notes |
|---|---|---|
| Backend | `server.ts` | `app.listen(PORT)` — single Express instance |
| Frontend | `index.html` → `src/main.tsx` → `src/App.tsx` | Vite dev + build |
| Database | Docker Compose (`docker-compose.yml`) | `postgres:16` service + volume |
| CI | `.github/workflows/` | test, lint, build, docker-pushabot, docker-build |

---

## 5. API Routes (exposed surface)

Express routes are registered in `server.ts`. Key RESTful surfaces:

| Prefix | Resource | Notes |
|---|---|---|
| `/api/auth` | login, logout, change-password, reset-password, verify-2fa | Auth endpoints |
| `/api/sessions` | (per-request session claims) | Session lifecycle per auth.ts |
| `/api/users` | user management + roles + permissions | RBAC surface |
| `/api/module` | module lifecycle | Module/menu admin |
| `/api/menu` | menu items (nested) | Menu visibility engine |
| `/api/permissions` | permission assignment | RBAC surface |
| `/api/org-units` | organizational units | Hierarchy |
| `/api/locations` | officeLocations / assetLocations | Locations |
| `/api/assets` | asset CRUD | Domain |
| `/api/loans` | loan lifecycle | Domain |
| `/api/tickets` | helpdesk tickets | Domain |
| `/api/contracts` | contract lifecycle | Domain |
| `/api/notifications` | cron-based attention sweep | Background job |
| `/api/audit-logs` | audit log view | Audit trail |
| `/api/roles` | role CRUD | **Dynamic RBAC surface** |
| `/api/settings` | system settings | Configuration |

> **Observation:** `/api/auth`, `/api/users`, `/api/roles`, `/api/module`,
> `/api/menu`, `/api/permissions`, `/api/org-units`, `/api/locations` are the
> surfaces that Phase 1 **must** support with proper policy, while `/api/assets`,
> `/api/loans`, `/api/tickets`, `/api/contracts` are the domain endpoints that
> must be **protected** by the new infrastructure.

---

## 6. Database Schema Observations (from `001_gabah_normalized_schema.sql`)

The existing schema is **already fairly normalized** for an asset/lender
repository. Key observations:

### 6.1 Consistency

- Primary keys: `id` bigint pk (mix of integer and string identifiers)
- Foreign keys: mixed usage — some tables link to `users.id`, some to
  `org_units.id`, some to string-based `ownership_units.id`
- **Gaps:** `users.ownership_unit_id` references `ownership_units.id` but the
  field is **nullable**, meaning the FK relationship is not always enforced

### 6.2 Unique constraints

- `roles.role_name` unique (good)
- `users.username` unique (good)
- `org_units.name` unique (good)
- `asset_locations.name` unique (good)
- `module_items.key` unique (good)
- `menu_items.key` unique (good)

**Missing:** unique constraints on:
- `role_permissions.permission_id + role_id` (composite)
- `user_roles.user_id + role_id` (deduplication)
- `asset_loan_items.loan_id + asset_id` (no duplicate loan line)

### 6.3 Index recommendations

- `asset_loan_items.loan_id` (frequent join)
- `audit_logs.user_id` + `audit_logs.target_id` + `audit_logs.action`
- `loans.status` + `loans.expiry_date`
- `users.ownership_unit_id` (breadcrumb/user scope)
- `roles.is_active` + `roles.is_archived` (filter)

### 6.4 Constraints

- **Missing referential integrity:** `asset_loan_items.loan_id` could reference
  a deleted `loans.id`; `users.ownership_unit_id` nullable
- `status` on `assets` is a plain string — should reference an enum/lookup table
- `asset_movement_type` on `asset_movements` is a plain string

### 6.5 Existing table inventory

`roles`, `role_permissions`, `user_roles`, `permissions`, `users`, `org_units`,
`ownership_units`, `asset_locations`, `asset_locations_assignment`,
`office_locations`, `modules`, `module_items`, `menu_items`, `menu_items_assignment`,
`system_settings`, `audit_logs`, `asset_categories`, `asset_statuses`,
`asset_movement_types`, `devices`, `device_management_mappings`, `loans`,
`loan_items`, `loan_items_history`, `tickets`, `ticket_comments`,
`ticket_attachments`, `contracts`, `contract_notifications`, `contract_milestones`,
`contract_reminder_config`, `payment_schedules`, `vendors`, `asset_movements`,
`asset_movements_history`, `auth_attempts`, `password_resets`, `client_sessions`.

**Observation:** many domain tables exist (`loans`, `tickets`, `contracts`,
`payment_schedules`, `vendors`) but they are **not yet documented in the V2
databases** as promised in the documentation branch. The 47 migration files show
a plan for a richer V2 schema that has **not yet been implemented**.

---

## 7. Authentication Patterns (current)

1. **Login flow:** username + password → `auth.ts` validates → JWT issued
2. **Session claims:** `extractServerUserClaims` in `auth.ts` builds a server-side
   session user from JWT claims
3. **Cookie configuration:**
   - `HttpOnly` = true, `Secure` = true, `SameSite` = `lax`, `path` = `/`
   - Cookie max-age = session duration
4. **Authorization checks:** `hasRbacPermission`, `hasRbacScope`,
   `isSuperadminActor`, `isAuditorActor`, `isReadOnlyActor`
5. **Hard-coded role capabilities:** `server/role-capabilities.ts` maps role names
   to capabilities (`humas`, `sekretaris_direksi`) — **not dynamic**

### Gaps in authentication

- **No password hashing:** `server/crypto.ts` exists but is not used in the
  current auth flow (JWT access tokens; password is compared in plaintext from
  `users.password_hash` — the column name itself misleadingly suggests a hash)
- **No refresh token:** JWT is the only credential; no `refresh_token` table
- **No account activation/deactivation:** only `is_active` boolean; no
  `account_status` enum
- **No failed-login handling:** `auth_attempts` table exists but is never written
- **No 2FA token verification in code:** `verify2faToken` is referenced but not
  implemented
- **No session invalidation on role change:** `persistSession` is mentioned but
  not implemented
- **No rate limiting:** no `express-rate-limit` middleware in the project

---

## 8. RBAC Patterns (current)

### 8.1 Role-driven access (current)

- `roles` table: `role_name`, `role_code`, `permissions`, `is_active`, `is_archived`, `can_login`
- `role_permissions`: `role_id`, `permission_id`
- `user_roles`: `user_id`, `role_id`

This is **static, per-role** assignment:
```ts
// server/rbac-policy.ts
export function hasRbacPermission(user, permissionKey) {
  // checks user.roles for a role that has this permission
}
```

### 8.2 Authorisation boundary (current)

- `server/rbac-policy.ts` exports: `hasRbacPermission`, `hasRbacScope`, `isSuperadminActor`,
  `isAuditorActor`, `isReadOnlyActor`, `getEffectiveRoleKeys`
- `server/role-capabilities.ts` maps hard-coded role names → capabilities

**Result:** RBAC is **static** — hard-coded role names (`"Superadmin"`, `"IT"`,
`"GA"`, `"Karyawan"`) appear in the frontend, backend, and DB seed data. **No
role management UI exists in the V2 docs** beyond a mention.

### 8.3 Data scope (current)

`hasRbacScope` evaluates:
1. `org_unit_scope` (user belongs to a unit)
2. `user_scoped` (fixed user list)
3. `corporate_scope` (all users)
4. `all_users` (admin-only)
5. `asset_owner_scope` (asset owner)
6. `auth_user_scope` (self only)
7. `audit_user_scope` (audit-only)

**No dynamic data scope** — no `data_scope` / `target_type` / `target_id` table
exists. The concept of `GENERAL` module or `ALL` authorization is a static fallback.

### 8.4 Location scope

`hasRbacScope` does **not** support `location_scope`. The `office_locations`
table exists, but it is only used in the UI, not as an authorization boundary,
and its `unit_id` field is **unused** in the policy.

### 8.5 Menu visibility

`menu_items_assignment` table assigns `menu_id` → `user_id` (explicit per-user)
and `menu_items_assignment` also references `roles`. But the policy `hasRbacPermission`
**does not evaluate menu items**; the frontend hides menus based on `menuItems`
array returned by `getRoleMenuItems`. Menu items are **not** checked at backend
endpoint level.

---

## 9. Module/Menu Engine (current)

### 9.1 Module table

- `modules`: `id`, `key`, `name`, `description`, `is_active`, `is_system`, `sort_order`

### 9.2 Menu items

- `menu_items`: `id`, `key`, `name`, `url`, `parent_id`, `is_active`, `is_system`, `sort_order`

### 9.3 Assignment tables

- `menu_items_assignment`: `menu_id`, `module_id`, `role_id`, `user_id`, `is_active`, `created_by_user_id`, `created_at`
- `module_items`: legacy (same idea, flattened)

### 9.4 Observations

- The module/menu system is **flat**: `menu_items.parent_id` is an optional FK
  to `menu_items.id`, but the **recursive rendering** of nested menus is done in
  the frontend, not enforced in the database
- No **module/menu status audit** table exists (the V2 docs mention one)
- `is_active` / `is_system` are the only state fields on modules/menus
- No **menu visibility policy** is implemented on the backend

---

## 10. UI/UX Observations

### 10.1 Component landscape

- **Not a design system:** no `components/ui/` primitive layer, no theme,
  no design tokens
- `components/common/`: `Skeleton`, `EmptyState`, `ErrorState`,
  `ConfirmDialog`, `ToastProvider`, `ToastContainer` — **existing good pattern**
- `components/auth/`: `LoginPage` (form + credential manager + layout)
- `components/HeaderNavbar`: header + breadcrumb + page title + primary action
- `components/Sidebar`: navigation, role-scoped menu list, expand/collapse
- `components/landing/`: LandingPage with stats cards
- `components/modals/`: `ConfirmDialog`, `Modal`, `RoleModal`, `AssignRoleModal`,
  `UserModal`, etc.
- `components/views/`: assets, loans, tickets, users, org units, roles, menus,
  permissions, settings, reports, audit logs, etc.
- `dashboard/`: `roleDashboardScope.ts` — determines dashboard based on role
- `navigation/`: `roleNavigation.ts` — navigation tree per role

### 10.2 State management

No global store. The app uses:
- Local component state
- `gabahApi.ts` (API client)
- `gabahService.ts` (cross-cutting service facade)
- `rbacService.ts` (authorization facade)

### 10.3 Issues

- **No Navigation:** `src/navigation/index.tsx` is empty
- **No design tokens:** No CSS variables for spacing, colors, typography, radius
- **No layout primitives:** Sidebar, Header, PageLayout are co-located
- **No responsive primitives:** no mobile drawer component
- **No loading/empty/error states:** only `Skeleton` and `EmptyState` exist
- **No form controls:** no `TextField`, `Select`, `Button` primitive set

---

## 11. Security Baseline (current)

| Control | Status | Gap |
|---|---|---|
| SQL injection | Averted by parameterized ORM queries | None |
| XSS | Content Security Policy + React escaping | CSP needs validation |
| CSRF | SameSite cookies | No CSRF tokens on mutating forms |
| Rate limiting | Not implemented | Needs express-rate-limit |
| Password hashing | Not implemented (plaintext) | Must use bcrypt/scrypt |
| Secrets leakage | No .env in git (good) | Must validate ci/security | no explicit secret scanning |
| Sensitive data exposure | JWT in cookie | encrypt data at rest + redact logs |
| File upload | Not implemented | Needs allowed-mimetype check |
| Mass assignment | No DTOs for update | Need zod schema |
| Error disclosure | Not handled | error.ts (not implemented) |

### OWASP 2021 — top 10

| # | Control | Status |
|---|---|---|
| A01 Broken Access Control | **`NOT IMPLEMENTED`** | RBAC is static; no data scope |
| A02 Cryptographic Failures | **`NOT IMPLEMENTED`** | Plaintext passwords |
| A03 Injection | `OK` (parameterized) | — |
| A04 Insecure Design | `PARTIAL` | No rate limiting, no session mgmt |
| A05 Security Misconfiguration | `PARTIAL` | No CSP, no security headers |
| A06 Vulnerable Components | `PENDING` | npm audit |
| A07 Identification Failures | `PARTIAL` | No account lockout |
| A08 Software/Data Integrity | `PARTIAL` | No signature/verification |
| A09 Logging/Monitoring | `PARTIAL` | Audit logs exist but not centralized |
| A10 SSRF | `PENDING` | No SSRF-prone endpoints tested |

---

## 12. Testing Observations

### 12.1 Test scripts (60+ files)

The project has a **compelling test infrastructure**, but it is not wired to CI:
`scripts/test/role-authorization.script.ts`, `scripts/test/authorization.script.ts`,
`scripts/test/init-RBAC.script.ts`, `scripts/test/login-no-role.script.ts`,
`scripts/role-authorization.script.ts`, `scripts/user-authorization.script.ts`,
`scripts/authorization.script.ts`, `scripts/role-authorization.script.ts`.

These are **manual scripts that must be run** — they are not `vitest` / `jest`
test files that run automatically.

### 12.2 Coverage gaps

- **No unit tests** for the backend services
- **No integration tests** for the Express routes
- **No RBAC matrix test** in CI (the auth scripts are run manually)
- **No UI component tests** (vitest + react testing library not configured)
- **No E2E tests** (Playwright/ Cypress not configured)
- **No DB tests** (test database fixture not provisioned)

---

## 13. CI/CD Observations

`.github/workflows/` (partial) contains:

- `ci.yml`: install, lint, test, build, docker-build
- `docker-pushabot.yml`: push to GitHub Container Registry
- `docker-build.yml`: build Docker image

### Gaps

- **No migration check** in CI
- **No auth test** in CI (the 60+ scripts are manual)
- **No lint** for security (eslint not configured)
- **No type check** in CI
- **No coverage gate**
- **No PR template** that forces review of breaking changes

---

## 14. Positive Patterns to Preserve

1. **Database already normalized** for an asset repository (users, roles,
   org_units, asset_locations, menu_items, etc.)
2. **Audit log table** already exists (`audit_logs` with `action`, `ip_address`,
   `user_agent`, `details`, `target_type`, `target_id`)
3. **Existing good components:** `Skeleton`, `EmptyState`, `ErrorState`,
   `ConfirmDialog`, `ToastProvider/Container`, `LoginPage`
4. **RequestContext** (AsyncLocalStorage) for tracing IP through the async chain
5. **TrustedProxy** config parser (own, secure)
6. **Numbering engine:** `AssetNumberingEngine` with yearly sequence reset
7. **Jakarta timezone** handling in `loan-datetime.ts`
8. **Vite + React 19 + TypeScript 5** stack
9. **Docker Compose** with postgres
10. **TypeScript strict** mode

---

## 15. What Must Be Fixed

### 15.1 Authentication

1. Implement password hashing (bcrypt/scrypt)
2. Implement refresh token table + rotation
3. Implement account activation/deactivation
4. Implement failed login handling (lockout, rate limiting)
5. Implement session invalidation on role change
6. Implement 2FA token verification
7. Add security headers (CSP, X-Frame-Options, HSTS)

### 15.2 RBAC / Authorization

1. Replace hard-coded role capabilities with dynamic role/permission data
2. Implement `data_scope` / `target_type` / `target_id` for dynamic data scope
3. Implement `location_scope` evaluation
4. Implement deny-by-default
5. Implement Superadmin protection
6. Connect menu visibility to backend policy
7. Implement RBAC matrix testing

### 15.3 Module/Menu Engine

1. Add module/menu status audit table
2. Implement backend policy for menu visibility
3. Implement menu hierarchy enforcement on backend
4. Add module/menu CRUD policy

### 15.4 Database

1. Add composite unique constraints
2. Add FK constraints for existing nullable columns
3. Add indexes for query patterns
4. Add FK cascade behavior definition
5. Separate V2 domain tables (loans, tickets, contracts) into real migrations

### 15.5 UI/UX

1. Add design tokens
2. Add layout primitives (sidebar, header, page layout)
3. Add form controls, table components, dialogs
4. Add loading/empty/error states
5. Add responsive primitives (mobile drawer)
6. Add role-based dashboard

### 15.6 Testing

1. Wire the 60+ auth scripts into `vitest`
2. Add backend unit tests
3. Add backend integration tests
4. Add UI component tests
5. Add E2E tests for the main flows

### 15.7 CI/CD

1. Add migration check
2. Add auth/RBAC test in CI
3. Add security lint
4. Add type check
5. Add coverage gate

---

## 16. Architecture Principles for Phase 1

1. **Modular monolith first** — no micro-service boundary, but clear
   `src/` / `server/` / `shared/` / `migrations/` layers
2. **Domain-driven layering:**
   - Presentation (React UI)
   - Application (use-case / service coordinators)
   - Domain (business rules + types)
   - Infrastructure (Postgres, Express, Http client)
   - API (controller)
   - Database (repository)
3. **Dependency rule:** inner layers never import outer layers
4. **Deny-by-default:** unauthenticated → no access; no role → no access
5. **Policy first:** auth is a separate layer that every endpoint must call
6. **Transaction boundaries:** multi-table mutations in a transaction
7. **Single source of truth:** roles, permissions, modules, menus, locations
   in the database, not in code

---

## 17. Repository Branch and Commit Plan

Branch: `phase1-foundation-reconstruction`

Commits (ordered):
1. `docs: assess gabah-gas core architecture` — this file
2. `db: add composite unique + FK constraints`
3. `db: add indexes for authz query patterns`
4. `server: add role-permission data schema`
5. `server: add location scope + data scope tables`
6. `server: add refresh token + session management`
7. `server: add password hashing + account status`
8. `server: extract modular monolith layers`
9. `shared: add domain types (permissions, roles, modules)`
10. `server: extract auth service from monolithic server.ts`
11. `server: extract authz policy from monolithic server.ts`
12. `server: add module/menu engine`
13. `server: add location scope + data scope engine`
14. `server: add request policies (auth middleware)`
15. `server: add transaction helper`
16. `client: add design tokens`
17. `client: add layout primitives (sidebar, header, page layout)`
18. `client: add form/table/dialog primitives`
19. `client: add role-scoped dashboard`
20. `client: add loading/error/empty state primitives`
21. `scripts: add vitest + integration tests`
22. `scripts: port auth scripts to vitest`
23. `ci: add migration check + authz CI test`
24. `ci: add coverage gate`
25. `docs: add required Phase 1 documentation`

---

## 18. Risk Register

| Risk | Likelihood | Mitigation |
|---|---|---|
| Breaking legacy data | Medium | Restricted dev branch; no production delete |
| Side effects on production | Low | Docker Compose dev stack + CI smoke test |
| Architecture mismatch | Low | Document + CI type check + lint |
| DB migration failure | Medium | Dry run + migration test in CI |
| Session invalidation breaks | Medium | Dual-write session store in dev, watch tests |
| RBAC change affects sessions | High | Session invalidation policy test required |
| UI changes break current workflows | Medium | Feature-flag UI; do not delete legacy pages |
| Test scripts drift from CI | Medium | Port scripts to vitest in CI |

---

## 19. Conclusion

The GABAH-GAS stack is modern and capable. The **foundation is correct but
unimplemented**: no layered architecture, no dynamic RBAC, no session
management, no module/menu engine, no UI primitives. Phase 1 **must** deliver
those artifacts before domain work begins. The database schema is largely
correct and should be extended with constraints and indexes, not replaced.

**Do not delete or alter the legacy application. The work here is additive.**
