import { z } from 'zod';

export const idParamsSchema = z.object({
  facilityId: z.string().min(1).max(30).optional(),
  slotId: z.string().min(1).max(30).optional(),
  userId: z.string().min(1).max(30).optional(),
  vehicleId: z.string().min(1).max(30).optional(),
  sessionId: z.string().min(1).max(30).optional(),
  paymentId: z.string().min(1).max(30).optional(),
  id: z.string().min(1).max(30).optional(),
}).passthrough();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
}).passthrough();

export const pageResult = (page, limit, total) => ({ page, limit, total, pages: Math.ceil(total / limit) });
export const pageArgs = ({ page, limit }) => ({ skip: (page - 1) * limit, take: limit });
