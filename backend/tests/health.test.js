import request from 'supertest';
import { describe, expect, it } from '@jest/globals';
import { createApp } from '../src/app.js';

const timestampPattern = /^\d{4}-\d{2}-\d{2}T/;

describe('GET /api/v1/health', () => {
  it('reports a reachable database without including configuration secrets', async () => {
    const response = await request(createApp({ checkDatabase: async () => true }))
      .get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: { status: 'ok', environment: 'test', database: { status: 'connected' } },
    });
    expect(response.body.data.timestamp).toMatch(timestampPattern);
    expect(JSON.stringify(response.body)).not.toContain('test:test');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('returns degraded status when the database is unavailable', async () => {
    const response = await request(createApp({
      checkDatabase: async () => { throw new Error('database unavailable'); },
    })).get('/api/v1/health');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      success: false,
      data: { status: 'degraded', database: { status: 'disconnected' } },
    });
  });
});

describe('API fallback', () => {
  it('returns a consistent JSON 404 response', async () => {
    const response = await request(createApp({ checkDatabase: async () => true }))
      .get('/api/v1/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      error: { code: 'NOT_FOUND' },
    });
  });
});
