> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# Authentication & Session Design — GABAH V2

> Complete authentication and session lifecycle design. Replaces the current
> username/password-only approach with a secure, session-based system.

---

## 1. Design Goals

1. **Secure password storage** — bcrypt/scrypt hash, never plaintext
2. **Session management** — access token + refresh token, TTL, rotation
3. **Session invalidation** — revoke on role change, logout, security event
4. **Account lifecycle** — activation, deactivation, lockout on repeated failure
5. **Failed login handling** — rate limiting, attempt counting, lockout
6. **Secure cookies** — HttpOnly, Secure, SameSite, path, same-site policy
7. **2FA support** — optional TOTP if needed (verify2faToken placeholder)
8. **Credential reset** — secure token-based password reset
9. **Authorization-first** — every endpoint validates identity and status

---

## 2. Authentication Flow

### 2.1 Login

```
1. User submits username + password (HTTPS only)
2. Server looks up user by username
3. If user not found → 401 (generic message; no enumeration)
4. If user.is_active = false → 401 (account disabled)
5. Hash password with bcrypt + salt
6. If password incorrect → increment failed_login_attempts
7. If attempts >= 5 → lock user for 15 minutes (lockout_until)
8. On success → create access + refresh token pair
9. Store tokens in session store (client_sessions table)
10. Return tokens in secure, HttpOnly, SameSite cookies
11. Update last_login_at, reset failed_login_attempts
```

### 2.2 Refresh

```
1. Client sends refresh token cookie
2. Server looks up refresh token in session store
3. If token missing/expired → 401
4. If session revoked → 401
5. Rotate tokens: issue new access + refresh, store old tokens as used
6. Return new tokens in secure cookies
```

### 2.3 Logout

```
1. Client sends logout request (not necessarily requiring token in body)
2. Server marks session revoked in session store
3. Server deletes all active sessions for the user (or just the current)
4. Cookies cleared (expires=0)
5. Server returns 204
```

### 2.4 Password Reset

```
1. User submits email
2. Server generates secure, single-use, expiring reset token
3. Token stored in password_resets table with userId + expiry (15 min)
4. Token emailed to user
5. User submits new password + token
6. Server verifies token, hashes new password, saves
7. Token invalidated (deleted)
8. Session cleared for the user
```

### 2.5 Account Activation / Deactivation

```
1. On registration or admin reset → account_status = 'pending_activation'
2. User clicks activation link (token + expiry in email)
3. Server verifies token, sets account_status = 'active'
4. Admin can set is_active = false → users cannot log in
5. 'locked' status → temporary lock after failed login, auto-clears
```

---

## 3. Session Lifecycle

### 3.1 Access Token

- **Purpose:** short-lived identity proof for API requests
- **TTL:** 15–30 minutes (configurable, `GABAH_SESSION_TTL_SEC`)
- **Storage:** HttpOnly, Secure cookie (path=/, sameSite=lax)
- **Validation:** server-side session store lookup (or stateless JWT if
  preferred; for Phase 1, use session store for invalidation)

### 3.2 Refresh Token

- **Purpose:** obtain new access token without re-login
- **TTL:** 7–14 days (configurable, `GABAH_REFRESH_TTL_SEC`)
- **Storage:** HttpOnly, Secure cookie (path=/, sameSite=lax)
- **Rotation:** issued at login and refresh; previous refresh tokens invalidated

### 3.3 Session Inactivity

- Idle timeout = access token TTL
- Last seen timestamp updated on each request
- Old sessions cleaned by a cron job (`Node.js` task or scheduler)

### 3.4 Session Invalidation

- **Role change** → invalidate user's sessions (manual or immediate)
- **Password change** → invalidate all sessions
- **Logout** → invalidate current session
- **Admin deactivation** → invalidate all sessions
- **Suspicious activity** → invalidate and force re-login

Implementation:
```ts
// session-invalidate.ts
export async function invalidateUserSessions(userId: string, reason: string) {
  await trx('client_sessions')
    .update({ is_active: false, revoked_at: new Date() })
    .where({ user_id: userId, is_active: true });
}
```

---

## 4. Secure Cookie Configuration

| Attribute | Value | Reason |
|---|---|---|
| `HttpOnly` | `true` | Prevents XSS access |
| `Secure` | `true` | HTTPS only |
| `SameSite` | `lax` | CSRF mitigation |
| `Path` | `/` | Available app-wide |
| `Max-Age` | TTL of session | Prevents reuse after expiry |
| `Domain` | (set by cookie domain) | Scope |

---

## 5. Password Hashing

- Algorithm: **bcrypt** (cost factor 12) or **scrypt** (N=2^17, r=8, p=1)
- Hash format: bcrypt `$2b$12$...` or scrypt base64 (salt + key)
- Plaintext passwords never stored, never logged
- Password reset tokens never stored in plaintext (hash of token in DB)

---

## 6. Failed Login Handling

| Event | Action |
|---|---|
| Invalid username | Increment shared rate-limit, no account discovery |
| Wrong password | Increment `failed_login_attempts` for that user |
| 5 failed attempts | Lock account (`account_status = 'locked'`, `lockout_until = now() + 15m`) |
| Login success | Reset `failed_login_attempts = 0`, clear lockout |
| Lockout expires | `account_status = 'active'` automatically |
| Admin unlock | `account_status = 'active'`, reset attempts |

---

## 7. Session Store Schema (summary)

```sql
CREATE TABLE client_sessions (
  id UUID PRIMARY KEY,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  session_token VARCHAR(255) UNIQUE NOT NULL,
  refresh_token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMP,
  is_active BOOLEAN NOT NULL DEFAULT true,
  ip_address VARCHAR(45),
  user_agent TEXT,
  revoked_at TIMESTAMP
);
```

---

## 8. Authorization-First Validation

Every protected endpoint must:

1. **Parse bearer token** from `Authorization` header or session cookie
2. **Validate session** → reject 401 if not found, expired, or inactive
3. **Validate user** → reject 403 if `is_active = false`
4. **Evaluate permission** → `hasRbacPermission(user, 'module:asset:view')`
5. **Evaluate scope** → `hasRbacScope(user, resourceType, targetId)`
6. **Serve data** if all checks pass

---

## 9. Error Codes (Auth)

| Code | HTTP | Meaning |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Token missing/invalid/expired |
| `TOKEN_REVOKED` | 401 | Session was revoked |
| `FORBIDDEN` | 403 | User authenticated but no permission |
| `TOO_MANY_REQUESTS` | 429 | Rate limit exceeded |
| `ACCOUNT_LOCKED` | 403 | Account locked due to failed attempts |
| `ACCOUNT_DISABLED` | 403 | Account disabled by admin |

---

## 10. Testing

Authentication tests (vitest):
1. Valid login → access + refresh token
2. Invalid password → 401
3. Locked account → 403 + lockout message
4. Refresh → new tokens (rotation confirmed)
5. Expired access → refresh token used successfully
6. Logout → session revoked; subsequent requests rejected
7. Role change → existing sessions revoked
8. Password reset → callback URL token used, password hashed
9. No account enumeration → same error for unknown user and wrong password

---

## 11. OWASP Mitigations

| Control | Status |
|---|---|
| A01 Broken Access Control | Mitigated by hasRbacPermission + hasRbacScope |
| A02 Cryptographic Failures | bcrypt + secure cookies |
| A07 Identification Failures | Account lockout + rate limiting |
| A08 Software/Data Integrity | Secure password reset tokens |
| A09 Logging/Monitoring | Audit logs for login, logout, password change |
