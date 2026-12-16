import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';

function normalizeIdentifier(value) {
  const trimmed = value.trim();
  return trimmed.includes('@') ? trimmed.toLowerCase() : trimmed.replace(/[\s().-]/g, '');
}

function toPublicUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    facilityId: user.facilityId,
    createdAt: user.createdAt,
  };
}

export function createAuthService({ db = prisma, secret = env.JWT_SECRET, expiresIn = env.JWT_EXPIRES_IN } = {}) {
  return {
    async login({ identifier, password }) {
      const normalized = normalizeIdentifier(identifier);
      const where = normalized.includes('@') ? { email: normalized } : { phone: normalized };
      const user = await db.user.findUnique({ where });
      if (!user || user.status !== 'ACTIVE' || !await bcrypt.compare(password, user.passwordHash)) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'The email/phone or password is incorrect.');
      }

      const accessToken = jwt.sign(
        { ver: user.tokenVersion },
        secret,
        { subject: user.id, expiresIn, algorithm: 'HS256' },
      );
      return { accessToken, tokenType: 'Bearer', expiresIn, user: toPublicUser(user) };
    },

    async logout(user) {
      return db.$transaction(async (tx) => {
        const updated = await tx.user.update({
          where: { id: user.id },
          data: { tokenVersion: { increment: 1 } },
        });
        await tx.auditLog.create({
          data: {
            userId: user.id,
            facilityId: user.facilityId,
            action: 'AUTH_LOGOUT',
            entityType: 'User',
            entityId: user.id,
            description: 'User signed out and their access tokens were invalidated.',
            metadata: {},
          },
        });
        return { id: updated.id, signedOut: true };
      });
    },
  };
}
