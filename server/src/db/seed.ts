import { pool } from './pool.js';
import { hashPassword } from '../auth.js';

const email = process.env.ADMIN_EMAIL ?? 'chuetech';
const password = process.env.ADMIN_PASSWORD;
if (!password) throw new Error('Set ADMIN_PASSWORD before running the seed command');

const establishment = await pool.query("INSERT INTO establishments (name, slug) VALUES ('chuetech - Agencia Informática', 'chuetech') ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id");
await pool.query('INSERT INTO users (establishment_id, email, password_hash, role) VALUES ($1, $2, $3, \'admin\') ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = \'admin\', is_active = true', [establishment.rows[0].id, email, hashPassword(password)]);
await pool.end();
console.log(`Admin seed completed for ${email}`);
