import { z } from 'zod';
import { createAuditService } from './audit.service.js';

const service = createAuditService();
const listSchema = z.object({
  facilityId: z.string().min(1).max(30),
  action: z.string().trim().max(100).optional(),
  entityType: z.string().trim().max(100).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).strict().refine((value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to), 'from must be earlier than or equal to to.');
const itemSchema = z.object({ facilityId: z.string().min(1).max(30), logId: z.string().min(1).max(30) }).strict();

export const auditSchemas = { list: listSchema, item: itemSchema };
export const listAuditLogs = async (request, response) => response.json({ success: true, data: await service.list(request.user, request.validated.query) });
export const getAuditLog = async (request, response) => response.json({ success: true, data: { auditLog: await service.get(request.user, request.validated.params.facilityId, request.validated.params.logId) } });
