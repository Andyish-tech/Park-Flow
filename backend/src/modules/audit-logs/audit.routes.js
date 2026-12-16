import { Router } from 'express';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { auditSchemas, getAuditLog, listAuditLogs } from './audit.controller.js';

const router = Router();
router.use(authenticate, requireRoles('OWNER', 'MANAGER'));
router.get('/', validate({ query: auditSchemas.list }), listAuditLogs);
router.get('/:facilityId/:logId', validate({ params: auditSchemas.item }), getAuditLog);
export default router;
