import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { createAuthService } from './auth.service.js';

const service = createAuthService();
const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(191),
  password: z.string().min(1).max(128),
}).strict();

export const login = async (request, response) => {
  const result = await service.login(request.validated.body);
  await prisma.auditLog.create({
    data: {
      userId: result.user.id,
      facilityId: result.user.facilityId,
      action: 'AUTH_LOGIN',
      entityType: 'User',
      entityId: result.user.id,
      description: 'User signed in successfully.',
      metadata: { role: result.user.role },
    },
  });
  response.json({ success: true, data: result });
};

export const logout = async (request, response) => {
  const data = await service.logout(request.user);
  response.json({ success: true, data });
};

export const me = async (request, response) => {
  const user = request.user;
  if (!user) throw new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.');
  response.json({
    success: true,
    data: {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        facilityId: user.facilityId,
        createdAt: user.createdAt,
      },
    },
  });
};

export { loginSchema };
