// server/infrastructure/session-store.ts
// Session store for session invalidation and lifecycle.
// Uses PostgreSQL (client_sessions table) as the session store.

import db from './db';

export interface SessionRecord {
  id: string;
  user_id: string;
  session_token: string;
  refresh_token: string;
  expires_at: Date;
  created_at: Date;
  last_seen_at: Date | null;
  is_active: boolean;
  ip_address: string | null;
  user_agent: string | null;
  revoked_at: string | null;
}

export interface CreateSessionInput {
  user_id: string;
  session_token: string;
  refresh_token: string;
  expires_at: Date;
  ip_address: string | null;
  user_agent: string | null;
}

export async function createSession(input: CreateSessionInput): Promise<SessionRecord> {
  const result = await db.query(
    `INSERT INTO client_sessions (
       user_id, session_token, refresh_token, expires_at,
       ip_address, user_agent, is_active
     ) VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, user_id, session_token, refresh_token, expires_at, created_at, last_seen_at, is_active, ip_address, user_agent, revoked_at`,
    [
      input.user_id,
      input.session_token,
      input.refresh_token,
      input.expires_at,
      input.ip_address,
      input.user_agent,
      true,
    ]
  );
  const row = result.rows[0];
  if (!row) throw new Error('Failed to create session');
  return row as SessionRecord;
}

export async function getSession(sessionToken: string): Promise<SessionRecord | null> {
  const result = await db.query(
    `SELECT * FROM client_sessions
     WHERE session_token = $1 AND is_active = true`,
    [sessionToken]
  );
  return result.rows[0] || null;
}

export async function getSessionByRefreshToken(refreshToken: string): Promise<SessionRecord | null> {
  const result = await db.query(
    `SELECT * FROM client_sessions
     WHERE refresh_token = $1 AND is_active = true`,
    [refreshToken]
  );
  return result.rows[0] || null;
}

export async function markSessionUsed(sessionToken: string): Promise<void> {
  await db.query(
    `UPDATE client_sessions SET last_seen_at = NOW(), is_active = true
     WHERE session_token = $1`,
    [sessionToken]
  );
}

export async function revokeSession(sessionToken: string): Promise<void> {
  await db.query(
    `UPDATE client_sessions SET is_active = false, revoked_at = NOW()
     WHERE session_token = $1`,
    [sessionToken]
  );
}

export async function revokeUserSessions(userId: string): Promise<void> {
  await db.query(
    `UPDATE client_sessions SET is_active = false, revoked_at = NOW()
     WHERE user_id = $1 AND is_active = true`,
    [userId]
  );
}

export async function revokeAllSessions(reason: string): Promise<void> {
  await db.query(
    `UPDATE client_sessions SET is_active = false, revoked_at = NOW()
     WHERE is_active = true`
  );
}

export async function cleanupExpiredSessions(): Promise<number> {
  const result = await db.query(
    `DELETE FROM client_sessions
     WHERE is_active = true AND expires_at < NOW()`
  );
  return result.rowCount || 0;
}

export async function listUserSessions(userId: string): Promise<SessionRecord[]> {
  const result = await db.query(
    `SELECT * FROM client_sessions
     WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function countActiveSessionsByUser(userId: string): Promise<number> {
  const result = await db.query(
    `SELECT COUNT(*)::int AS count FROM client_sessions
     WHERE user_id = $1 AND is_active = true`,
    [userId]
  );
  return Number(result.rows[0]?.count || 0);
}

export function getPgPool(): import('pg').Pool {
  return db;
}
