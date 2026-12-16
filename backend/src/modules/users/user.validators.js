import { z } from 'zod';

const optionalPhone = z.string().trim().min(7).max(32).optional().nullable();
export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191),
  phone: optionalPhone,
  password: z.string().min(12).max(128),
  role: z.enum(['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER']),
  facilityId: z.string().min(1).max(30).optional().nullable(),
}).strict();

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(191).optional(),
  phone: optionalPhone,
  role: z.enum(['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
  facilityId: z.string().min(1).max(30).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');
