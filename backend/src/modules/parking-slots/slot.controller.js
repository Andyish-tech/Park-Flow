import { z } from 'zod';
import { createParkingSlotService } from './slot.service.js';
import { createSlotsSchema, slotFilterSchema, slotStatusSchema, updateSlotSchema } from './slot.validators.js';

const service = createParkingSlotService();
const facilityIdSchema = z.object({ facilityId: z.string().min(1).max(30) }).passthrough();
const slotIdSchema = z.object({ facilityId: z.string().min(1).max(30), slotId: z.string().min(1).max(30) }).strict();

export const listSlots = async (request, response) => response.json({ success: true, data: await service.list(request.user, request.validated.params.facilityId, request.validated.query) });
export const getSlot = async (request, response) => response.json({ success: true, data: { slot: await service.get(request.user, request.validated.params.facilityId, request.validated.params.slotId) } });
export const createSlots = async (request, response) => response.status(201).json({ success: true, data: { slots: await service.createMany(request.user, request.validated.params.facilityId, request.validated.body) } });
export const updateSlot = async (request, response) => response.json({ success: true, data: { slot: await service.update(request.user, request.validated.params.facilityId, request.validated.params.slotId, request.validated.body) } });
export const changeSlotStatus = async (request, response) => response.json({ success: true, data: { slot: await service.setStatus(request.user, request.validated.params.facilityId, request.validated.params.slotId, request.validated.body.status) } });
export const slotSchemas = { facilityId: facilityIdSchema, slotId: slotIdSchema, list: slotFilterSchema, create: createSlotsSchema, update: updateSlotSchema, status: slotStatusSchema };
