// server/infrastructure/db.ts
// Pooled Postgres client (shared across the application).
// Uses the same connection configuration as the existing db.ts.

import pg from 'pg';
import { config } from '../config/config';

const pool = new pg.Pool({
  connectionString: config.db.connectionString,
  max: config.db.poolSize,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Type declarations for pg types

export const db = pool;

export async function connectToDatabase(): Promise<void> {
  try {
    const client = await pool.connect();
    client.release();
  } catch (err) {
    console.error('Failed to connect to PostgreSQL:', err);
    throw err;
  }
}

export async function closeDatabase(): Promise<void> {
  try {
    await pool.end();
  } catch (err) {
    console.error('Error closing database pool:', err);
  }
}

export function isPostgresActive(): boolean {
  return pool.totalCount > 0 || pool.waitingCount > 0;
}

export default db;
