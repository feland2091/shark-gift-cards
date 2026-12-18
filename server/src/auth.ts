import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const secret = () => process.env.JWT_SECRET ?? 'development-only-secret';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const key = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${key}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  return timingSafeEqual(derived, Buffer.from(key, 'hex'));
}

export type UserRole = 'admin' | 'manager' | 'seller';
type Session = { sub: string; role: UserRole; establishmentId: string; exp: number };

export function createToken(session: Omit<Session, 'exp'>, ttlSeconds = 60 * 60 * 8): string {
  const payload = Buffer.from(JSON.stringify({ ...session, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString('base64url');
  const signature = createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function readToken(token: string): Session | null {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = createHmac('sha256', secret()).update(payload).digest('base64url');
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  const session = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Session;
  return session.exp > Math.floor(Date.now() / 1000) ? session : null;
}

declare global { namespace Express { interface Request { user?: Session } } }

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization');
  const session = header?.startsWith('Bearer ') ? readToken(header.slice(7)) : null;
  if (!session) { res.status(401).json({ error: 'Authentication required' }); return; }
  req.user = session;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'admin') { res.status(403).json({ error: 'Administrator role required' }); return; }
  next();
}
