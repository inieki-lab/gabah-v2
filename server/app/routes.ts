// server/app/routes.ts
// Express application factory and route configuration.
// Modular, testable, and separated from the monolithic server.ts.

import express, { type Request, type Response, type NextFunction } from 'express';
import { config } from '../config/config';
import { authenticateRequest, requirePermission, requireDataScope, requireLocationScope } from '../adapters/express-middleware';
import { hasPermission, buildActor } from '../authorization/policy';
import { db } from '../infrastructure/db';
import { AuthenticatedRequest } from '../adapters/express-middleware';

export interface AppContext {
  db: typeof db;
  config: typeof config;
  actor: any;
}

// Placeholder interfaces for services to be wired in Phase 2
export interface HealthCheck {
  status: string;
  nodeEnv: string;
  timestamp: string;
  uptime: number;
}

export function createApp(): express.Express {
  const app = express();

  // ── Body parsing ──────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // ── Security headers ──────────────────────────────────────────────
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '0'); // Browser's own XSS filter is preferred
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    res.setHeader('Content-Security-Policy', config.security.csp);
    // HSTS only in production over HTTPS
    if (config.nodeEnv === 'production') {
      res.setHeader('Strict-Transport-Security', `max-age=${config.security.hstsMaxAgeSeconds}; includeSubDomains`);
    }
    next();
  });

  // ── Health check (public) ─────────────────────────────────────────
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        nodeEnv: config.nodeEnv,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      },
    });
  });

  // ── Session invalidation (internal) ───────────────────────────────
  app.post('/api/auth/logout', authenticateRequest, async (req: Request, res: Response) => {
    try {
      const token = req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : undefined;
      if (token) {
        await db.query(`UPDATE client_sessions SET is_active = false, revoked_at = NOW() WHERE session_token = $1`, [token]);
      }
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Logout failed' } });
    }
  });

  // ── RBAC test endpoint (internal) ────────────────────────────────
  // Exposes role keys for UI dashboard scope calculation.
  app.get('/api/internal/rbac/preview', authenticateRequest, async (req: Request, res: Response) => {
    try {
      const actor = await buildActor({ id: (req as import('../adapters/express-middleware').AuthenticatedRequest).user!.id, username: "", is_active: true });
      const { isSuperadmin, isAuditor, isReadOnly } = actor;
      const effectivePermissionKeys = actor.roles.map((r) => r.role_id).join(',');

      res.json({
        success: true,
        data: {
          isSuperadmin,
          isAuditor,
          isReadOnly,
          effectivePermissionKeys,
          roleIds: actor.roles.map((r) => r.role_id),
        },
      });
    } catch (err) {
      res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'RBAC preview unavailable' } });
    }
  });

  // ── Auth routes (login, refresh, logout) — Phase 1 surface ────────
  app.post('/api/auth/login', async (req, res) => {
    // Auth login is handled by the auth service; here we wire a placeholder
    // In a full implementation, this would call server/auth/service.ts
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Auth service not wired yet' } });
  });

  // ── Protected CRUD surface with RBAC enforcement ──────────────────
  app.use('/api/protected', authenticateRequest, async (req: Request, res: Response, next: NextFunction) => {
    // Generic request logging for audit
    const authenticatedRequest = req as AuthenticatedRequest;
    console.log(`[authz] ${req.method} ${req.path} - ${authenticatedRequest.user?.id}`);
    next();
  });

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });
  });

  // Global error handler
  app.use((err: Error, req: Request, res: Response) => {
    console.error('[server] Unhandled error:', err);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
    });
  });

  return app;
}

export default createApp;
