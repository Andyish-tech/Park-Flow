import { z } from 'zod';

export const createSlotsSchema = z.object({
  slotNumbers: z.array(z.string().trim().min(1).max(30)).min(1).max(200).refine((values) => new Set(values.map((value) => value.toUpperCase())).size === values.length, 'Slot numbers must be unique.'),
  slotType: z.enum(['STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE']).default('STANDARD'),
}).strict();

export const slotFilterSchema = z.object({
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE']).optional(),
  slotType: z.enum(['STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).strict();

export const updateSlotSchema = z.object({
  slotNumber: z.string().trim().min(1).max(30).optional(),
  slotType: z.enum(['STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE']).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');
export const slotStatusSchema = z.object({ status: z.enum(['AVAILABLE', 'MAINTENANCE']) }).strict();
