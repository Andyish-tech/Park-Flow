import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { dashboardQuerySchema, getDashboard } from './dashboard.controller.js';

const router = Router();
router.get('/dashboard', authenticate, validate({ query: dashboardQuerySchema }), getDashboard);
export default router;
