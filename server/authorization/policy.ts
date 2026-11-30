// server/authorization/policy.ts
// Dynamic RBAC authorization engine.
// Every protected endpoint MUST call these functions.

import { db } from '../infrastructure/db';
import { config } from '../config/config';

export type PermissionKey =
  | 'view:asset'
  | 'create:asset'
  | 'update:asset'
  | 'delete:asset'
  | 'export:asset'
  | 'manage:asset'
  | 'view:loan'
  | 'create:loan'
  | 'update:loan'
  | 'delete:loan'
  | 'approve:loan'
  | 'reject:loan'
  | 'assign:loan'
  | 'view:ticket'
  | 'create:ticket'
  | 'update:ticket'
  | 'delete:ticket'
  | 'view:report'
  | 'export:report'
  | 'manage:report'
  | 'view:user'
  | 'create:user'
  | 'update:user'
  | 'delete:user'
  | 'manage:user'
  | 'view:role'
  | 'create:role'
  | 'update:role'
  | 'delete:role'
  | 'manage:role'
  | 'view:module'
  | 'create:module'
  | 'update:module'
  | 'delete:module'
  | 'manage:module'
  | 'view:menu'
  | 'create:menu'
  | 'update:menu'
  | 'delete:menu'
  | 'manage:menu'
  | 'view:location'
  | 'create:location'
  | 'update:location'
  | 'delete:location'
  | 'manage:location'
  | 'view:contract'
  | 'create:contract'
  | 'update:contract'
  | 'delete:contract'
  | 'manage:contract'
  | 'view:setting'
  | 'update:setting'
  | 'manage:setting'
  | 'manage:system';

export interface Permission {
  key: PermissionKey;
  name: string;
  category: string;
}

export interface Role {
  id: string;
  name: string;
  is_active: boolean;
  is_archived: boolean;
  is_system: boolean;
}

export interface UserRole {
  user_id: string;
  role_id: string;
  expires_at: string | null;
  assigned_at: string;
  role: Role;
}

export interface DataScope {
  id: string;
  user_id: string;
  role_id: string | null;
  resource_type: string;
  target_type: string;
  target_id: string;
  is_active: boolean;
}

export interface LocationScope {
  id: string;
  user_id: string;
  role_id: string | null;
  location_id: string;
  is_active: boolean;
}

export interface Actor {
  id: string;
  username: string;
  isSuperadmin: boolean;
  isAuditor: boolean;
  isReadOnly: boolean;
  roles: UserRole[];
}

// ─── Permission evaluation ───────────────────────────────────────────

export async function hasPermission(actor: Actor, permission: PermissionKey): Promise<boolean> {
  if (actor.isSuperadmin) return true;
  if (actor.isReadOnly) return false;

  const roleIds = actor.roles
    .filter((r) => r.role.is_active && !r.role.is_archived && r.role.is_active)
    .map((r) => r.role_id);

  if (roleIds.length === 0) return false;

  const placeholders = roleIds.map((_, i) => `$${i + 1}`).join(',');
  const result = await db.query(
    `SELECT 1 FROM role_permissions rp
     JOIN roles r ON r.id = rp.role_id
     WHERE rp.role_id IN (${placeholders})
       AND rp.permission_id = ${
         roleIds.length + 1
       } AND r.is_archived = false`,
    [...roleIds, permission]
  );
  return result.rows.length > 0;
}

// ─── Data scope evaluation ──────────────────────────────────────────

export async function hasDataScope(
  actor: Actor,
  resourceType: string,
  targetId?: string
): Promise<boolean> {
  if (actor.isSuperadmin) return true;

  const roleIds = actor.roles
    .filter((r) => r.role.is_active && !r.role.is_archived && r.role.is_active)
    .map((r) => r.role_id);

  if (roleIds.length === 0) return false;

  const placeholders = roleIds.map((_, i) => `$${i + 1}`).join(',');
  const where = `
    AND ds.user_id = $1
    AND ds.is_active = true
    AND ds.resource_type = $2
    AND ds.target_type = $3
  `;

  if (targetId) {
    const result = await db.query(
      `SELECT 1 FROM data_scopes ds WHERE ds.user_id = $1
       AND ds.is_active = true AND ds.resource_type = $2
       AND ds.target_type = $3 AND ds.target_id = $${
         3 + roleIds.length + 1
       }`,
      [actor.id, resourceType, targetId, ...roleIds]
    );
    return result.rows.length > 0;
  } else {
    const result = await db.query(
      `SELECT 1 FROM data_scopes ds WHERE ds.user_id = $1
       AND ds.is_active = true AND ds.resource_type = $2
       AND ds.target_type = $3`,
      [actor.id, resourceType, targetId, ...roleIds]
    );
    return result.rows.length > 0;
  }
}

// ─── Location scope evaluation ──────────────────────────────────────

export async function hasLocationScope(
  actor: Actor,
  locationId: string
): Promise<boolean> {
  if (actor.isSuperadmin) return true;

  const roleIds = actor.roles
    .filter((r) => r.role.is_active && !r.role.is_archived && r.role.is_active)
    .map((r) => r.role_id);

  if (roleIds.length === 0) return false;

  const placeholders = roleIds.map((_, i) => `$${i + 1}`).join(',');
  const result = await db.query(
    `SELECT 1 FROM location_scopes ls
     WHERE ls.user_id = $1
       AND ls.is_active = true
       AND ls.location_id = $${
         2 + roleIds.length + 1
       }`,
    [actor.id, locationId, ...roleIds]
  );
  return result.rows.length > 0;
}

// ─── Actor building ─────────────────────────────────────────────────

export interface SessionUser {
  id: string;
  username: string;
  is_active: boolean;
}

export async function buildActor(sessionUser: SessionUser): Promise<Actor> {
  const result = await db.query(
    `SELECT id, username, is_active FROM users WHERE id = $1 LIMIT 1`,
    [sessionUser.id]
  );
  const user = result.rows[0];
  if (!user) throw new Error('User not found');

  const rolesResult = await db.query(
    `SELECT ur.user_id, ur.role_id, ur.expires_at, ur.created_at AS assigned_at,
            r.id AS "role.id", r.name AS "role.name", r.is_active AS "role.is_active",
            r.is_archived AS "role.is_archived", r.is_system AS "role.is_system"
     FROM user_roles ur
     JOIN roles r ON r.id = ur.role_id
     WHERE ur.user_id = $1`, [sessionUser.id]
  );

  return {
    id: user.id,
    username: user.username,
    isSuperadmin: user.id === 'USR-ADM-001',
    isAuditor: false,
    isReadOnly: false,
    roles: rolesResult.rows.map((r) => ({
      user_id: r.user_id,
      role_id: r.role_id,
      expires_at: r.expires_at,
      assigned_at: r.assigned_at,
      role: {
        id: r['role.id'],
        name: r['role.name'],
        is_active: r['role.is_active'],
        is_archived: r['role.is_archived'],
        is_system: r['role.is_system'],
      },
    })),
  };
}
