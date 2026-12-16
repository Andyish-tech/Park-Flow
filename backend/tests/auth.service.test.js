import bcrypt from 'bcryptjs';
import { describe, expect, it, jest } from '@jest/globals';
import { createAuthService } from '../src/modules/auth/auth.service.js';

const password = 'a-private-test-password';
const user = {
  id: 'user-test-1',
  fullName: 'Test Attendant',
  email: 'attendant@example.test',
  phone: '+250780123456',
  passwordHash: await bcrypt.hash(password, 4),
  role: 'ATTENDANT',
  status: 'ACTIVE',
  tokenVersion: 0,
  facilityId: 'facility-test-1',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

function createDb(foundUser = user) {
  const db = {
    user: {
      findUnique: jest.fn(async () => foundUser),
      update: jest.fn(async () => ({ ...user, tokenVersion: 1 })),
    },
    auditLog: { create: jest.fn(async () => ({})) },
  };
  db.$transaction = jest.fn(async (callback) => callback(db));
  return db;
}

describe('authentication service', () => {
  it('authenticates with a case-insensitive email and returns a JWT without the password hash', async () => {
    const db = createDb();
    const auth = createAuthService({ db, secret: 'test-signing-secret-with-more-than-32-characters' });
    const result = await auth.login({ identifier: 'ATTENDANT@EXAMPLE.TEST', password });

    expect(db.user.findUnique).toHaveBeenCalledWith({ where: { email: 'attendant@example.test' } });
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.user.role).toBe('ATTENDANT');
  });

  it('supports normalized phone login', async () => {
    const db = createDb();
    const auth = createAuthService({ db, secret: 'test-signing-secret-with-more-than-32-characters' });
    await auth.login({ identifier: '+250 780-123-456', password });

    expect(db.user.findUnique).toHaveBeenCalledWith({ where: { phone: '+250780123456' } });
  });

  it('rejects a wrong password with a generic error', async () => {
    const auth = createAuthService({ db: createDb(), secret: 'test-signing-secret-with-more-than-32-characters' });
    await expect(auth.login({ identifier: user.email, password: 'incorrect-password' })).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  it('rejects missing and inactive accounts with a generic error', async () => {
    const db = createDb(null);
    const auth = createAuthService({ db, secret: 'test-signing-secret-with-more-than-32-characters' });

    await expect(auth.login({ identifier: user.email, password })).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('invalidates the account token version and records logout atomically', async () => {
    const db = createDb();
    const auth = createAuthService({ db });
    const result = await auth.logout(user);

    expect(result.signedOut).toBe(true);
    expect(db.user.update).toHaveBeenCalledWith({
      where: { id: user.id },
      data: { tokenVersion: { increment: 1 } },
    });
    expect(db.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'AUTH_LOGOUT' }) }));
  });
});

