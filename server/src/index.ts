import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { randomBytes, createHash } from 'node:crypto';
import { pool } from './db/pool.js';
import { createToken, hashPassword, requireAdmin, requireAuth, verifyPassword } from './auth.js';

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json());
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'shark-gift-cards-api' }));
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) { res.status(400).json({ error: 'Email and password are required' }); return; }
  try {
    const result = await pool.query('SELECT id, password_hash, role, establishment_id, is_active FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = result.rows[0];
    if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) { res.status(401).json({ error: 'Usuario o contraseña incorrectos' }); return; }
    res.json({ token: createToken({ sub: user.id, role: user.role, establishmentId: user.establishment_id }), user: { id: user.id, email, role: user.role } });
  } catch (error) {
    console.error('Login database error:', error);
    res.status(503).json({ error: 'La base de datos no está disponible. Ejecuta las migraciones y crea el usuario administrador.' });
  }
});

app.get('/api/users', requireAuth, requireAdmin, async (req, res) => {
  const result = await pool.query("SELECT id, email, role, CASE WHEN role = 'admin' THEN password_hash ELSE '[protegido]' END AS password_hash, is_active, created_at FROM users WHERE establishment_id = $1 ORDER BY created_at ASC", [req.user!.establishmentId]);
  res.json({ users: result.rows });
});

app.post('/api/users', requireAuth, requireAdmin, async (req, res) => {
  const { email, password, role = 'seller' } = req.body as { email?: string; password?: string; role?: 'admin' | 'manager' | 'seller' };
  if (!email || !password || !['admin', 'manager', 'seller'].includes(role)) { res.status(400).json({ error: 'email, password and a valid role are required' }); return; }
  const user = await pool.query('INSERT INTO users (establishment_id, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, email, role', [req.user!.establishmentId, email.toLowerCase().trim(), hashPassword(password), role]);
  res.status(201).json(user.rows[0]);
});

app.post('/api/gift-cards', requireAuth, async (req, res) => {
  const amount = Number(req.body?.amount);
  if (!Number.isInteger(amount) || amount <= 5000) { res.status(400).json({ error: 'Amount must be an integer greater than 5000' }); return; }
  const publicToken = `SHARK-${randomBytes(12).toString('hex').toUpperCase()}`;
  const codeHash = createHash('sha256').update(publicToken).digest('hex');
  const createdAt = new Date();
  const expiresAt = new Date(createdAt); expiresAt.setMonth(expiresAt.getMonth() + 3);
  const card = await pool.query('INSERT INTO gift_cards (establishment_id, public_token, code_hash, initial_balance, balance, created_by, expires_at) VALUES ($1, $2, $3, $4, $4, $5, $6) RETURNING id, public_token, initial_balance, balance, status, created_at, expires_at', [req.user!.establishmentId, publicToken, codeHash, amount, req.user!.sub, expiresAt]);
  res.status(201).json(card.rows[0]);
});

app.get('/api/gift-cards', requireAuth, async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  if (status && !['active', 'blocked', 'cancelled'].includes(status)) { res.status(400).json({ error: 'Invalid Gift Card status' }); return; }
  const result = await pool.query(
    `SELECT id, public_token, initial_balance, balance, status, created_at, expires_at
     FROM gift_cards
     WHERE establishment_id = $1
       AND ($2 = '' OR public_token ILIKE '%' || $2 || '%')
       AND ($3 = '' OR status = $3)
     ORDER BY created_at DESC
     LIMIT 100`,
    [req.user!.establishmentId, search, status]
  );
  res.json({ cards: result.rows });
});

app.get('/api/gift-cards/:token', requireAuth, async (req, res) => {
  const result = await pool.query('SELECT id, public_token, initial_balance, balance, status, created_at, expires_at FROM gift_cards WHERE public_token = $1 AND establishment_id = $2', [req.params.token, req.user!.establishmentId]);
  const card = result.rows[0];
  if (!card) { res.status(404).json({ error: 'Gift Card not found' }); return; }
  res.json({ ...card, expired: new Date(card.expires_at) <= new Date() });
});

app.post('/api/gift-cards/:token/top-ups', requireAuth, async (req, res) => {
  const amount = Number(req.body?.amount);
  const idempotencyKey = req.header('idempotency-key');
  if (!Number.isInteger(amount) || amount <= 0) { res.status(400).json({ error: 'Top-up amount must be a positive integer' }); return; }
  if (!idempotencyKey) { res.status(400).json({ error: 'Idempotency-Key header is required' }); return; }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT id, balance_after FROM movements WHERE establishment_id = $1 AND idempotency_key = $2', [req.user!.establishmentId, idempotencyKey]);
    if (existing.rows[0]) { await client.query('COMMIT'); res.json({ movementId: existing.rows[0].id, balance: existing.rows[0].balance_after, duplicate: true }); return; }
    const cardResult = await client.query('SELECT id, balance, status, expires_at FROM gift_cards WHERE public_token = $1 AND establishment_id = $2 FOR UPDATE', [req.params.token, req.user!.establishmentId]);
    const card = cardResult.rows[0];
    if (!card) { await client.query('ROLLBACK'); res.status(404).json({ error: 'Gift Card not found' }); return; }
    if (card.status !== 'active' || new Date(card.expires_at) <= new Date()) { await client.query('ROLLBACK'); res.status(409).json({ error: 'Gift Card is not active' }); return; }
    const balance = Number(card.balance) + amount;
    const movement = await client.query('INSERT INTO movements (gift_card_id, establishment_id, user_id, type, amount, balance_before, balance_after, idempotency_key) VALUES ($1, $2, $3, \'top_up\', $4, $5, $6, $7) RETURNING id, balance_after', [card.id, req.user!.establishmentId, req.user!.sub, amount, card.balance, balance, idempotencyKey]);
    await client.query('UPDATE gift_cards SET balance = $1 WHERE id = $2', [balance, card.id]);
    await client.query('COMMIT');
    res.status(201).json({ movementId: movement.rows[0].id, balance: movement.rows[0].balance_after, duplicate: false });
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
});
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

const port = Number(process.env.PORT ?? 4000);
if (process.env.NODE_ENV !== 'test') app.listen(port, () => console.log(`API listening on port ${port}`));
export default app;
