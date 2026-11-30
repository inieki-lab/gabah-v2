-- 001_add_role_permissions_unique.sql
-- Composite unique constraint on role_permissions
-- Prevents duplicate permission grants per role

ALTER TABLE role_permissions
  ADD CONSTRAINT uq_role_permissions UNIQUE (role_id, permission_id);

-- Enable FK constraints (if not already)
-- role_permissions.role_id → roles.id
ALTER TABLE role_permissions
  ADD CONSTRAINT fk_role_permissions_role
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE SET NULL;

-- role_permissions.permission_id → permissions.id
ALTER TABLE role_permissions
  ADD CONSTRAINT fk_role_permissions_permission
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE SET NULL;
