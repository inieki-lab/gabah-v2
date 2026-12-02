> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# ERD — GABAH V2 (Phase 1)

> Entity-Relationship Diagram for the Core Foundation. Read-only; additive changes only.

---

## 1. Core ERD (Mermaid)

```mermaid
erDiagram
    users ||--o{ user_roles : "has"
    roles ||--o{ user_roles : "accumulates"
    roles ||--o{ role_permissions : "grants"
    users ||--o{ role_permissions : "via roles"
    modules ||--o{ menu_items : "contains"
    menu_items ||--o{ menu_items_assignment : "is referenced by"
    users ||--o{ menu_items_assignment : "via (per-user override)"
    roles ||--o| menu_items_assignment : "via (role-level)"
    users ||--o| data_scopes : "has"
    roles ||--o| data_scopes : "accumulates"
    users ||--o| location_scopes : "has"
    roles ||--o| location_scopes : "accumulates"
    users ||--o| client_sessions : "creates"
    roles ||--o| role_dashboards : "configures"
    users ||--o| audit_logs : "generates"
    roles ||--o| audit_logs : "generates"
    users ||--o| auth_attempts : "attempts"
    users ||--o| password_resets : "requests"

    users {
        bigint id PK
        varchar username UNIQUE
        varchar email UNIQUE
        varchar password_hash
        varchar full_name
        varchar phone
        varchar avatar_url
        boolean is_active
        boolean is_archived
        varchar account_status
        timestamp last_login_at
        integer failed_login_attempts
        timestamp lockout_until
        timestamp created_at
        timestamp updated_at
    }
    roles {
        bigint id PK
        varchar name
        varchar description
        boolean is_active
        boolean is_archived
        boolean is_system
        timestamp created_at
        timestamp updated_at
    }
    user_roles {
        bigint user_id PK
        bigint role_id PK
        timestamp assigned_at
        timestamp expires_at
        timestamp created_at
        fk users(id)
        fk roles(id)
    }
    permissions {
        bigint id PK
        varchar key UNIQUE
        varchar name
        varchar category
        timestamp created_at
    }
    role_permissions {
        bigint role_id PK
        bigint permission_id PK
        timestamp granted_at
        bigint granted_by_user_id
        fk roles(id)
        fk permissions(id)
    }
    modules {
        bigint id PK
        varchar key UNIQUE
        varchar name
        varchar description
        boolean is_active
        boolean is_system
        integer sort_order
        timestamp created_at
        timestamp updated_at
    }
    menu_items {
        bigint id PK
        varchar key UNIQUE
        varchar name
        varchar url
        varchar icon
        bigint parent_id FK
        bigint module_id FK
        boolean is_active
        boolean is_system
        integer sort_order
        timestamp created_at
        timestamp updated_at
    }
    menu_items_assignment {
        bigint id PK
        bigint menu_item_id
        bigint user_id
        bigint role_id
        bigint module_id
        boolean is_active
        bigint created_by_user_id
        timestamp created_at
        fk menu_items(id)
        fk users(id)
        fk roles(id)
        fk modules(id)
    }
    data_scopes {
        bigint id PK
        bigint user_id
        bigint role_id
        varchar resource_type
        varchar target_type
        varchar target_id
        boolean is_active
        timestamp created_at
        fk users(id)
        fk roles(id)
    }
    location_scopes {
        bigint id PK
        bigint user_id
        bigint role_id
        bigint location_id
        boolean is_active
        timestamp created_at
        fk users(id)
        fk roles(id)
        fk office_locations(id)
    }
    client_sessions {
        uuid id PK
        bigint user_id
        varchar session_token UNIQUE
        varchar refresh_token UNIQUE
        timestamp expires_at
        timestamp created_at
        timestamp last_seen_at
        boolean is_active
        varchar ip_address
        text user_agent
        timestamp revoked_at
        fk users(id)
    }
    office_locations {
        bigint id PK
        varchar name UNIQUE
        varchar address
        bigint unit_id
        timestamp created_at
        timestamp updated_at
    }
    system_settings {
        bigint id PK
        varchar key UNIQUE
        text value
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    role_dashboards {
        bigint id PK
        bigint role_id
        varchar dashboard_key
        boolean is_active
        timestamp created_at
        timestamp updated_at
        fk roles(id)
    }
    audit_logs {
        bigint id PK
        bigint user_id
        varchar action
        varchar ip_address
        text user_agent
        varchar target_type
        varchar target_id
        text details
        timestamp created_at
        fk users(id)
    }
    auth_attempts {
        bigint id PK
        bigint user_id
        varchar username
        varchar ip_address
        varchar user_agent
        boolean success
        integer attempts
        timestamp created_at
        fk users(id)
    }
    password_resets {
        bigint id PK
        varchar token UNIQUE
        bigint user_id
        varchar ip_address
        text user_agent
        timestamp created_at
        timestamp expires_at
        fk users(id)
    }
```

---

## 2. Entity Descriptions

### Users
Root entity for authentication. Contains identity, password hash, account status
(active/locked/disabled), and last-login tracking.

### Roles
Artifacts of dynamic RBAC. Name, description, active/archived/system flags.
Role is **not** a hard-coded string — it is a data record, so administrators
can create, edit, archive, and assign permissions.

### User Roles (Membership)
Many-to-many between users and roles. Composite PK (user_id, role_id) prevents
duplicate assignments. Optional `expires_at` implements assignment validity.

### Permissions
Fine-grained action keys: `view`, `create`, `update`, `delete`, `approve`,
`reject`, `assign`, `transfer`, `export`, `manage`. Category (asset, loan,
user, role, menu, location, report).

### Role Permissions
Many-to-many between roles and permissions. Composite PK enforces one grant
per role+permission.

### Modules
Administrative boundary: enable/disable a module. Modules group menus and
provide the "Module: enabled → menu visible" foundation.

### Menu Items
Hierarchical navigation entries. `parent_id` → self-reference for nesting.
`module_id` links to the module.

### Menu Items Assignment
Visibility engine: per-user, per-role, or per-module visibility of a menu item.
`is_active` controls enable/disable.

### Data Scopes
Dynamic data access scope: `resource_type` (asset, loan, ticket, user…) and
`target_type` + `target_id` restrict the rows a user can see. Enforced at the
API layer.

### Location Scopes
Location-based data access: which office locations a user can access.

### Session Store
Session lifecycle: `session_token` (access), `refresh_token`, expiry, last
seen, revoked flag. Enables revocation and invalidation.

### Office Locations
Geography: HO, PIBC, RPC, Pangsub, Kantor Perawatan. `unit_id` links to
org_units (owner unit, not access scope).

### System Settings
Key-value dynamic settings (dashboard defaults, timezone, currency, etc.)

### Role Dashboards
Per-role default dashboard key.

### Audit Logs
Immutable append-only audit trail of all state changes. Includes action,
target_type, target_id, ip_address, user_agent, details.

---

## 3. Relationships Summary

| Relationship | Cardinality | Rule |
|---|---|---|
| users → user_roles | 1:N | composite PK |
| roles → user_roles | 1:N | composite PK |
| roles → role_permissions | 1:N | composite PK |
| users → role_permissions | N:M (via roles) | — |
| modules → menu_items | 1:N | — |
| menu_items → menu_items (self) | 1:N hierarchy | parent_id |
| menu_items → menu_items_assignment | 1:N | — |
| users → menu_items_assignment | 1:N (user-level) | — |
| roles → menu_items_assignment | 1:N (role-level) | — |
| users → data_scopes | 1:N | — |
| roles → data_scopes | 1:N | — |
| users → location_scopes | 1:N | — |
| roles → location_scopes | 1:N | — |
| users → client_sessions | 1:N | — |
| roles → role_dashboards | 1:N | — |

---

## 4. Key Constraint Summary

| Constraint | Table | Columns | Type |
|---|---|---|---|
| PRIMARY KEY | all tables | id | PK |
| UNIQUE | users | username | UNIQUE |
| UNIQUE | users | email | UNIQUE |
| UNIQUE | roles | name | UNIQUE |
| UNIQUE | role_permissions | (role_id, permission_id) | UNIQUE |
| UNIQUE | user_roles | (user_id, role_id) | UNIQUE |
| UNIQUE | permissions | key | UNIQUE |
| UNIQUE | modules | key | UNIQUE |
| UNIQUE | menu_items | key | UNIQUE |
| UNIQUE | menu_items_assignment | (menu_item_id, user_id, role_id) | UNIQUE |
| UNIQUE | data_scopes | (user_id, resource_type, target_type, target_id) | UNIQUE |
| UNIQUE | location_scopes | (user_id, role_id, location_id) | UNIQUE |
| UNIQUE | client_sessions | session_token | UNIQUE |
| UNIQUE | client_sessions | refresh_token | UNIQUE |
| FOREIGN KEY | role_permissions.role_id | → roles.id | ON DELETE SET NULL |
| FOREIGN KEY | role_permissions.permission_id | → permissions.id | ON DELETE SET NULL |
| FOREIGN KEY | user_roles.user_id | → users.id | ON DELETE CASCADE |
| FOREIGN KEY | user_roles.role_id | → roles.id | ON DELETE SET NULL |
| FOREIGN KEY | menu_items.parent_id | → menu_items.id | ON DELETE SET NULL |
| FOREIGN KEY | menu_items.module_id | → modules.id | ON DELETE SET NULL |
| FOREIGN KEY | menu_items_assignment.menu_item_id | → menu_items.id | ON DELETE CASCADE |
| FOREIGN KEY | menu_items_assignment.user_id | → users.id | ON DELETE SET NULL |
| FOREIGN KEY | menu_items_assignment.role_id | → roles.id | ON DELETE SET NULL |
| FOREIGN KEY | data_scopes.user_id | → users.id | ON DELETE CASCADE |
| FOREIGN KEY | data_scopes.role_id | → roles.id | ON DELETE SET NULL |
| FOREIGN KEY | location_scopes.location_id | → office_locations.id | ON DELETE SET NULL |
| FOREIGN KEY | client_sessions.user_id | → users.id | ON DELETE SET NULL |
| FOREIGN KEY | audit_logs.user_id | → users.id | ON DELETE SET NULL |

---

## 5. Read/Write Patterns

### Read user's permissions

```sql
SELECT DISTINCT p.key
FROM role_permissions rp
JOIN user_roles ur ON ur.role_id = rp.role_id
JOIN users u ON u.id = ur.user_id
JOIN permissions p ON p.id = rp.permission_id
WHERE u.id = :userId
  AND rp.role_id IN (SELECT role_id FROM user_roles WHERE user_id = :userId)
  AND p.id IN (SELECT permission_id FROM role_permissions WHERE role_id IN ...);
```

### Check data scope

```sql
SELECT COUNT(*) FROM data_scopes
WHERE user_id = :userId
  AND is_active = true
  AND resource_type = :resourceType
  AND target_type = :targetType
  AND target_id = :targetId;
```

### Check location scope

```sql
SELECT COUNT(*) FROM location_scopes
WHERE user_id = :userId AND location_id = :locationId AND is_active = true;
```

---

## 6. Security Implications of ERD

1. **No user has access by default** — `is_active = false` default for
   data_scopes and location_scopes; also module/menu is_active false
2. **Superadmin protection** — `is_archived = false` for users; `is_system = true`
   for Superadmin; never archive Superadmin
3. **Deny-by-default** — every API endpoint checks `hasRbacPermission` +
   `hasRbacScope` before returning data
4. **IDOR prevention** — data scopes + location scopes + ownership checks
5. **Audit trail** — every permission change, role change, and session
   revocation is logged

---

## 7. Database Review Notes

- Existing schema is already fairly normalized → **preserve and extend**
- Add composite unique and FK constraints (additive)
- Add data scope + location scope for dynamic authorization
- Add session store for invalidation
- Add indexes for query patterns (authz + audit)
- No table drops or column drops
- All migrations additive
