import request from 'supertest';
import { describe, expect, it } from '@jest/globals';
import { createApp } from '../src/app.js';

describe('OpenAPI and API safety surface', () => {
  it('serves interactive Swagger UI and a synchronized OpenAPI document', async () => {
    const app = createApp({ checkDatabase: async () => true });
    const ui = await request(app).get('/api-docs/');
    expect(ui.status).toBe(200);
    expect(ui.text).toContain('swagger-ui');

    const spec = await request(app).get('/api-docs.json');
    expect(spec.status).toBe(200);
    expect(spec.body.paths['/auth/login'].post.security).toEqual([]);
    expect(spec.body.paths['/facilities/{facilityId}/vehicles'].post.security).toEqual([{ BearerAuth: [] }]);
    expect(spec.body.components.securitySchemes.BearerAuth.scheme).toBe('bearer');
    expect(spec.body.paths['/payments/{paymentId}/confirm']).toBeDefined();
    expect(spec.body.paths['/api/endpoint-that-does-not-exist']).toBeUndefined();
  });

  it('returns a safe JSON error for malformed request JSON', async () => {
    const app = createApp({ checkDatabase: async () => true });
    const response = await request(app).post('/api/v1/auth/login')
      .set('Content-Type', 'application/json').send('{invalid');
    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({ code: 'INVALID_JSON' });
    expect(response.body.error).not.toHaveProperty('stack');
  });
});
