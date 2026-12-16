import { z } from 'zod';

const priceFields = {
  name: z.string().trim().min(2).max(120),
  vehicleType: z.enum(['MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER']).nullable().optional(),
  hourlyRate: z.coerce.number().finite().min(0).max(1_000_000),
  minimumCharge: z.coerce.number().finite().min(0).max(1_000_000).default(0),
  minimumBillableDuration: z.coerce.number().int().min(1).max(10_080).default(60),
  graceMinutes: z.coerce.number().int().min(0).max(1_440).default(0),
  currency: z.string().trim().length(3).toUpperCase().default('RWF'),
  effectiveDate: z.coerce.date().default(() => new Date()),
  effectiveUntil: z.coerce.date().nullable().optional(),
  active: z.boolean().default(true),
};

export const createPricingRuleSchema = z.object(priceFields).strict().refine((value) => !value.effectiveUntil || value.effectiveUntil > value.effectiveDate, 'effectiveUntil must be after effectiveDate.');
export const updatePricingRuleSchema = z.object({
  name: priceFields.name.optional(),
  vehicleType: priceFields.vehicleType,
  hourlyRate: priceFields.hourlyRate.optional(),
  minimumCharge: priceFields.minimumCharge.optional(),
  minimumBillableDuration: priceFields.minimumBillableDuration.optional(),
  graceMinutes: priceFields.graceMinutes.optional(),
  currency: priceFields.currency.optional(),
  effectiveDate: priceFields.effectiveDate.optional(),
  effectiveUntil: priceFields.effectiveUntil,
  active: priceFields.active.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');
