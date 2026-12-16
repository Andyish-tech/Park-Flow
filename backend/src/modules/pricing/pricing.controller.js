import { z } from 'zod';
import { createPricingService } from './pricing.service.js';
import { createPricingRuleSchema, updatePricingRuleSchema } from './pricing.validators.js';

const service = createPricingService();
const facilityParams = z.object({ facilityId: z.string().min(1).max(30) }).strict();
const ruleParams = facilityParams.extend({ ruleId: z.string().min(1).max(30) });

export const listPricingRules = async (request, response) => response.json({ success: true, data: { pricingRules: await service.list(request.user, request.validated.params.facilityId) } });
export const getPricingRule = async (request, response) => response.json({ success: true, data: { pricingRule: await service.get(request.user, request.validated.params.facilityId, request.validated.params.ruleId) } });
export const createPricingRule = async (request, response) => response.status(201).json({ success: true, data: { pricingRule: await service.save(request.user, request.validated.params.facilityId, request.validated.body) } });
export const updatePricingRule = async (request, response) => response.json({ success: true, data: { pricingRule: await service.save(request.user, request.validated.params.facilityId, request.validated.body, request.validated.params.ruleId) } });
export const pricingSchemas = { facility: facilityParams, rule: ruleParams, create: createPricingRuleSchema, update: updatePricingRuleSchema };
