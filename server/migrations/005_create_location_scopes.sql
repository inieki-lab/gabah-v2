-- 005_create_location_scopes.sql
-- Location-based data access scope table
-- Controls which office locations a user can access

CREATE TABLE IF NOT EXISTS location_scopes (
  id BIGSERIAL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id BIGINT REFERENCES roles(id) ON DELETE SET NULL,
  location_id BIGINT NOT NULL REFERENCES office_locations(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_location_scopes UNIQUE (user_id, role_id, location_id)
);

CREATE INDEX idx_location_scopes_user_id ON location_scopes(user_id);
CREATE INDEX idx_location_scopes_role_id ON location_scopes(role_id);
CREATE INDEX idx_location_scopes_location_id ON location_scopes(location_id);
CREATE INDEX idx_location_scopes_active ON location_scopes(is_active) WHERE is_active = true;
