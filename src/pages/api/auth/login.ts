import type { APIRoute } from 'astro';
import { getPool } from '../../../lib/db';
import { createSession, verifyPassword } from '../../../lib/auth';
import { errorResponse, jsonResponse } from '../../../lib/http';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json() as { email?: string; password?: string };
    if (!body.email || !body.password) return errorResponse('Email and password are required');
    const result = await getPool().query('SELECT id, email, password_hash, role, establishment_id, is_active FROM users WHERE email = $1', [body.email.toLowerCase().trim()]);
    const user = result.rows[0];
    if (!user || !user.is_active || !verifyPassword(body.password, user.password_hash)) return errorResponse('Credenciales inválidas o cuenta desactivada', 401);
    cookies.set('sgc_session', createSession({ sub: user.id, email: user.email, role: user.role, establishmentId: user.establishment_id }), { httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 8 });
    return jsonResponse({ user: { id: user.id, email: user.email, role: user.role } });
  } catch (error) {
    console.error('Astro login error', error);
    return errorResponse('No fue posible conectar con la base de datos', 503);
  }
};
