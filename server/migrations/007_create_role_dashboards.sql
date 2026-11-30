-- 007_create_role_dashboards.sql
-- Role-to-dashboard mapping
-- Each role can have a default dashboard

CREATE TABLE IF NOT EXISTS role_dashboards (
  id BIGSERIAL PRIMARY KEY,
  role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  dashboard_key VARCHAR(100) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_role_dashboards UNIQUE (role_id, dashboard_key)
);

CREATE INDEX idx_role_dashboards_role_id ON role_dashboards(role_id);
CREATE INDEX idx_role_dashboards_active ON role_dashboards(is_active) WHERE is_active = true;
