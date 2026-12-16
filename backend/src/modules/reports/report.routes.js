import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { createReportService } from './report.service.js';
import { toCsv } from '../../utils/csv.js';

const service = createReportService();
const range = {
  facilityId: z.string().min(1).max(30),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
};
const orderedRange = (value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to);
const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  order: z.enum(['asc', 'desc']).default('desc'),
  format: z.enum(['json', 'csv']).default('json'),
};
const sessionsSchema = z.object({
  ...range,
  ...pagination,
  status: z.enum(['ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
  registrationNumber: z.string().trim().max(32).optional(),
}).strict().refine(orderedRange, 'from must be earlier than or equal to to.');
const paymentsSchema = z.object({
  ...range,
  ...pagination,
  status: z.enum(['PENDING', 'SUCCESS', 'FAILED', 'VOIDED']).optional(),
  method: z.enum(['CASH', 'MOBILE_MONEY']).optional(),
}).strict().refine(orderedRange, 'from must be earlier than or equal to to.');
const rangeSchema = z.object(range).strict().refine(orderedRange, 'from must be earlier than or equal to to.');

export const reportSessions = async (request, response) => {
  const result = await service.sessions(request.user, request.validated.query);
  if (request.validated.query.format === 'csv') {
    return response.type('text/csv').attachment('parkflow-sessions.csv').send(toCsv(
      ['Ticket', 'Status', 'Registration', 'Vehicle type', 'Slot', 'Entry UTC', 'Exit UTC', 'Duration minutes', 'Paid amount'],
      result.items.map((item) => [item.ticketReference, item.status, item.vehicle.registrationNumber, item.vehicle.vehicleType, item.parkingSlot.slotNumber, item.entryTime.toISOString(), item.exitTime?.toISOString() ?? '', item.durationMinutes ?? '', item.paidAmount]),
    ));
  }
  return response.json({ success: true, data: result });
};

export const reportPayments = async (request, response) => {
  const result = await service.payments(request.user, request.validated.query);
  if (request.validated.query.format === 'csv') {
    return response.type('text/csv').attachment('parkflow-payments.csv').send(toCsv(
      ['Payment reference', 'Receipt', 'Ticket', 'Registration', 'Status', 'Method', 'Amount', 'Currency', 'Transaction UTC', 'Responsible user'],
      result.items.map((item) => [item.paymentReference, item.receiptNumber ?? '', item.session.ticketReference, item.session.vehicle.registrationNumber, item.status, item.method, item.amount, item.currency, item.transactionDate.toISOString(), item.responsibleUser?.fullName ?? '']),
    ));
  }
  return response.json({ success: true, data: result });
};

export const reportRevenue = async (request, response) => response.json({ success: true, data: { report: await service.revenue(request.user, request.validated.query) } });
export const reportOccupancy = async (request, response) => response.json({ success: true, data: { report: await service.occupancy(request.user, request.validated.query) } });
export const reportSchemas = { sessions: sessionsSchema, payments: paymentsSchema, range: rangeSchema };

const router = Router();
router.use(authenticate);
router.get('/sessions', requireRoles('OWNER', 'MANAGER', 'ATTENDANT'), validate({ query: sessionsSchema }), reportSessions);
router.get('/payments', requireRoles('OWNER', 'MANAGER', 'CASHIER'), validate({ query: paymentsSchema }), reportPayments);
router.get('/revenue', requireRoles('OWNER', 'MANAGER', 'CASHIER'), validate({ query: rangeSchema }), reportRevenue);
router.get('/occupancy', requireRoles('OWNER', 'MANAGER'), validate({ query: rangeSchema }), reportOccupancy);
export default router;
