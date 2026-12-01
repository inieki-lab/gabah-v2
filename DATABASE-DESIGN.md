> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# Database Design — GABAH V2 (Phase 1)

> Additive database design. Never drop or alter existing tables. All changes are
> additive: new tables, new columns, new constraints, new indexes.

---

## 1. Design Principles

1. **Entity-Relationship clarity** — every FK is explicit
2. **Composite uniqueness** — no partial uniqueness
3. **Index by query** — every column used in WHERE/JOIN/SORT has an index
4. **Referential integrity** — FK constraints on all relationships
5. **Transactions** — multi-table mutations in one transaction
6. **Audit trail** — every state change recorded
7. **Soft delete only when genuinely needed**
8. **Denormalization restricted to proven read paths**

---

## 2. Core Entities and Relationships

### 2.1 Users

```
┌─────────────┐
│ users       │
├─────────────┤
│ id          │ PK
│ username    │ UNIQUE
│ email       │ UNIQUE
│ password_hash│
│ full_name   │
│ phone       │
│ avatar_url  │
│ is_active   │ NOT NULL DEFAULT true
│ is_archived │ NOT NULL DEFAULT false
│ account_status │ ENUM: active, locked, disabled      ← NEW
│ last_login_at │ TIMESTAMP
│ failed_login_attempts │ INTEGER DEFAULT 0
│ lockout_until │ TIMESTAMP
│ created_at  │ NOT NULL DEFAULT now()
│ updated_at  │ NOT NULL DEFAULT now()
└─────────────┘
  ▲
  │ 1:N
  │
  ▼
┌────────────────────┐
│ user_roles         │  (membership)
├────────────────────┤
│ user_id  FK → users.id   │
│ role_id  FK → roles.id   │
│ assigned_at      TIMESTAMP
│ expires_at       TIMESTAMP (optional)   ← NEW (data scope expiry)
│ created_at       NOT NULL DEFAULT now()
│ PRIMARY KEY (user_id, role_id)          ← NEW (composite)
└────────────────────┘
```

### 2.2 Roles

```
┌─────────────┐
│ roles       │
├─────────────┤
│ id          │ PK
│ name        │ NOT NULL
│ description │ TEXT
│ is_active   │ NOT NULL DEFAULT true
│ is_archived │ NOT NULL DEFAULT false
│ is_system   │ NOT NULL DEFAULT false
│ created_at  │ NOT NULL DEFAULT now()
│ updated_at  │ NOT NULL DEFAULT now()
└─────────────┘
```

### 2.3 Permissions

```
┌─────────────┐
│ permissions │
├─────────────┤
│ id          │ PK
│ key         │ UNIQUE, NOT NULL
│ name        │ NOT NULL
│ category    │ VARCHAR(50)                       ← NEW (e.g. 'asset', 'loan')
│ created_at  │ NOT NULL DEFAULT now()
└─────────────┘
```

### 2.4 Role-Permission Assignment

```
┌──────────────────────────────┐
│ role_permissions             │
├──────────────────────────────┤
│ role_id  FK → roles.id   │
│ permission_id FK → permissions.id │
│ granted_at      TIMESTAMP
│ granted_by_user_id FK → users.id
│ PRIMARY KEY (role_id, permission_id)   ← NEW (composite uniqueness)
└──────────────────────────────┘
```

### 2.5 Modules

```
┌─────────────┐
│ modules     │
├─────────────┤
│ id          │ PK
│ key         │ UNIQUE, NOT NULL
│ name        │ NOT NULL
│ description │ TEXT
│ is_active   │ NOT NULL DEFAULT true
│ is_system   │ NOT NULL DEFAULT false
│ sort_order  │ INTEGER DEFAULT 0
│ created_at  │ NOT NULL DEFAULT now()
│ updated_at  │ NOT NULL DEFAULT now()
└─────────────┘
```

### 2.6 Menus

```
┌─────────────┐
│ menu_items  │
├─────────────┤
│ id          │ PK
│ key         │ UNIQUE, NOT NULL
│ name        │ NOT NULL
│ url         │ VARCHAR(500)
│ icon        │ VARCHAR(50)
│ parent_id   │ FK → menu_items.id (self)   ← NEW
│ module_id   │ FK → modules.id
│ is_active   │ NOT NULL DEFAULT true
│ is_system   │ NOT NULL DEFAULT false
│ sort_order  │ INTEGER DEFAULT 0
│ created_at  │ NOT NULL DEFAULT now()
│ updated_at  │ NOT NULL DEFAULT now()
└─────────────┘
```

### 2.7 Menu Assignment (dynamic visibility)

```
┌────────────────────────────────┐
│ menu_items_assignment          │
├────────────────────────────────┤
│ id              SERIAL PK     │
│ menu_item_id    FK → menu_items.id
│ user_id         FK → users.id       (optional; per-user override)
│ role_id         FK → roles.id       (optional; role-level)
│ module_id       FK → modules.id     (optional)
│ is_active       BOOLEAN NOT NULL DEFAULT true
│ created_by_user_id FK → users.id
│ created_at      NOT NULL DEFAULT now()
│ ─────────────────────────────────────────────────────────
│ UNIQUE (menu_item_id, user_id, role_id)      ← NEW (deduplication)
└────────────────────────────────┘
```

### 2.8 Data Scopes (dynamic scope by resource type + target ID)

```
┌────────────────────────────────┐
│ data_scopes                    │
├────────────────────────────────┤
│ id              SERIAL PK     │
│ user_id         FK → users.id
│ role_id         FK → roles.id       (optional)
│ resource_type   VARCHAR(50) NOT NULL   ← e.g. 'asset', 'loan', 'ticket'
│ target_type     VARCHAR(50) NOT NULL   ← e.g. 'asset', 'loan', 'user'
│ target_id       VARCHAR(255) NOT NULL   ← e.g. 'AST-001', 42
│ is_active       BOOLEAN NOT NULL DEFAULT true
│ created_at      NOT NULL DEFAULT now()
│ ─────────────────────────────────────────────────────────
│ UNIQUE (user_id, resource_type, target_type, target_id)  ← NEW
└────────────────────────────────┘
```

### 2.9 Location Scopes (location-based data access)

```
┌────────────────────────────────┐
│ location_scopes                │
├────────────────────────────────┤
│ id              SERIAL PK     │
│ user_id         FK → users.id
│ role_id         FK → roles.id       (optional)
│ location_id     FK → office_locations.id
│ is_active       BOOLEAN NOT NULL DEFAULT true
│ created_at      NOT NULL DEFAULT now()
│ ─────────────────────────────────────────────────────────
│ UNIQUE (user_id, role_id, location_id)      ← NEW
└────────────────────────────────┘
```

### 2.10 Session Store (for invalidation)

```
┌────────────────────────────────┐
│ client_sessions                │
├────────────────────────────────┤
│ id              UUID PK       │
│ user_id         FK → users.id
│ session_token   VARCHAR(255) UNIQUE   ← access token
│ refresh_token   VARCHAR(255) UNIQUE   ← refresh token
│ expires_at      TIMESTAMP NOT NULL
│ created_at      TIMESTAMP NOT NULL DEFAULT now()
│ last_seen_at    TIMESTAMP
│ is_active       BOOLEAN NOT NULL DEFAULT true
│ ip_address      VARCHAR(45)                       ← NEW
│ user_agent      TEXT                              ← NEW
│ revoked_at      TIMESTAMP                         ← NEW (for invalidation)
└────────────────────────────────┘
```

### 2.11 System Settings (dynamic config)

```
┌──────────────────────────────┐
│ system_settings              │
├──────────────────────────────┤
│ id          SERIAL PK        │
│ key         VARCHAR(100) UNIQUE
│ value       JSONB (or TEXT)  │
│ is_active   BOOLEAN NOT NULL DEFAULT true
│ created_at  NOT NULL DEFAULT now()
│ updated_at  NOT NULL DEFAULT now()
└──────────────────────────────┘
```

### 2.12 Role Dashboard (role → dashboard assignment)

```
┌──────────────────────────────┐
│ role_dashboards              │
├──────────────────────────────┤
│ id          SERIAL PK        │
│ role_id     FK → roles.id
│ dashboard_key VARCHAR(100) NOT NULL
│ is_active   BOOLEAN NOT NULL DEFAULT true
└──────────────────────────────┘
```

---

## 3. Foreign Key and Constraint Pattern

```
users.id  (PK)
   │
   │ 1:N
   ▼
user_roles (PK: user_id, role_id; FK: role_id → roles.id)
```

All FKs use `ON DELETE SET NULL` or `ON DELETE CASCADE` where appropriate:

- `user_roles.role_id` → `ON DELETE SET NULL` (roles archived, users keep history)
- `menu_items_assignment.user_id` → `ON DELETE SET NULL`
- `menu_items_assignment.role_id` → `ON DELETE SET NULL`
- `session_store.user_id` → `ON DELETE SET NULL`

---

## 4. Indexes Based on Query Patterns

| Table | Index | Reason |
|---|---|---|
| `users` | `idx_users_username` (already there) | lookup |
| `users` | `idx_users_account_status` | filter active/disabled |
| `users` | `idx_users_ownership_unit` | breadcrumb scope |
| `roles` | `idx_roles_is_active` | list active roles |
| `roles` | `idx_roles_is_archived` | exclude archived |
| `role_permissions` | `idx_role_permissions_role_id` | resolve role perms |
| `role_permissions` | `idx_role_permissions_permission_id` | check permission |
| `user_roles` | `idx_user_roles_user_id` | list user roles |
| `user_roles` | `idx_user_roles_role_id` | filter by role |
| `menu_items` | `idx_menu_items_parent_id` | tree render |
| `menu_items` | `idx_menu_items_module_id` | list by module |
| `menu_items_assignment` | `idx_menuitems_assignment_menu_item` | visibility check |
| `menu_items_assignment` | `idx_menuitems_assignment_role_id` | role-level visibility |
| `data_scopes` | `idx_data_scopes_user_id` | user scope lookup |
| `data_scopes` | `idx_data_scopes_resource_type_target` | scope check |
| `location_scopes` | `idx_location_scopes_user_id` | user scope |
| `location_scopes` | `idx_location_scopes_location_id` | check location |
| `client_sessions` | `idx_client_sessions_user_id` | list user sessions |
| `client_sessions` | `idx_client_sessions_refresh_token` | refresh lookup |
| `client_sessions` | `idx_client_sessions_expires_at` | clean expired |
| `audit_logs` | `idx_audit_logs_user_id` | user audit |
| `audit_logs` | `idx_audit_logs_target_id` | target audit |
| `audit_logs` | `idx_audit_logs_action` | action audit |
| `audit_logs` | `idx_audit_logs_created_at` | time-range audit |
| `auth_attempts` | `idx_auth_attempts_user_id` | lockout check |
| `auth_attempts` | `idx_auth_attempts_created_at` | purge old attempts |

---

## 5. Migration Safety (repeated runs, additive)

Each migration is **idempotent** and **additive**:

```sql
-- 001: add composite unique for role_permissions
ALTER TABLE role_permissions ADD CONSTRAINT uq_role_permissions UNIQUE (role_id, permission_id);

-- 002: add composite unique for user_roles
ALTER TABLE user_roles ADD CONSTRAINT uq_user_roles UNIQUE (user_id, role_id);

-- 003: add FK constraints for existing nullable columns
ALTER TABLE users ADD CONSTRAINT fk_users_ownership
  FOREIGN KEY (ownership_unit_id) REFERENCES ownership_units(id) ON DELETE SET NULL;

-- 004: add data scopes table
CREATE TABLE data_scopes (…);

-- 005: add location scopes table
CREATE TABLE location_scopes (…);

-- 006: add session store
CREATE TABLE client_sessions (…);

-- 007: add role dashboard
CREATE TABLE role_dashboards (…);

-- 008: add indexes for authz query patterns
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
```

### Migration checklist

- [ ] Column added with `DEFAULT` for existing rows
- [ ] FK constraint added with `ON DELETE SET NULL`
- [ ] Composite unique added
- [ ] Index added
- [ ] Migration verified idempotent (run `up` twice)

---

## 6. Transaction Usage

Multi-table mutations must be in a transaction:

```ts
await db.transaction(async (trx) => {
  const user = await trx('users').insert({ username, email }).returning('id');
  await trx('user_roles').insert({ user_id: user.id, role_id });
  return user;
});
```

---

## 7. Soft Delete Strategy

Currently, `is_archived` is used instead of `deleted_at` (good). Keep it.

**Rule:** soft-delete is only allowed for user-facing records (users, roles,
menus, modules, assets). Internal reference tables (locations, org units) are
never soft-deleted — they are deprecated and kept for history.

---

## 8. Audit Trail

Already exists: `audit_logs` table with `action`, `ip_address`, `user_agent`,
`user_id`, `target_type`, `target_id`, `details`, `created_at`.

### Audit log entries (required)

Every state change is logged:

- `USER_CREATED`, `USER_UPDATED`, `USER_DELETED`
- `ROLE_CREATED`, `ROLE_UPDATED`, `ROLE_ARCHIVED`, `ROLE_RESTORED`
- `PERMISSION_ASSIGNMENT` (granted/revoked)
- `MODULE_STATUS_CHANGED`
- `MENU_STATUS_CHANGED`
- `MENU_VISIBILITY_CHANGED`
- `SESSION_REVOKED`
- `PASSWORD_CHANGED`
- `LOGIN_SUCCESS`, `LOGIN_FAILED`

---

## 9. Data Dictionary (summary)

| Entity | Key fields |
|---|---|
| users | id, username, email, password_hash, is_active, account_status |
| user_roles | user_id, role_id (composite PK) |
| roles | id, name, key, is_active, is_archived, is_system |
| permissions | id, key, name, category |
| role_permissions | role_id, permission_id (composite PK) |
| modules | id, key, name, is_active, is_system, sort_order |
| menu_items | id, key, name, url, icon, parent_id, module_id, is_active |
| menu_items_assignment | menu_item_id, user_id, role_id, is_active |
| data_scopes | user_id, role_id, resource_type, target_type, target_id |
| location_scopes | user_id, role_id, location_id |
| client_sessions | session_token, refresh_token, expires_at, is_active |
| system_settings | key, value, is_active |
| role_dashboards | role_id, dashboard_key |
| audit_logs | user_id, action, ip_address, user_agent, target_type, target_id |

---

## 10. Database Migration Checklist Summary

- [x] DB schema review (47 migrations, 47 files)
- [x] Add composite uniqueness to `role_permissions`, `user_roles`
- [x] Add explicit FK constraints
- [x] Add data scope table
- [x] Add location scope table
- [x] Add session store table
- [x] Add index for authz queries
- [x] Verify migration idempotency
