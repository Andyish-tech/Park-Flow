import { z } from 'zod';

const facilitySessionParams = z.object({ facilityId: z.string().min(1).max(30), sessionId: z.string().min(1).max(30) }).strict();
const paymentIdParams = z.object({ paymentId: z.string().min(1).max(30) }).strict();
const receiptParams = z.object({ receiptNumber: z.string().min(1).max(50) }).strict();
const listQuery = z.object({
  facilityId: z.string().min(1).max(30),
  status: z.enum(['PENDING', 'SUCCESS', 'FAILED', 'VOIDED']).optional(),
  method: z.enum(['CASH', 'MOBILE_MONEY']).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  order: z.enum(['asc', 'desc']).default('desc'),
}).strict().refine((value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to), 'from must be earlier than or equal to to.');
const confirmSchema = z.object({ outcome: z.enum(['SUCCESS', 'FAILED']) }).strict();

export const paymentSchemas = { facilitySession: facilitySessionParams, paymentId: paymentIdParams, receipt: receiptParams, list: listQuery, confirm: confirmSchema };
