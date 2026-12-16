import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function createAuthenticate({ db = prisma, secret = env.JWT_SECRET } = {}) {
  return async function authenticate(request, _response, next) {
    const value = request.get('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(value);
    if (!match) return next(new AppError(401, 'AUTH_REQUIRED', 'A valid Bearer token is required.'));

    try {
      const claims = jwt.verify(match[1], secret, { algorithms: ['HS256'] });
      if (typeof claims === 'string' || typeof claims.sub !== 'string' || !Number.isInteger(claims.ver)) {
        throw new Error('Invalid token claims.');
      }
      const user = await db.user.findUnique({ where: { id: claims.sub } });
      if (!user || user.status !== 'ACTIVE' || user.tokenVersion !== claims.ver) {
        throw new AppError(401, 'INVALID_TOKEN', 'The access token is invalid or expired.');
      }
      request.user = user;
      return next();
    } catch (error) {
      if (error instanceof AppError) return next(error);
      return next(new AppError(401, 'INVALID_TOKEN', 'The access token is invalid or expired.'));
    }
  };
}

export const authenticate = createAuthenticate();

export function requireRoles(...roles) {
  return (request, _response, next) => {
    if (!request.user) return next(new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.'));
    if (!roles.includes(request.user.role)) return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'));
    return next();
  };
}
