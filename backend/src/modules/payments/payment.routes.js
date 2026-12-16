import { Router } from 'express';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { confirmMobilePayment, createCashPayment, createMobilePayment, getPayment, getReceipt, getReceiptByNumber, listPayments, paymentRouteSchemas } from './payment.controller.js';

const router = Router();
router.get('/payments', authenticate, validate({ query: paymentRouteSchemas.list }), listPayments);
router.post('/facilities/:facilityId/sessions/:sessionId/payments/cash', authenticate, requireRoles('OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'), validate({ params: paymentRouteSchemas.facilitySession }), createCashPayment);
router.post('/facilities/:facilityId/sessions/:sessionId/payments/mobile-money', authenticate, requireRoles('OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'), validate({ params: paymentRouteSchemas.facilitySession }), createMobilePayment);
router.post('/payments/:paymentId/confirm', authenticate, requireRoles('OWNER', 'MANAGER', 'CASHIER'), validate({ params: paymentRouteSchemas.paymentId, body: paymentRouteSchemas.confirm }), confirmMobilePayment);
router.get('/facilities/:facilityId/payments/:paymentId/receipt', authenticate, validate({ params: paymentRouteSchemas.facilityPayment }), getReceipt);
router.get('/facilities/:facilityId/payments/:paymentId', authenticate, validate({ params: paymentRouteSchemas.facilityPayment }), getPayment);
router.get('/receipts/:receiptNumber', authenticate, validate({ params: paymentRouteSchemas.receipt }), getReceiptByNumber);
export default router;
