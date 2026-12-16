import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { getSession, listActiveSessions, listSessions, previewCheckout, sessionSchemas } from './session.controller.js';

const router = Router();
router.get('/sessions', authenticate, validate({ query: sessionSchemas.list }), listSessions);
router.get('/sessions/active', authenticate, validate({ query: sessionSchemas.list }), listActiveSessions);
router.get('/facilities/:facilityId/sessions/:sessionId', authenticate, validate({ params: sessionSchemas.id }), getSession);
router.post('/facilities/:facilityId/sessions/:sessionId/checkout', authenticate, validate({ params: sessionSchemas.id, body: sessionSchemas.emptyBody ?? undefined }), previewCheckout);
export default router;
