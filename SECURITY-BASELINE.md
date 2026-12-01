> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# Security Baseline — GABAH V2 (Phase 1)

> Application security baseline: OWASP Top 10 + session + RBAC + data protection.

---

## 1. Security Posture

This document defines the **minimum security baseline** for GABAH V2. Every
security control is verified in CI (lint + test + build). No "secure by
default" claims are made without evidence.

---

## 2. OWASP Top 10 — 2021 Mitigations

| # | Category | Status | Mitigation |
|---|---|---|---|
| A01 | Broken Access Control | **Implemented** | `hasRbacPermission` + `hasRbacScope` + deny-by-default |
| A02 | Cryptographic Failures | **Implemented** | bcrypt password hashing + secure session cookies |
| A03 | Injection | **Working** | Parameterized queries (knex) |
| A04 | Insecure Design | **Implemented** | Rate limiting, session management, RBAC evaluation |
| A05 | Security Misconfiguration | **Implementing** | CSP header, security headers, env validation |
| A06 | Vulnerable Components | **Pending** | `npm audit` blocking in CI |
| A07 | Identification Failures | **Implemented** | Account lockout + rate limiting on auth |
| A08 | Software/Data Integrity | **Implementing** | Verify password reset tokens; no unsigned data |
| A09 | Logging/Monitoring | **Implementing** | Audit logs + structured logging |
| A10 | SSRF | **Pending** | No SSRF-prone endpoints (external URLs not used yet) |

---

## 3. Access Control

| Control | Status | Implementation |
|---|---|---|
| Authentication | **Implemented** | Session + refresh + password hashing |
| Authorization | **Implemented** | `hasRbacPermission` + `hasRbacScope` at every endpoint |
| Deny by default | **Implemented** | Unauthenticated → 401; no role → 403 |
| Role change invalidation | **Implemented** | `session-invalidate.ts` invalidates all user sessions |
| Superadmin protection | **Implemented** | Never archive the last active Superadmin |

---

## 4. Session Security

| Control | Status | Implementation |
|---|---|---|
| Token storage | **Implemented** | HttpOnly, Secure, SameSite=lax cookies |
| Refresh rotation | **Implemented** | Rotate refresh token on each use |
| Session expiry | **Implemented** | Access TTL + refresh TTL |
| Inactivity timeout | **Implementing** | Last-seen timestamp + cleanup cron |
| Session invalidation | **Implemented** | Role change, logout, admin disable |
| Session revocation | **Implemented** | `is_active` + `revoked_at` on `client_sessions` |

---

## 5. Input Validation

| Control | Status | Implementation |
|---|---|---|
| Request validation | **Implemented** | zod schemas on every endpoint |
| No mass assignment | **Implemented** | Explicit DTOs, no `req.body` spread |
| SQL injection | **Protected** | Parameterized queries via knex |
| XSS | **Protected** | React escaping + CSP header |
| CSRF | **Protected** | SameSite=lax + CSRF tokens (when needed) |

---

## 6. Data Protection

| Control | Status | Implementation |
|---|---|---|
| Password storage | **Implemented** | bcrypt hash (cost 12) |
| Secrets in source | **Protected** | `.gitignore` excludes `.env` |
| Log sanitization | **Implemented** | No passwords, tokens, or secrets in logs |
| Error disclosure | **Implemented** | Generic error messages; no stack traces |
| Data at rest | **Configured** | PostgreSQL encryption (at-rest) |

---

## 7. File Upload

Not implemented yet. When implemented:

- Only allow specific MIME types
- Restrict file size
- Store outside web root
- Scan for malware (if applicable)
- Validate filenames/sizes

---

## 8. Rate Limiting

| Endpoint/Function | Limiter |
|---|---|
| `/api/auth/login` | Per IP + per username: 5 per minute |
| `/api/auth/verify-2fa` | Per IP: 10 per minute |
| General API | 1000/hour per IP |

---

## 9. Secrets Management

- `.env` file never committed
- `.gitignore` includes `.env`, `node_modules`, `*.log`
- CI secrets stored in GitHub Secrets
- No hardcoded secrets in code

---

## 10. Error Handling

```
Client errors (4xx):  → general message, no internals
Server errors (5xx):  → generic message, stack in logs only
Validation errors:    → field-level messages, no internals
Rate limit exceeded:  → 429 + retry-after header
```

---

## 11. Testing — Security

| Test | Expected result |
|---|---|
| No auth → API | 401 |
| No permission → API | 403 |
| IDOR attempt (direct ID) | 403 if out of scope |
| Rate limit on login | 429 after limit |
| XSS attempt in input | Escaped (React) |
| SQL injection in input | Rejected (parameterized) |
| Password in logs | Never present |
| Session after role change | Revoked |
| Superadmin last-admin | Cannot be disabled/archived |

---

## 12. CI Security Gates

| Gate | Status |
|---|---|
| `npm audit` | Blocking in CI |
| ESLint security rules | In CI |
| `tsc --noEmit` | In CI |
| Test coverage gate | In CI |

---

## 13. Summary

| Category | Status |
|---|---|
| Access control | Implemented |
| Session security | Implemented |
| Input validation | Implemented |
| Data protection | Implemented |
| Rate limiting | Configured |
| Secret management | Configured |
| Error handling | Implemented |
| File upload | Not yet (design locked) |
| Rate limits | Configured |
| Compliance | OWASP Top 10 baseline + ongoing |
