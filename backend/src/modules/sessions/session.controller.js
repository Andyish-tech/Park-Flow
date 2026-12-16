import { z } from 'zod';
import { createSessionService } from './session.service.js';
import { sessionIdSchema, sessionListSchema } from './session.validators.js';

const service = createSessionService();
const facilitySchema = z.object({ facilityId: z.string().min(1).max(30) }).strict();

export const listSessions = async (request, response) => response.json({ success: true, data: await service.list(request.user, request.validated.query) });
export const listActiveSessions = async (request, response) => response.json({ success: true, data: await service.list(request.user, request.validated.query, { activeOnly: true }) });
export const getSession = async (request, response) => response.json({ success: true, data: { session: await service.get(request.user, request.validated.params.sessionId, request.validated.params.facilityId) } });
export const previewCheckout = async (request, response) => response.json({ success: true, data: { checkout: await service.checkoutPreview(request.user, request.validated.params.sessionId, request.validated.params.facilityId) } });
export const sessionSchemas = { list: sessionListSchema, id: sessionIdSchema, facility: facilitySchema };
