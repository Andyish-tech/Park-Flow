import { Router } from 'express';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { uploadVehiclePhoto } from '../../middleware/vehicle-upload.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { getVehicle, getVehiclePhoto, listVehicles, registerVehicle, updateVehicle, vehicleSchemas } from './vehicle.controller.js';

const router = Router();
router.get('/vehicles', authenticate, validate({ query: vehicleSchemas.list }), listVehicles);
router.post('/facilities/:facilityId/vehicles', authenticate, requireRoles('OWNER', 'MANAGER', 'ATTENDANT'), uploadVehiclePhoto.single('photo'), validate({ params: vehicleSchemas.facilityId, body: vehicleSchemas.register }), registerVehicle);
router.get('/vehicles/:vehicleId/photo', authenticate, validate({ params: vehicleSchemas.id }), getVehiclePhoto);
router.get('/vehicles/:vehicleId', authenticate, validate({ params: vehicleSchemas.id }), getVehicle);
router.patch('/vehicles/:vehicleId', authenticate, requireRoles('OWNER', 'MANAGER'), validate({ params: vehicleSchemas.id, body: vehicleSchemas.update }), updateVehicle);
export default router;
