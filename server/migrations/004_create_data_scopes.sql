-- 004_create_data_scopes.sql
-- Dynamic data scope table
-- Resource scope per user/role: which records a user can see

CREATE TABLE IF NOT EXISTS data_scopes (
  id BIGSERIAL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id BIGINT REFERENCES roles(id) ON DELETE SET NULL,
  resource_type VARCHAR(50) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id VARCHAR(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_data_scopes UNIQUE (user_id, resource_type, target_type, target_id)
);

CREATE INDEX idx_data_scopes_user_id ON data_scopes(user_id);
CREATE INDEX idx_data_scopes_role_id ON data_scopes(role_id);
CREATE INDEX idx_data_scopes_resource_target ON data_scopes(resource_type, target_type, target_id);
CREATE INDEX idx_data_scopes_active ON data_scopes(is_active) WHERE is_active = true;
