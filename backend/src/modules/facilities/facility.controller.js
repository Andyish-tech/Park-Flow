import { z } from 'zod';
import { createFacilityService } from './facility.service.js';
import { createFacilitySchema, facilityStatusSchema, updateFacilitySchema } from './facility.validators.js';

const service = createFacilityService();
const idSchema = z.object({ facilityId: z.string().min(1).max(30) }).strict();

export const listFacilities = async (request, response) => response.json({ success: true, data: { facilities: await service.list(request.user) } });
export const getFacility = async (request, response) => response.json({ success: true, data: { facility: await service.get(request.user, request.validated.params.facilityId) } });
export const createFacility = async (request, response) => response.status(201).json({ success: true, data: { facility: await service.create(request.user, request.validated.body) } });
export const updateFacility = async (request, response) => response.json({ success: true, data: { facility: await service.update(request.user, request.validated.params.facilityId, request.validated.body) } });
export const changeFacilityStatus = async (request, response) => response.json({ success: true, data: { facility: await service.setStatus(request.user, request.validated.params.facilityId, request.validated.body.status) } });

export const facilitySchemas = {
  id: idSchema,
  create: createFacilitySchema,
  update: updateFacilitySchema,
  status: facilityStatusSchema,
};
