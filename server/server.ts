// server/server.ts
// Thin HTTP entry point. Application bootstrap is in server/app/routes.ts.

import 'dotenv/config';
import express from 'express';
import { config } from './config/config';
import { createApp } from './app/routes';
import { connectToDatabase, db as pgDb } from './infrastructure/db';
import { cleanupExpiredSessions } from './infrastructure/session-store';

async function main(): Promise<void> {
  console.log(`[server] Node environment: ${config.nodeEnv}`);
  console.log(`[server] Port: ${config.port}`);
  console.log('[server] Connecting to PostgreSQL...');

  try {
    await connectToDatabase();
    console.log('[server] PostgreSQL connection established');
  } catch (err) {
    console.error('[server] Failed to connect to database:', err);
    process.exit(1);
  }

  const app = createApp();

  // Cleanup scheduled job (runs every hour)
  setInterval(async () => {
    const cleaned = await cleanupExpiredSessions();
    if (cleaned > 0) {
      console.log(`[server] Cleaned ${cleaned} expired sessions`);
    }
  }, 60 * 60 * 1000).unref();

  const server = app.listen(config.port, () => {
    console.log(`[server] Listening on port ${config.port}`);
    console.log(`[server] Health check: http://localhost:${config.port}/health`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[server] Received ${signal}, shutting down...`);
    server.close(async () => {
      await cleanupExpiredSessions();
      await pgDb.end();
      console.log('[server] Closed');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('[server] Fatal error:', err);
  process.exit(1);
});
