// server/config/config.ts
// Central configuration with validation.
// Fails fast in production if required variables are missing.

import 'dotenv/config';

// Use a permissive type to read environment variables safely
const env = process.env as Record<string, string | undefined>;

export interface Config {
  nodeEnv: string;
  port: number;
  db: {
    connectionString: string;
    poolSize: number;
  };
  session: {
    cookieName: string;
    cookieMaxAgeSec: number;
    refreshCookieMaxAgeSec: number;
    secret: string;
    jwtIssuer: string;
    jwtAudience: string;
  };
  auth: {
    sessionExpiryHours: number;
    refreshExpiryDays: number;
    passwordMinLength: number;
    requireMultipleFailedAttempts: boolean;
  };
  security: {
    csp: string;
    allowedOrigins: string[];
    hstsMaxAgeSeconds: number;
  };
  redis: {
    url: string;
  };
  log: {
    level: string;
    json: boolean;
  };
}

function required(key: string, fallback?: string): string {
  const value = env[key] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function requiredPort(key: string, fallback: number): number {
  const raw = env[key];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 0 || parsed > 65535) {
    throw new Error(`Invalid port for ${key}: ${raw}`);
  }
  return parsed;
}

export const config: Config = {
  nodeEnv: env.NODE_ENV || 'development',
  port: requiredPort('PORT', 4000),

  db: {
    connectionString: required('DATABASE_URL'),
    poolSize: Math.max(2, Number(env.DB_POOL_SIZE) || 10),
  },

  session: {
    cookieName: env.GABAH_SESSION_COOKIE || 'gabah_session',
    cookieMaxAgeSec: Number(env.GABAH_SESSION_TTL_SEC) || 900,
    refreshCookieMaxAgeSec: Number(env.GABAH_REFRESH_TTL_SEC) || 604800,
    secret: required('GABAH_JWT_SECRET'),
    jwtIssuer: env.GABAH_JWT_ISSUER || 'gabah.local',
    jwtAudience: env.GABAH_JWT_AUDIENCE || 'gabah-api',
  },

  auth: {
    sessionExpiryHours: Number(env.GABAH_DEFAULT_SESSION_HOURS) || 24,
    refreshExpiryDays: Number(env.GABAH_REFRESH_EXPIRY_DAYS) || 14,
    passwordMinLength: Number(env.GABAH_PASSWORD_MIN_LENGTH) || 8,
    requireMultipleFailedAttempts: env.GABAH_REQUIRE_FAILED_ATTEMPTS === 'true',
  },

  security: {
    csp: env.GABAH_CSP || "default-src 'self'",
    allowedOrigins: (env.GABAH_ALLOWED_ORIGINS || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    hstsMaxAgeSeconds: Number(env.GABAH_HSTS_MAX_AGE_SECONDS) || 31536000,
  },

  redis: {
    url: env.REDIS_URL || 'redis://localhost:6379',
  },

  log: {
    level: (env.GABAH_LOG_LEVEL || 'info').toLowerCase(),
    json: env.GABAH_LOG_JSON === 'true',
  },
};

// Validate in non-development environments
if (config.nodeEnv !== 'development') {
  if (!env.GABAH_SESSION_COOKIE) throw new Error('GABAH_SESSION_COOKIE is required in production');
  if (!env.GABAH_JWT_SECRET) throw new Error('GABAH_JWT_SECRET is required in production');
}
