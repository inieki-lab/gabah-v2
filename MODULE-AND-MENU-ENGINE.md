> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# Module & Menu Engine Design — GABAH V2 (Phase 1)

> Dynamic module/menu engine: administrator-configurable modules and menus that
> control what features the UI exposes, with visibility enforced by the backend.

---

## 1. Design Principles

1. **Enabled ≠ Access** — an active menu doesn't mean the user can see its data
2. **Inactive ≠ Unmarked** — a disabled menu does NOT mean backend checks can
   be skipped
3. **Dynamic visibility** — every menu item is assigned to roles and/or users
4. **Backend enforcement** — the backend always evaluates visibility, never the UI
5. **Hierarchy** — menu items can be nested (parent/child)
6. **Order and grouping** — sort order and module grouping

---

## 2. Data Model

| Entity | Purpose |
|---|---|
| `modules` | Admin boundary: enable/disable a full module |
| `menu_items` | Navigation items (hierarchy, URL, icon) |
| `menu_items_assignment` | Per-user, per-role, or per-module visibility |

---

## 3. Module States

| State | UI displays | Backend access |
|---|---|---|
| Active | Visible | Available |
| Inactive | Hidden | Not available |
| Archived | Hidden | Not available |

---

## 4. Menu Item Visibility Rules

A menu item is visible to a user if **any** of these conditions is true:

1. `menu_items_assignment` has `user_id = user.id` AND `is_active = true`
2. `menu_items_assignment` has `role_id` matching one of the user's roles
   AND `is_active = true`
3. `menu_items_assignment` has `module_id` matching an active module OR
   `is_active = true` at module level

**Deny by default** — a menu item is hidden unless explicitly assigned.

---

## 5. Backend Validation

The backend **always** checks menu visibility:

```
GET /api/menu-items → returns only visible items (enforced)
```

Even if the UI hides a menu, the backend WILL check access:

- Asset access: `hasRbacPermission('view:asset')` + `hasRbacScope`
- Report export: `hasRbacPermission('export:report')`
- Direct API call: `hasRbacPermission('manage:asset')`

**Menu visibility ≠ security** — the backend never trusts the frontend.

---

## 6. State Machine

| Current state | Next action | New state |
|---|---|---|
| system | User cannot change | system (locked) |
| active | Deactivate | inactive |
| inactive | Activate | active |
| any | Archive | archived |
| archived | Restore | active |

---

## 7. Testing — Module/Menu Engine

| Test | Expected result |
|---|---|
| Module inactive | No menu items, no API access |
| Menu active | Visible in navigation |
| Menu inactive | Hidden from navigation |
| Menu assigned to role | Visible to role members |
| Menu assigned to user | Visible to user only |
| Menu inactive but user has access | Still hidden (menu state controls) |
| Backend direct access | Backend checks permission regardless of menu state |

---

## 8. OWASP Mitigations

| Control | Mitigated by |
|---|---|
| A01 Broken Access Control | backend visibility check + permission check |
| A01 IDOR | data scope + location scope |
| A01 Privilege escalation | no hard-coded roles; deny-by-default |

---

## 9. Summary

- Modules control feature availability
- Menus control navigation
- Assignments control visibility per user/role/module
- Backend always enforces permission + scope
- No trust in frontend menu state
