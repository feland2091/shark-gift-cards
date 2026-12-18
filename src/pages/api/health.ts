import { jsonResponse } from '../../lib/http';

export const GET = () => jsonResponse({ status: 'ok', service: 'shark-gift-cards-api' });
