import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const EXPECTED_IDLE_ERROR_CODES = new Set([
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08003',
  '08006',
]);

function isExpectedIdleDisconnect(err: NodeJS.ErrnoException & { code?: string }): boolean {
  if (err.code && EXPECTED_IDLE_ERROR_CODES.has(err.code)) {
    return true;
  }
  const message = err.message || '';
  return (
    message.includes('Connection terminated unexpectedly') ||
    message.includes('Connection terminated') ||
    message.includes('server closed the connection unexpectedly') ||
    message.includes('terminating connection due to administrator command')
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      connectionTimeoutMillis: 15000,
      idleTimeoutMillis: 10000,
      allowExitOnIdle: true,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
    });

    global._postgresPool.on('error', (err: NodeJS.ErrnoException & { code?: string }) => {
      // pg.Pool automatically evicts disconnected idle clients and opens a fresh
      // connection on the next query. Ignore expected scale-to-zero/proxy idle drops.
      if (isExpectedIdleDisconnect(err)) {
        return;
      }
      console.warn('SQL pool idle client warning:', err.code ? `${err.code}: ${err.message}` : err.message);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
