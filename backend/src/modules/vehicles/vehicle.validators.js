import { z } from 'zod';

export const registerVehicleSchema = z.object({
  registrationNumber: z.string().trim().min(3).max(32),
  vehicleType: z.enum(['MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER']),
  customerPhone: z.string().trim().min(7).max(32).optional().nullable(),
  parkingSlotId: z.string().trim().min(1).max(30),
}).strict();

export const vehicleListSchema = z.object({
  facilityId: z.string().min(1).max(30),
  registrationNumber: z.string().trim().max(32).optional(),
  vehicleType: z.enum(['MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).strict();

export const vehicleIdSchema = z.object({ vehicleId: z.string().min(1).max(30) }).strict();
export const updateVehicleSchema = z.object({
  vehicleType: z.enum(['MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER']).optional(),
  customerPhone: z.string().trim().min(7).max(32).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');
