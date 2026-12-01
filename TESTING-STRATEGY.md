> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# Testing Strategy — GABAH V2 (Phase 1)

> Complete testing foundation: unit, integration, API authorization, database,
> authentication, RBAC matrix, UI components, and E2E.

---

## 1. Testing Layers

| Layer | Purpose | Tool |
|---|---|---|
| Unit | Pure functions, services, authorization logic | vitest |
| Integration | Express routes + Postgres | vitest + supertest |
| API Authorization | RBAC matrix | vitest + DB fixture |
| Database | Schema + queries | vitest + test DB |
| Authentication | Login, session, password | vitest |
| UI Component | Components, states, a11y | vitest + @testing-library/react |
| E2E | Main flows | Playwright |

---

## 2. Unit Tests

### 2.1 Scope

- Pure functions (numbering, date parsing, validation)
- zod schemas
- Utility functions
- Domain rules

### 2.2 Example

```ts
// shared/domain/permission-matcher.test.ts
import { describe, it, expect } from 'vitest';
import { hasPermission } from './permission-matcher';

describe('hasPermission', () => {
  it('returns true when role has permission', () => {
    expect(hasPermission('asset:view', ['asset:view'])).toBe(true);
  });
  it('returns false when role lacks permission', () => {
    expect(hasPermission('asset:delete', ['asset:view'])).toBe(false);
  });
});
```

---

## 3. Integration Tests

### 3.1 Scope

- Express routes with a test PostgreSQL database
- Session creation + validation
- Permission checks
- Role change invalidation

### 3.2 Example

```ts
// server/app/health.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

describe('GET /health', () => {
  it('returns 200', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
  });
});
```

---

## 4. API Authorization (RBAC Matrix) Tests

These are the **core** tests. They test the full RBAC evaluation flow.

| Test | Setup | Expected |
|---|---|---|
| User without role | No user_roles | 403 on all endpoints |
| User with one role | One role + permissions | Access to role's resources |
| User with multiple roles | 2 roles + union perms | Union access |
| Inactive role | is_active = false | No access |
| Archived role | is_archived = true | No access |
| Expired assignment | role_expires_at in past | No access |
| Location-scoped user | location_scope = ['HO'] | 403 on out-of-scope location |
| Permission removed during active session | Revoke mid-session | Access continues until renewal |
| Permission added during active session | Grant mid-session | Access at renewal |
| Superadmin last admin | Only 1 active Superadmin | Cannot disable/archive |
| Superadmin recovery | 0 active Superadmin | Cannot archive remaining Superadmin |

### 4.1 Test script example

```ts
// scripts/test/rbac-matrix.test.ts
describe('RBAC Matrix', () => {
  it('deny by default: user without role cannot read assets', async () => {
    const user = await createUser({ roles: [] });
    const res = await request(app)
      .get('/api/assets/1')
      .set('Cookie', sessionCookies(user));
    expect(res.status).toBe(403);
  });

  it('allow: role with asset:view can read assets', async () => {
    const user = await createUser({ roles: ['viewer'] });
    const res = await request(app)
      .get('/api/assets/1')
      .set('Cookie', sessionCookies(user));
    expect(res.status).toBe(200);
  });
});
```

---

## 5. Authentication Tests

| Test | Expected |
|---|---|
| Valid login | Access + refresh token |
| Invalid password | 401 |
| Account locked | 403 + lockout message |
| Refresh expired access | New tokens (rotation) |
| Logout | Session revoked; subsequent requests 401 |
| Role change | Existing sessions revoked |
| Password reset | Token used; password hashed |
| No account enumeration | Same error for unknown user + wrong password |

---

## 6. Database Tests

| Test | Expected |
|---|---|
| Migration runs | `db:migrate:status` shows applied |
| FK constraint | Inserting invalid FK rejected |
| Composite unique | Duplicate key rejected |
| Data scope lookup | Returns correct rows |
| Location scope lookup | Returns correct rows |
| Session invalidation | `is_active = false` after revoke |

---

## 7. UI Component Tests

| Component | Tests |
|---|---|
| LoginPage | Login form submits; shows errors |
| Sidebar | Shows only user's menus; highlights active |
| DataTable | Pagination, sorting, empty state |
| ConfirmDialog | Open/close, confirm/cancel |
| Toast | Shows, auto-dismiss, dismissable |
| Form | Validation, success, error states |

---

## 8. E2E Tests (Playwright)

| Flow | Steps |
|---|---|
| Login → dashboard | Login, verify dashboard, verify sidebar |
| Role-based dashboard | Login as viewer; verify correct dashboard |
| Asset CRUD | Create, read, update, delete asset |
| Role management | Create role, grant permission, assign to user |
| Menu visibility | Disable menu; verify hidden |
| Session invalidation | Change role; verify old session revoked |

---

## 9. CI Test Suite

Every PR runs:

```
1. npm ci
2. npm run lint
3. npm run typecheck
4. npm run test:unit
5. npm run test:integration   (requires test DB)
6. npm run test:authz          (RBAC matrix)
7. npm run test:ui             (component tests)
8. npm run build
9. npm run db:migrate:status   (migration check)
```

---

## 10. Test Coverage Gate

| Package | Minimum coverage |
|---|---|
| Authorization logic | 90% lines |
| Auth service | 85% lines |
| Domain entities | 80% lines |
| All source | 60% lines (enforced, not necessarily strict) |

---

## 11. Test Scripts (inventory)

The V2 branch has 60+ manual test scripts. Port the relevant ones into `vitest`:

- `scripts/test/role-authorization.script.ts`
- `scripts/test/authorization.script.ts`
- `scripts/test/init-RBAC.script.ts`
- `scripts/test/login-no-role.script.ts`
- `scripts/role-authorization.script.ts`
- `scripts/user-authorization.script.ts`

---

## 12. Test Data Factory

```ts
// scripts/fixtures/factories.ts
export function createTestUser(overrides = {}) {
  return {
    username: `test-${Date.now()}`,
    email: `test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('password123', 12),
    ...overrides,
  };
}
```

---

## 13. Summary

| Layer | Tool | Runs |
|---|---|---|
| Unit | vitest | Every PR |
| Integration | vitest + supertest | Every PR |
| Authz matrix | vitest + DB | Every PR |
| Auth | vitest | Every PR |
| UI | @testing-library | Every PR |
| E2E | Playwright | Nightly + on-demand |
| DB | vitest + test DB | Every PR |
| Migrations | db-migrate | Every PR |
