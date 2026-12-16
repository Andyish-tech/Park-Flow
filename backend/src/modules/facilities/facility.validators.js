import { z } from 'zod';

const facilityFields = {
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9_-]+$/),
  location: z.string().trim().min(2).max(150),
  address: z.string().trim().min(5).max(255),
  description: z.string().trim().max(500).optional().nullable(),
  timezone: z.string().trim().min(2).max(64).default('UTC'),
};

export const createFacilitySchema = z.object(facilityFields).strict();
export const updateFacilitySchema = z.object({
  name: facilityFields.name.optional(),
  location: facilityFields.location.optional(),
  address: facilityFields.address.optional(),
  description: facilityFields.description,
  timezone: facilityFields.timezone.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');
export const facilityStatusSchema = z.object({ status: z.enum(['ACTIVE', 'INACTIVE']) }).strict();
