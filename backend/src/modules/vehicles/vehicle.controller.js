import { z } from 'zod';
import { createVehicleService } from './vehicle.service.js';
import { storeVehiclePhoto, removeVehiclePhoto, vehiclePhotoPath } from '../../middleware/vehicle-upload.middleware.js';
import { registerVehicleSchema, updateVehicleSchema, vehicleIdSchema, vehicleListSchema } from './vehicle.validators.js';
import { AppError } from '../../utils/AppError.js';

const service = createVehicleService();
const facilityIdSchema = z.object({ facilityId: z.string().min(1).max(30) }).strict();

export const registerVehicle = async (request, response) => {
  const photoReference = await storeVehiclePhoto(request.file);
  try {
    const result = await service.register(request.user, request.validated.params.facilityId, request.validated.body, photoReference);
    response.status(201).json({ success: true, data: result });
  } catch (error) {
    await removeVehiclePhoto(photoReference);
    throw error;
  }
};

export const listVehicles = async (request, response) => response.json({ success: true, data: await service.list(request.user, request.validated.query) });
export const getVehicle = async (request, response) => response.json({ success: true, data: { vehicle: await service.get(request.user, request.validated.params.vehicleId) } });
export const updateVehicle = async (request, response) => response.json({ success: true, data: { vehicle: await service.update(request.user, request.validated.params.vehicleId, request.validated.body) } });

export const getVehiclePhoto = async (request, response, next) => {
  const vehicle = await service.get(request.user, request.validated.params.vehicleId);
  if (!vehicle.photoReference) throw new AppError(404, 'PHOTO_NOT_FOUND', 'The vehicle has no stored photo.');
  response.set('Cache-Control', 'private, no-store');
  response.sendFile(vehiclePhotoPath(vehicle.photoReference), (error) => {
    if (error && !response.headersSent) next(error);
  });
};

export const vehicleSchemas = { facilityId: facilityIdSchema, list: vehicleListSchema, id: vehicleIdSchema, register: registerVehicleSchema, update: updateVehicleSchema };
