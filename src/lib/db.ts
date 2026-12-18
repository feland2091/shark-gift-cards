import pg from 'pg';

let pool: pg.Pool | undefined;

export function getPool() {
  if (pool) return pool;
  const connectionString = import.meta.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required');
  pool = new pg.Pool({ connectionString, max: 2, ssl: import.meta.env.PROD ? { rejectUnauthorized: false } : undefined });
  return pool;
}
