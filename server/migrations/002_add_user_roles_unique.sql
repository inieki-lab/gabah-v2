-- 002_add_user_roles_unique.sql
-- Composite unique constraint on user_roles
-- Prevents duplicate role assignments per user

ALTER TABLE user_roles
  ADD CONSTRAINT uq_user_roles UNIQUE (user_id, role_id);

-- Enable FK constraints
ALTER TABLE user_roles
  ADD CONSTRAINT fk_user_roles_user
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE user_roles
  ADD CONSTRAINT fk_user_roles_role
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE SET NULL;
