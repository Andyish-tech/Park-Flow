import { z } from 'zod';
import { createUserService } from './user.service.js';
import { createUserSchema, updateUserSchema } from './user.validators.js';
import { paginationSchema } from '../../utils/pagination.js';

const service = createUserService();
const userIdSchema = z.object({ userId: z.string().min(1).max(30) }).strict();
const listSchema = paginationSchema.extend({ facilityId: z.string().min(1).max(30).optional() });

export const listUsers = async (request, response) => response.json({ success: true, data: await service.list(request.user, request.validated.query) });
export const getUser = async (request, response) => response.json({ success: true, data: { user: await service.get(request.user, request.validated.params.userId) } });
export const createUser = async (request, response) => response.status(201).json({ success: true, data: { user: await service.create(request.user, request.validated.body) } });
export const updateUser = async (request, response) => response.json({ success: true, data: { user: await service.update(request.user, request.validated.params.userId, request.validated.body) } });

export const userSchemas = { id: userIdSchema, list: listSchema, create: createUserSchema, update: updateUserSchema };
