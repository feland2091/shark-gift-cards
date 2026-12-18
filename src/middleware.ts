import { defineMiddleware } from 'astro:middleware';
import { readSession } from './lib/auth';

export const onRequest = defineMiddleware(({ cookies, url, locals }, next) => {
  locals.user = readSession(cookies.get('sgc_session')?.value);
  if (url.pathname.startsWith('/backoffice') && !locals.user) return Response.redirect(new URL('/login', url), 302);
  return next();
});
