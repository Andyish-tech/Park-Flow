import { z } from 'zod';
import { createPaymentService } from './payment.service.js';
import { paymentSchemas } from './payment.validators.js';

const service = createPaymentService();
const facilityPaymentParams = z.object({ facilityId: z.string().min(1).max(30), paymentId: z.string().min(1).max(30) }).strict();

export const listPayments = async (request, response) => response.json({ success: true, data: await service.list(request.user, request.validated.query) });
export const createCashPayment = async (request, response) => response.status(201).json({ success: true, data: { payment: await service.cash(request.user, request.validated.params.facilityId, request.validated.params.sessionId) } });
export const createMobilePayment = async (request, response) => response.status(202).json({ success: true, data: { payment: await service.createMobileRequest(request.user, request.validated.params.facilityId, request.validated.params.sessionId), simulation: true } });
export const confirmMobilePayment = async (request, response) => response.json({ success: true, data: { payment: await service.confirmMobile(request.user, request.validated.params.paymentId, request.validated.body.outcome), simulation: true } });
export const getPayment = async (request, response) => response.json({ success: true, data: { payment: await service.get(request.user, request.validated.params.facilityId, request.validated.params.paymentId) } });
export const getReceipt = async (request, response) => response.json({ success: true, data: { receipt: await service.getReceipt(request.user, request.validated.params.facilityId, request.validated.params.paymentId) } });
export const getReceiptByNumber = async (request, response) => response.json({ success: true, data: { receipt: await service.getReceiptByNumber(request.user, request.validated.params.receiptNumber) } });
export const paymentRouteSchemas = { ...paymentSchemas, facilityPayment: facilityPaymentParams };
