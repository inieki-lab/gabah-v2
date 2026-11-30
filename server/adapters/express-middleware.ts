// server/adapters/express-middleware.ts
// Express middleware for authentication and authorization.

import { Request, Response, NextFunction } from 'express';
import { buildActor, hasPermission, hasDataScope, hasLocationScope } from '../authorization/policy';
import { getSession } from '../infrastructure/session-store';
import { config } from '../config/config';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
  };
  actor?: import('../authorization/policy').Actor;
}

// ─── Authentication middleware ──────────────────────────────────────

export async function authenticateRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  const sessionToken = req.cookies?.[config.session.cookieName];

  // Try token from Authorization header or cookie
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : sessionToken;

  if (!token) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
    });
    return;
  }

  try {
    const session = await getSession(token);
    if (!session) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Session invalid or expired' },
      });
      return;
    }

    const actor = await buildActor({ id: session.user_id, username: '', is_active: true });
    req.user = { id: session.user_id, username: actor.username };
    req.actor = actor;
    next();
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Authentication service unavailable' },
    });
  }
}

// ─── Authorization middleware ───────────────────────────────────────

export function requirePermission(permission: string) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.actor) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
      });
      return;
    }

    const has = await hasPermission(req.actor, permission as import('../authorization/policy').PermissionKey);
    if (!has) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You do not have permission for this resource' },
      });
      return;
    }
    next();
  };
}

export function requireDataScope(resourceType: string, targetIdField: string = 'id') {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.actor) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
      });
      return;
    }

    const targetId = req.params?.[targetIdField] ?? req.query?.[targetIdField];
    if (!targetId) {
      res.status(400).json({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'Target ID required for scope evaluation' },
      });
      return;
    }

    const has = await hasDataScope(req.actor, resourceType, String(targetId));
    if (!has) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied: outside data scope' },
      });
      return;
    }
    next();
  };
}

export function requireLocationScope(locationIdField: string = 'location_id') {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.actor) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
      });
      return;
    }

    const locationId = req.params?.[locationIdField] ?? req.query?.[locationIdField];
    if (!locationId) {
      res.status(400).json({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'Location ID required for scope evaluation' },
      });
      return;
    }

    const has = await hasLocationScope(req.actor, String(locationId));
    if (!has) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied: outside location scope' },
      });
      return;
    }
    next();
  };
}

// ─── Combined middleware ────────────────────────────────────────────

export async function enforcePolicy(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
    });
    return;
  }
  next();
}
