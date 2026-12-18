import type { APIRoute } from 'astro';
import { jsonResponse } from '../../../lib/http';

export const POST: APIRoute = ({ cookies }) => {
  cookies.delete('sgc_session', { path: '/' });
  return jsonResponse({ ok: true });
};
