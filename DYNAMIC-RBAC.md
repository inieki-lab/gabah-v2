# Dynamic RBAC Design — GABAH V2 (Phase 1)

> Dynamic, data-driven authorization: roles, permissions, data scopes, and
> location scopes all configured in the database, not hardcoded in source.

---

## 1. Design Principles

1. **No hard-coded roles** — Superadmin, IT, GA, Karyawan are **data**, not code
2. **Deny by default** — no role → no access; no permission → no action
3. **Data scope** — every record access is restricted to the user's scope
4. **Location scope** — access restricted to assigned office locations
5. **Full audit trail** — every permission change is logged
6. **No privilege escalation** — role changes immediately invalidate sessions
7. **Superadmin recovery** — Superadmin account cannot be archived or deleted

---

## 2. Entity Model

| Entity | Purpose |
|---|---|
| `roles` | Role records (e.g. "Karyawan", "GA", "Superadmin") |
| `permissions` | Fine-grained action keys |
| `role_permissions` | Role × Permission assignment |
| `user_roles` | User × Role assignment |
| `data_scopes` | Dynamic data access scope |
| `location_scopes` | Dynamic location-based access scope |

---

## 3. Permission Evaluation

### 3.1 Permission keys

```
view
create
update
delete
approve
reject
assign
transfer
export
manage
```

Mapped to categories: `asset`, `loan`, `ticket`, `contract`, `user`, `role`,
`module`, `menu`, `location`, `report`, `setting`.

### 3.2 `hasRbacPermission(user, permissionKey)`

1. Resolve user's roles (user_roles where active)
2. For each role, resolve permissions (role_permissions)
3. Return true if any permission matches `permissionKey`
4. Return false if no role → deny

### 3.3 `hasRbacScope(user, resourceType, targetId?)`

1. Check `data_scopes` for active scope matching `resource_type`
2. If `target_id` is provided, check `data_scopes.target_id = targetId`
3. If no dynamic scope matches, check `user` owns the resource (ownership)
4. Return false if no match

### 3.4 `hasRbacLocationScope(user, locationId)`

1. Check `location_scopes` for active scope matching `location_id`
2. Return true if any match (user or their roles)
3. Return false if no match

### 3.5 Superadmin protection

```
if (isSuperadminActor(user)) {
  // Only allow Superadmin if it's the LAST admin
  const activeSuperadminCount = SELECT COUNT(*) FROM user_roles
    JOIN roles ON roles.id = user_roles.role_id
    WHERE roles.is_system = true AND roles.is_archived = false;
  if (activeSuperadminCount <= 1) {
    // Block any change that would disable the last Superadmin
  }
}
```

---

## 4. Dynamic RBAC Evaluation Flow

```
User requests: GET /api/assets/AST-001

1. Authentication → 401 if notoken
2. Authorization → 403 if no permission
3. Data scope → 403 if outside scope
4. Location scope → 403 if outside location scope
5. Return data
```

---

## 5. Menu Visibility (parent endpoint)

```
GET /api/menu-items → returns only visible menu items for the user

Steps:
1. Get all menu items
2. Filter by:
   - module.is_active = true
   - menu_items_assignment:
     - user_id = user.id AND is_active = true
     - OR role_id = any user role AND is_active = true
     - OR module_id = any user module AND is_active = true
3. Return visible items only
```

---

## 6. Backend Endpoint Pattern

```typescript
// GET /api/assets/:assetId
router.get('/:assetId', authenticateRequest, async (req, res) => {
  const user = req.user; // from session

  // 1. Permission check
  if (!hasRbacPermission(user, 'view:asset')) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'No permission' } });
  }

  // 2. Scope check
  const asset = await db('assets').where({ id: req.params.assetId }).first();
  if (!asset) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } });
  }

  // 3. Data scope check
  if (!hasRbacScope(user, 'asset', asset.id)) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Outside data scope' } });
  }

  // 4. Location scope check
  if (!hasRbacLocationScope(user, asset.location_id)) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Outside location scope' } });
  }

  res.json({ success: true, data: asset });
});
```

---

## 7. Policy Layers (evaluation order)

```
1. Authentication layer → 401
2. Permission layer → 403
3. Data scope layer → 403
4. Location scope layer → 403
5. Then serve data
```

---

## 8. Role Lifecycle

| Action | Effect |
|---|---|
| Create role | New role record; no permissions until assigned |
| Rename role | Update `name` (no effect on existing assignments) |
| Enable/disable | `is_active` toggle; all user access removed when disabled |
| Archive | `is_archived = true`; all user access removed (restorable) |
| Add permission | New permission granted to role; existing sessions invalidated |
| Remove permission | Permission removed; users lose access |
| Assign role | User gains access; new session created after re-login |
| Remove role | User loses access |

---

## 9. Testing — RBAC Matrix

| Test | Expected result |
|---|---|
| User without role | 403 for all endpoints |
| User with one role | Access only to that role's permissions |
| User with multiple roles | Union of permissions |
| Role inactive | No access |
| Role archived | No access |
| Assignment expired | No access |
| Location-scoped user | 403 when accessing out-of-scope location |
| Permission removed during active session | Access continues until session expiry |
| Permission added during active session | Access at next session renewal |
| Superadmin recovery | Only last admin can be disabled; cannot archive last Superadmin |

---

## 10. Audit Trail

Every RBAC change is logged:

- `role_created`, `role_updated`, `role_archived`
- `permission_granted`, `permission_revoked`
- `role_assignment` (granted, revoked)
- `menu_visibility_changed`

---

## 11. OWASP Mitigations

| Control | Mitigated by |
|---|---|
| A01 Broken Access Control | hasRbacPermission + hasRbacScope + deny-by-default |
| A01 IDOR | data_scopes + ownership checks |
| A01 Privilege escalation | no hard-coded roles; permission checks on every endpoint |
| A07 Identification failures | account lockout + rate limiting |
| A09 Logging | audit logs for all RBAC changes |

---

## 12. Summary

- Roles and permissions are **data**, not code
- `hasRbacPermission` + `hasRbacScope` + `hasRbacLocationScope` evaluated at
  every endpoint
- Deny by default
- Menu visibility is driven by the same policy
- Role changes invalidate sessions immediately
- Superadmin last-admin is protected from disabling/removal
