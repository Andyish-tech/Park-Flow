import { Router } from 'express';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { changeFacilityStatus, createFacility, facilitySchemas, getFacility, listFacilities, updateFacility } from './facility.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', listFacilities);
router.post('/', requireRoles('OWNER'), validate({ body: facilitySchemas.create }), createFacility);
router.get('/:facilityId', validate({ params: facilitySchemas.id }), getFacility);
router.patch('/:facilityId', requireRoles('OWNER', 'MANAGER'), validate({ params: facilitySchemas.id, body: facilitySchemas.update }), updateFacility);
router.patch('/:facilityId/status', requireRoles('OWNER'), validate({ params: facilitySchemas.id, body: facilitySchemas.status }), changeFacilityStatus);
export default router;
