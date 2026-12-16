import jwt from 'jsonwebtoken';
import { describe, expect, it, jest } from '@jest/globals';
import { createAuthenticate, requireRoles } from '../src/middleware/auth.middleware.js';

const secret = 'test-signing-secret-with-more-than-32-characters';
const user = { id: 'u-1', role: 'ATTENDANT', status: 'ACTIVE', tokenVersion: 2 };
function request(token) {
  return { get: () => token ? `Bearer ${token}` : undefined };
}

describe('authentication middleware', () => {
  it('rejects missing or stale bearer tokens', async () => {
    const next = jest.fn();
    const authenticate = createAuthenticate({ db: { user: { findUnique: jest.fn(async () => user) } }, secret });
    await authenticate(request(), {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });

    const staleToken = jwt.sign({ ver: 1 }, secret, { subject: user.id, expiresIn: '1h' });
    await authenticate(request(staleToken), {}, next);
    expect(next.mock.calls[1][0]).toMatchObject({ status: 401, code: 'INVALID_TOKEN' });
  });

  it('attaches an active user from a valid JWT', async () => {
    const token = jwt.sign({ ver: user.tokenVersion }, secret, { subject: user.id, expiresIn: '1h' });
    const req = request(token);
    const next = jest.fn();
    const authenticate = createAuthenticate({ db: { user: { findUnique: async () => user } }, secret });

    await authenticate(req, {}, next);
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledWith();
  });

  it('enforces allowed roles at the middleware boundary', () => {
    const next = jest.fn();
    requireRoles('OWNER', 'MANAGER')({ user: { role: 'ATTENDANT' } }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });
});
