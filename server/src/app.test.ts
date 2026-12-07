import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
process.env.NODE_ENV = 'test';
const { default: app } = await import('./index.ts');

test('health route is exposed', async () => { const response = await request(app).get('/api/health'); assert.equal(response.status, 200); assert.deepEqual(response.body, { status: 'ok', service: 'shark-gift-cards-api' }); });
