import { Router } from 'express';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { changeSlotStatus, createSlots, getSlot, listSlots, slotSchemas, updateSlot } from './slot.controller.js';

const router = Router();
router.get('/facilities/:facilityId/slots', authenticate, validate({ params: slotSchemas.facilityId, query: slotSchemas.list }), listSlots);
router.post('/facilities/:facilityId/slots', authenticate, requireRoles('OWNER', 'MANAGER'), validate({ params: slotSchemas.facilityId, body: slotSchemas.create }), createSlots);
router.get('/facilities/:facilityId/slots/:slotId', authenticate, validate({ params: slotSchemas.slotId }), getSlot);
router.patch('/facilities/:facilityId/slots/:slotId', authenticate, requireRoles('OWNER', 'MANAGER'), validate({ params: slotSchemas.slotId, body: slotSchemas.update }), updateSlot);
router.patch('/facilities/:facilityId/slots/:slotId/status', authenticate, requireRoles('OWNER', 'MANAGER'), validate({ params: slotSchemas.slotId, body: slotSchemas.status }), changeSlotStatus);
export default router;
