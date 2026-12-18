export function jsonResponse(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, { status });
}
