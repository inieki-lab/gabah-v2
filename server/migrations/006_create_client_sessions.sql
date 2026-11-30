-- 006_create_client_sessions.sql
-- Session store for session invalidation
-- Stores access token + refresh token pair

CREATE TABLE IF NOT EXISTS client_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  session_token VARCHAR(255) UNIQUE NOT NULL,
  refresh_token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ip_address INET,
  user_agent TEXT,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX idx_client_sessions_user_id ON client_sessions(user_id);
CREATE INDEX idx_client_sessions_session_token ON client_sessions(session_token);
CREATE INDEX idx_client_sessions_refresh_token ON client_sessions(refresh_token);
CREATE INDEX idx_client_sessions_expires_at ON client_sessions(expires_at) WHERE is_active = true;
