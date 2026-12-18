import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pool } from './pool.ts';

const migration = await readFile(join(process.cwd(), 'src', 'db', 'migrations', '001_initial.sql'), 'utf8');
await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
await pool.query("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check").catch(() => undefined);
await pool.query("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin','manager','seller'))").catch(() => undefined);
if (process.argv[2] === 'rollback') { await pool.query('DROP TABLE IF EXISTS movements, gift_cards, users, establishments CASCADE'); await pool.query("DELETE FROM schema_migrations WHERE version = '001_initial'"); console.log('Rolled back 001_initial'); } else { const { rowCount } = await pool.query("SELECT 1 FROM schema_migrations WHERE version = '001_initial'"); if (!rowCount) { await pool.query('BEGIN'); try { await pool.query(migration); await pool.query("INSERT INTO schema_migrations(version) VALUES ('001_initial')"); await pool.query('COMMIT'); console.log('Applied 001_initial'); } catch (error) { await pool.query('ROLLBACK'); throw error; } } else console.log('No pending migrations'); }
await pool.end();
