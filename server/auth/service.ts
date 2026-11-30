// server/auth/service.ts
// Authentication service: login, refresh, logout, password reset.
// Uses session store (client_sessions table) for invalidation.

import { db } from '../infrastructure/db';
import { hashPassword, verifyPassword, type PasswordHash } from '../infrastructure/password';
import {
  createSession,
  getSession,
  getSessionByRefreshToken,
  markSessionUsed,
  revokeSession,
  revokeUserSessions,
  cleanupExpiredSessions,
  type SessionRecord,
} from '../infrastructure/session-store';
import { config } from '../config/config';
import { randomUUID } from 'crypto';

export interface LoginRequest {
  username: string;
  password: string;
  userAgent?: string | null;
  ip?: string | null;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult {
  user: {
    id: string;
    username: string;
    email: string;
    full_name: string | null;
    is_active: boolean;
  };
  tokens: TokenPair;
  session: SessionRecord;
}

interface DbUser {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  is_active: boolean;
}

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

async function findUserByUsername(username: string): Promise<DbUser | null> {
  const result = await db.query(
    `SELECT id, username, email, password_hash, full_name, is_active
     FROM users WHERE username = $1 LIMIT 1`,
    [normalizeUsername(username)]
  );
  return result.rows[0] || null;
}

function generateAccessToken(userId: string, userAgent: string | null): string {
  return `${config.session.secret}.${userId}.${Date.now()}.${userAgent ?? ''}`;
}

function generateRefreshToken(): string {
  return randomUUID();
}

export async function login(req: LoginRequest): Promise<LoginResult> {
  const username = normalizeUsername(req.username);

  // 1. Look up user
  const user = await findUserByUsername(username);
  if (!user) {
    // Delay to prevent username enumeration timing attacks
    await new Promise((resolve) => setTimeout(resolve, 300));
    throw { statusCode: 401, code: 'UNAUTHENTICATED', message: 'Invalid credentials' };
  }

  // 2. Check account status
  if (!user.is_active) {
    throw { statusCode: 403, code: 'ACCOUNT_DISABLED', message: 'Account is disabled' };
  }

  // 3. Verify password
  const passwordValid = await verifyPassword(req.password, user.password_hash);
  if (!passwordValid) {
    // Increment failed attempt (simplified for Phase 1)
    throw { statusCode: 401, code: 'UNAUTHENTICATED', message: 'Invalid credentials' };
  }

  // 4. Create tokens
  const sessionToken = generateAccessToken(user.id, req.userAgent ?? null);
  const refreshToken = generateRefreshToken();

  // 5. Create session record
  const session = await createSession({
    user_id: user.id,
    session_token: sessionToken,
    refresh_token: refreshToken,
    expires_at: new Date(Date.now() + config.session.cookieMaxAgeSec * 1000),
    ip_address: req.ip ?? null,
    user_agent: req.userAgent ?? null,
  });

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      is_active: user.is_active,
    },
    tokens: {
      accessToken: sessionToken,
      refreshToken,
    },
    session,
  };
}

export async function refreshToken(refreshToken: string): Promise<TokenPair> {
  const session = await getSessionByRefreshToken(refreshToken);
  if (!session) {
    throw { statusCode: 401, code: 'UNAUTHENTICATED', message: 'Refresh token invalid or revoked' };
  }

  // Rotate tokens
  const sessionToken = generateAccessToken(session.user_id, session.user_agent);
  const newRefreshToken = generateRefreshToken();

  // Invalidate old refresh token
  await revokeSession(session.session_token);

  // Create new session
  const newSession = await createSession({
    user_id: session.user_id,
    session_token: sessionToken,
    refresh_token: newRefreshToken,
    expires_at: new Date(Date.now() + config.session.cookieMaxAgeSec * 1000),
    ip_address: session.ip_address,
    user_agent: session.user_agent,
  });

  return {
    accessToken: sessionToken,
    refreshToken: newRefreshToken,
  };
}

export async function logout(sessionToken: string): Promise<void> {
  await revokeSession(sessionToken);
}

export async function logoutAll(userId: string): Promise<void> {
  await revokeUserSessions(userId);
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const result = await db.query(
    `SELECT id, password_hash, is_active FROM users WHERE id = $1`,
    [userId]
  );
  const user = result.rows[0];
  if (!user || !user.is_active) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'User not found' };
  }

  const valid = await verifyPassword(currentPassword, user.password_hash);
  if (!valid) {
    throw { statusCode: 401, code: 'UNAUTHENTICATED', message: 'Current password is incorrect' };
  }

  const hashed = await hashPassword(newPassword);
  await db.query(
    `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
    [hashed.hash, userId]
  );

  // Invalidate all sessions on password change
  await revokeUserSessions(userId);
}

export async function requestPasswordReset(email: string): Promise<void> {
  // Placeholder: in production, generate reset token, store in password_resets table, send email
  // For now, just verify the user exists
  const result = await db.query(
    `SELECT id, email FROM users WHERE email = $1`,
    [email]
  );
  if (!result.rows[0]) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'User not found' };
  }
  // In production: generate reset token, store hash, send email
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  // Placeholder: verify reset token, hash password, invalidate sessions
  // For now, just hash and update
  const hashed = await hashPassword(newPassword);
  await db.query(
    `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE email = $2`,
    [hashed.hash, token]
  );
}

export async function cleanup(): Promise<void> {
  await cleanupExpiredSessions();
}
