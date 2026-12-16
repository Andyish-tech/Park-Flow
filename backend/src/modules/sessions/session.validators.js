import { z } from 'zod';

const dateString = z.string().datetime({ offset: true });
export const sessionListSchema = z.object({
  facilityId: z.string().min(1).max(30),
  status: z.enum(['ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
  registrationNumber: z.string().trim().max(32).optional(),
  ticketReference: z.string().trim().max(40).optional(),
  from: dateString.optional(),
  to: dateString.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sortBy: z.enum(['entryTime', 'exitTime', 'createdAt', 'ticketReference']).default('entryTime'),
  order: z.enum(['asc', 'desc']).default('desc'),
}).strict().refine((value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to), 'from must be earlier than or equal to to.');

export const sessionIdSchema = z.object({ facilityId: z.string().min(1).max(30), sessionId: z.string().min(1).max(30) }).strict();
