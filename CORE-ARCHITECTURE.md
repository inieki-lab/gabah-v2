> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# Core Architecture Proposal — GABAH V2 (Phase 1)

> Modular Monolith + Clean Layers + Dynamic RBAC Foundation

This proposal defines the **Core Application Foundation** for GABAH V2, preserving the existing stack (React, TypeScript, Vite, Tailwind CSS, Node.js, Express, PostgreSQL, Docker Compose) while introducing:

1. **Modular monolith layers** with enforced boundaries
2. **Dynamic RBAC** (role, permission, data scope, location scope)
3. **Session management** with refresh, expiration, invalidation
4. **Module/menu engine** with visibility policy
5. **UI/UX foundation** (design tokens, layout primitives, form/table/dialog components)
6. **Testing foundation** (unit, integration, authz, DB, E2E)

---

## 1. Layered Architecture (Modular Monolith)

Dependencies point **inward** — the core never depends on the outside.

```
┌──────────────────────────────────────────────┐
│  Presentation Layer (Frontend)               │
│  React 19 + TypeScript 5 + Vite + Tailwind   │
│  Design tokens → Layout primitives → Views   │
└───────────────────────┬──────────────────────┘
                        │ HTTP (fetch / SSR)
┌───────────────────────┴──────────────────────┐
│  API Layer (Express)                         │
│  Routes → Controllers → Request Policies     │
│  Response format + validation (zod)          │
└───────────────────────┬──────────────────────┘
                        │ DB / Auth / Mail / File
┌───────────────────────┴──────────────────────┐
│  Infrastructure Layer                        │
│  Postgres (pg) + Session store + Password    │
│  hashing (bcrypt) + Numbering + Audit logger │
└───────────────────────┬──────────────────────┘
                        │ Business rules
┌───────────────────────┴──────────────────────┐
│  Application / Use-case Layer                │
│  Services (units of work, transacting)       │
└───────────────────────┬──────────────────────┘
                        │ Entity rules
┌───────────────────────┴──────────────────────┐
│  Domain Layer                                │
│  Entities (User, Role, Permission, Module,   │
│  Menu, Location, DataScope, AuditEntry)      │
└──────────────────────────────────────────────┘
```

### Layer responsibilities

| Layer | Responsibility | Owns |
|---|---|---|
| **Presentation** | React components, routing, state, API client | UI only |
| **API** | Express routes, controllers, request validation, response format | HTTP concerns |
| **Infrastructure** | Postgres client, session store, password hashing, authz adapter | DB queries, tokens |
| **Application** | Use-case services, transactions, orchestrating domain entities | Business workflows |
| **Domain** | Entities, value objects, domain events, business rules | Business logic only |

### Import rules (enforced by lint + CI)

```
src/   → server/ (never)
shared/→ client/ + server/
server/→ migrations/ (read-only), shared/
migrations/→ server/ (read-only)
```

---

## 2. Folder Structure

```
gabah-src/
├── server/                          # Backend modular monolith
│   ├── app/                         # Express app factory (no side effects)
│   │   ├── routes.ts
│   │   └── policy.ts                # Request policies (authz)
│   ├── auth/                        # Authentication domain
│   │   ├── schema.ts                # Auth zod schemas
│   │   ├── service.ts               # Login, logout, refresh, reset
│   │   └── repository.ts            # session + password persistence
│   ├── authorization/               # Dynamic RBAC + scope engine
│   │   ├── policy.ts                # hasRbacPermission, hasRbacScope
│   │   ├── matcher.ts               # Role + Permission + Scope matching
│   │   ├── repository.ts            # role/permission/menu/data-scope queries
│   │   └── session-invalidate.ts    # Invalidate sessions on role change
│   ├── module-menu/                 # Module/menu engine
│   │   ├── service.ts               # module/menu CRUD + assignment
│   │   └── repository.ts
│   ├── domain/                      # Domain entities (pure TS)
│   │   ├── user.entity.ts
│   │   ├── role.entity.ts
│   │   ├── permission.entity.ts
│   │   ├── module.entity.ts
│   │   ├── menu.entity.ts
│   │   ├── location.entity.ts
│   │   ├── datascope.entity.ts
│   │   └── audit.entity.ts
│   ├── application/                 # Use-case services
│   │   ├── user.use-case.ts
│   │   └── ...
│   ├── infrastructure/              # DB, redis, mail, file
│   │   ├── db.ts                    # pooled client (shared)
│   │   ├── password.ts              # bcrypt
│   │   ├── session-store.ts         # session persistence
│   │   └── logger.ts                # structured JSON logger
│   ├── adapters/                    # Express-compatible adapters
│   │   ├── express-middleware.ts    # passport/session middleware
│   │   └── response.ts              # standard response format
│   ├── migrations/                  # 47+ SQL migrations (additions only)
│   ├── config/                      # env config + validation
│   ├── types.ts                     # shared Express + Postgres types
│   └── server.ts                    # only: create app + listen (thin)
├── shared/                          # Shared pure TS (domain DTOs, types)
│   ├── domain/                      # User, Role, Permission, Module, Menu, Location, DataScope
│   ├── validation.ts                # zod schemas (shared)
│   └── types.ts
├── src/                             # Frontend
│   ├── components/
│   │   ├── ui/                      # Design primitives (Button, TextField, Select, Table, Dialog, Toast)
│   │   ├── layout/                  # Sidebar, Header, PageLayout, ResponsiveDrawer
│   │   ├── common/                  # Skeleton, EmptyState, ErrorState, ConfirmDialog, Toast
│   │   └── views/                   # role-scoped views
│   ├── dashboard/                   # roleDashboardScope.ts (dynamic)
│   ├── navigation/                  # roleNavigation.ts (dynamic)
│   ├── services/                    # gabahApi, gabahService, rbacService
│   ├── styles/                      # designTokens.css, global styles
│   ├── types.ts                     # domain types (shared with server via shared/)
│   └── main.tsx
├── shared/                          # Domain DTOs shared by client + server
├── docs/                            # Phase 1 documents
├── scripts/
│   ├── vitest.config.ts
│   ├── vitest.setup.ts
│   ├── test/authz/                  # RBAC matrix tests
│   ├── test/integration/            # Express + Postgres integration
│   └── test/ui/                     # Component tests (if needed)
├── .github/workflows/
│   └── ci.yml                       # migration check, authz CI, coverage gate
└── migrations/                      # Same as server/migrations
```

---

## 3. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Files | `kebab-case.ts` | `auth-service.ts` |
| Interfaces | `PascalCase` (T-optional) | `User`, `RoleAssignment` |
| Types | `PascalCase` | `PermissionKey` |
| Variables | `camelCase` | `userId` |
| Constants | `UPPER_SNAKE_CASE` | `DEFAULT_PAGINATION_LIMIT` |
| DB columns | `snake_case` | `is_active`, `role_id` |
| DB tables | `snake_case_plural` | `role_permissions`, `audit_logs` |
| Routes | `kebab-case` | `/api/roles`, `/api/locations/:locationId` |
| Enums | `PascalCase` | `AssetStatus` |
| Middleware | `camelCase` | `authenticateRequest` |
| Tests | `*.test.ts` / `*.test.tsx` | `auth-service.test.ts` |

### API response format (standard)

```ts
// Success
{ success: true; data: T; meta?: { pagination: { page, limit, total } }; }

// Error
{ success: false; error: { code: string; message: string; details?: unknown }; }
```

---

## 4. Import Boundaries

| Layer | Can import from |
|---|---|
| `presentation` (React `src/`) | `shared/`, `server/` (`adapters/`, `infrastructure/`), `application/`, `domain/` |
| `api` (Express `server/app/`) | `domain/`, `application/`, `infrastructure/`, `auth/`, `authorization/` |
| `application` | `domain/` only |
| `domain` | nothing (pure TS) |
| `infrastructure` | `domain/`, `config/` |
| `migrations` | `infrastructure/` (read-only) |

**Rule:** inner layers never import outer layers. Violations detected by ESLint + CI.

---

## 5. Error Handling

```ts
// 1. Validation error (400)
{ success: false; error: { code: 'VALIDATION_ERROR', message: '…', details: [ { field, message } ] } }

// 2. Authentication error (401)
{ success: false; error: { code: 'UNAUTHENTICATED', message: 'Please re-authenticate.' } }

// 3. Authorization error (403)
{ success: false; error: { code: 'FORBIDDEN', message: 'You do not have permission for this resource.' } }

// 4. Not found (404)
{ success: false; error: { code: 'NOT_FOUND', message: 'Resource not found.' } }

// 5. Conflict (409)
{ success: false; error: { code: 'CONFLICT', message: 'The resource state conflicts with the request.' } }

// 6. Business rule (422)
{ success: false; error: { code: 'UNPROCESSABLE_ENTITY', message: 'The request cannot be completed due to a business rule.' } }

// 7. Server error (500) — generic, never expose internals
{ success: false; error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } }
```

- **Never** expose stack traces to the client
- **Never** expose SQL errors or DB internals
- **Log** full details server-side with request ID
- **HTTP 429** for rate limits

---

## 6. Logging

- Structured JSON logs with request ID
- Fields: `timestamp`, `level`, `requestId`, `ip`, `userId`, `route`, `statusCode`, `durationMs`, `component`
- Never log passwords, tokens, or secrets
- Audit logs are a separate secure table (read-only to most users)

---

## 7. Validation

- **zod** for all request validation (server + shared)
- Validation runs **before** authorization
- DTOs for update/create are explicit; no mass assignment

---

## 8. Configuration Management

Environment variables via `dotenv` + a `config.ts` that validates and errors at startup if required variables are missing:

```ts
// config.ts
export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  db: {
    connectionString: process.env.DATABASE_URL!,
    poolSize: Number(process.env.DB_POOL_SIZE) || 10,
  },
  session: {
    cookieName: process.env.GABAH_SESSION_COOKIE || 'gabah_session',
    cookieMaxAgeSec: Number(process.env.GABAH_SESSION_TTL_SEC || 86400),
    refreshCookieMaxAgeSec: Number(process.env.GABAH_REFRESH_TTL_SEC || 604800),
    secret: process.env.GABAH_JWT_SECRET!,
  },
  auth: {
    defaultSessionExpiryHours: Number(process.env.GABAH_DEFAULT_SESSION_HOURS || 24),
  },
  security: {
    csp: process.env.GABAH_CSP || "default-src 'self'",
    allowedOrigins: (process.env.GABAH_ALLOWED_ORIGINS || 'http://localhost:5173').split(','),
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
};
```

---

## 9. Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | yes | — | PostgreSQL connection |
| `PORT` | no | `4000` | Server port |
| `NODE_ENV` | no | `development` | `development` \| `production` |
| `GABAH_JWT_SECRET` | yes | — | Session token secret |
| `GABAH_SESSION_TTL_SEC` | no | `86400` | Access token max age |
| `GABAH_REFRESH_TTL_SEC` | no | `604800` | Refresh token max age |
| `GABAH_TRUST_PROXY_AS` | no | `1` | Number of trusted proxies |
| `GABAH_CSP` | no | `default-src 'self'` | Content-Security-Policy |
| `GABAH_ALLOWED_ORIGINS` | no | `http://localhost:5173` | CORS origins |
| `REDIS_URL` | no | `redis://localhost:6379` | Session store |
| `GABAH_LOG_LEVEL` | no | `info` | logging level |
| `GABAH_DEFAULT_SESSION_HOURS` | no | `24` | Default user session |

---

## 10. API Response Format

All endpoints return the same envelope:

```ts
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; details?: any };
  meta?: { pagination: { page: number; limit: number; total: number } };
}
```

### Common status codes

| Code | Meaning |
|---|---|
| 200 | Success (GET) |
| 201 | Created (POST) |
| 204 | No content (DELETE) |
| 400 | Validation error |
| 401 | Unauthenticated |
| 403 | Forbidden (no permission/scope) |
| 404 | Not found |
| 409 | Conflict |
| 422 | Unprocessable entity (business rule) |
| 429 | Too many requests |
| 500 | Internal server error |

---

## 11. Database Transactions

Multi-table operations **must** run in a transaction:

```ts
await db.transaction(async (trx) => {
  const user = await trx('users').insert({ ... }).returning();
  await trx('user_roles').insert({ user_id: user.id, role_id: roleId });
  return user;
});
```

---

## 12. Type Safety

- Strict TypeScript (`"strict": true`)
- Shared domain types in `shared/domain/`
- No `any` without a comment (ESLint rule `no-explicit-any`)
- Zod schemas as the single source of truth for request/response

---

## 13. Dependency Management

- `package.json` + `pnpm` or `npm` with lockfile
- `npm audit` — blocking in CI
- Version pinning for production dependencies
- `npm shrinkwrap` / `pnpm.lock` committed

---

## 14. Migration Strategy

- **Additive only** — never drop columns or tables
- Each migration is a single SQL file with version + description
- Migrate in production with a dry-run flag
- CI runs `db-migrate up --dry-run` to catch errors

---

## 15. Frontend Scaffolding

### Design tokens (CSS variables)

```css
:root {
  /* Colors */
  --color-bg: #ffffff;
  --color-bg-elevated: #f8fafc;
  --color-text-primary: #0f172a;
  --color-text-secondary: #475569;
  --color-border: #e2e8f0;
  --color-primary: #0f766e;
  --color-primary-hover: #115e59;
  --color-danger: #b91c1c;
  --color-warning: #b45309;
  --color-success: #15803d;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  /* Border radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  /* Typography */
  --font-sans: 'Inter', system-ui, sans-serif;
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;

  /* Z-index */
  --z-dropdown: 100;
  --z-sidebar: 200;
  --z-modal: 300;
  --z-toast: 400;
}
```

### Layout primitives

```
components/layout/
  PageLayout.tsx       # header + sidebar + main + footer
  Sidebar.tsx          # role-scoped nav, collapsible
  Header.tsx           # user menu, breadcrumb, page title, actions
  ResponsiveDrawer.tsx # mobile drawer for sidebar
```

### Form primitives

```
components/ui/
  Button.tsx
  TextField.tsx
  Select.tsx
  Checkbox.tsx
  Table.tsx
  TablePagination.tsx
  Dialog.tsx
  Modal.tsx
  Toast.tsx
  Skeleton.tsx
  EmptyState.tsx
  ErrorState.tsx
  ConfirmDialog.tsx
```

### State management

- Use a lightweight global store (Zustand or Jotai) for:
  - Auth state (user, token, session expiry)
  - UI state (sidebars, toasts)
  - Global filters
- No global store for sensitive data; each view fetches its own data

---

## 16. Dashboard Home

Role-based dashboard assignment:

| Role | Dashboard |
|---|---|
| Superadmin | System overview (assets, loans, users, roles, audit) |
| Role A | Primary domain view |
| Role B | Primary domain view |
| … | Each role → configurable dashboard via `role_dashboard` table |

Configured per role in the database (`role_dashboard` table: `role_id`, `dashboard_key`).

---

## 17. Summary of Deliverables

The core foundation delivers:

- [ ] **Modular monolith** folder structure with enforced boundaries
- [ ] **API response envelope** + standard errors
- [ ] **Password hashing** (bcrypt/scrypt)
- [ ] **Session management** (access + refresh, TTL, invalidation)
- [ ] **Dynamic RBAC** (role + permission + data scope + location scope)
- [ ] **Module/menu engine** with visibility policy
- [ ] **Database constraints** (composite unique, FK, indexes)
- [ ] **Transaction helper**
- [ ] **Testing foundation** (unit, integration, authz matrix, E2E via Playwright)
- [ ] **CI** (lint, test, build, migration check, coverage gate)
- [ ] **UI/UX foundation** (design tokens, layout primitives, form/table/dialogs)

---

## 18. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Breaking legacy data | Additive DB only; dev container |
| Session invalidation breaks | Session-store flag + CI test |
| RBAC change affects sessions | `session-invalidate.ts` + test |
| UI changes break workflows | Feature flags + no deletion |
| Migration failure | Dry-run + CI test |
