import { Router } from 'express';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { createPricingRule, getPricingRule, listPricingRules, pricingSchemas, updatePricingRule } from './pricing.controller.js';

const router = Router();
router.get('/facilities/:facilityId/pricing-rules', authenticate, validate({ params: pricingSchemas.facility }), listPricingRules);
router.post('/facilities/:facilityId/pricing-rules', authenticate, requireRoles('OWNER', 'MANAGER'), validate({ params: pricingSchemas.facility, body: pricingSchemas.create }), createPricingRule);
router.get('/facilities/:facilityId/pricing-rules/:ruleId', authenticate, validate({ params: pricingSchemas.rule }), getPricingRule);
router.patch('/facilities/:facilityId/pricing-rules/:ruleId', authenticate, requireRoles('OWNER', 'MANAGER'), validate({ params: pricingSchemas.rule, body: pricingSchemas.update }), updatePricingRule);
export default router;
