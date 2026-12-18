import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export type UserRole = 'admin' | 'seller';
export type Session = { sub: string; email: string; role: UserRole; establishmentId: string; exp: number };
const secret = () => import.meta.env.JWT_SECRET;

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  return derived.length === Buffer.from(key, 'hex').length && timingSafeEqual(derived, Buffer.from(key, 'hex'));
}

export function createSession(session: Omit<Session, 'exp'>, ttlSeconds = 60 * 60 * 8): string {
  const payload = Buffer.from(JSON.stringify({ ...session, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString('base64url');
  const signature = createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function readSession(token?: string): Session | null {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = createHmac('sha256', secret()).update(payload).digest('base64url');
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Session;
    return session.exp > Math.floor(Date.now() / 1000) ? session : null;
  } catch { return null; }
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
