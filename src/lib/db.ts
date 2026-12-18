import pg from 'pg';

const connectionString = import.meta.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required');

export const pool = new pg.Pool({
  connectionString,
  max: 2,
  ssl: import.meta.env.PROD ? { rejectUnauthorized: false } : undefined,
});
