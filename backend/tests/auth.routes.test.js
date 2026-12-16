import request from 'supertest';
import { describe, expect, it } from '@jest/globals';
import { createApp } from '../src/app.js';

describe('authentication routes', () => {
  const app = createApp({ checkDatabase: async () => true });

  it('rejects access to profile without a token', async () => {
    const response = await request(app).get('/api/v1/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('validates login input before touching the database', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({ identifier: 'x' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
