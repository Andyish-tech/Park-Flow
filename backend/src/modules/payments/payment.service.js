import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { recordAudit } from '../../services/audit.service.js';
import { AppError } from '../../utils/AppError.js';
import { pageResult } from '../../utils/pagination.js';
import { createCheckoutSnapshot } from '../sessions/session.service.js';

const paymentInclude = {
  responsibleUser: { select: { id: true, fullName: true, role: true } },
  session: {
    select: {
      id: true,
      ticketReference: true,
      facilityId: true,
      vehicleId: true,
      parkingSlotId: true,
      entryTime: true,
      exitTime: true,
      durationMinutes: true,
      calculatedAmount: true,
      paidAmount: true,
      status: true,
      facility: { select: { id: true, name: true, address: true, timezone: true } },
      vehicle: { select: { id: true, registrationNumber: true, vehicleType: true } },
      parkingSlot: { select: { id: true, slotNumber: true } },
      checkedOutBy: { select: { id: true, fullName: true } },
    },
  },
};
const allowedPaymentRoles = ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'];

function reference(prefix, now) {
  const date = now.toISOString().slice(0, 10).replaceAll('-', '');
  return `${prefix}-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

async function loadActiveSession(tx, user, facilityId, sessionId) {
  await assertFacilityAccess(user, facilityId, tx);
  const session = await tx.parkingSession.findFirst({
    where: { id: sessionId, facilityId },
    include: {
      facility: { select: { id: true, name: true, timezone: true } },
      vehicle: { select: { id: true, registrationNumber: true, vehicleType: true } },
      parkingSlot: { select: { id: true, slotNumber: true, status: true } },
    },
  });
  if (!session) throw new AppError(404, 'SESSION_NOT_FOUND', 'The parking session was not found.');
  if (session.status !== 'ACTIVE' || !session.activeSlotKey) throw new AppError(409, 'SESSION_NOT_ACTIVE', 'Only an active parking session can be paid and checked out.');
  return session;
}

async function finishSession(tx, session, user, snapshot, paymentId, now) {
  const sessionResult = await tx.parkingSession.updateMany({
    where: { id: session.id, facilityId: session.facilityId, status: 'ACTIVE', activeSlotKey: session.parkingSlotId },
    data: {
      status: 'COMPLETED',
      exitTime: now,
      durationMinutes: snapshot.durationMinutes,
      calculatedAmount: snapshot.amountDue,
      paidAmount: snapshot.amountDue,
      checkedOutById: user.id,
      activeVehicleKey: null,
      activeSlotKey: null,
    },
  });
  if (sessionResult.count !== 1) throw new AppError(409, 'SESSION_ALREADY_COMPLETED', 'This session was already checked out.');
  const slotResult = await tx.parkingSlot.updateMany({
    where: { id: session.parkingSlotId, facilityId: session.facilityId, status: 'OCCUPIED' },
    data: { status: 'AVAILABLE' },
  });
  if (slotResult.count !== 1) throw new AppError(409, 'SLOT_STATE_CONFLICT', 'The occupied slot could not be safely released.');
  await recordAudit({ userId: user.id, facilityId: session.facilityId, action: 'SESSION_COMPLETED', entityType: 'ParkingSession', entityId: session.id, description: `Session ${session.ticketReference} was completed after successful payment.`, metadata: { paymentId, durationMinutes: snapshot.durationMinutes, amount: snapshot.amountDue } }, tx);
}

async function createReceiptPayment(tx, { user, session, snapshot, method, status, now, metadata = {} }) {
  const successful = status === 'SUCCESS';
  return tx.payment.create({
    data: {
      sessionId: session.id,
      paymentReference: reference(method === 'CASH' ? 'PAY-CASH' : 'PAY-MOMO', now),
      receiptNumber: successful ? reference('RCT', now) : null,
      amount: snapshot.amountDue,
      currency: snapshot.currency,
      method,
      status,
      responsibleUserId: user.id,
      transactionDate: now,
      metadata,
    },
    include: paymentInclude,
  });
}

export function createPaymentService(db = prisma, clock = () => new Date()) {
  return {
    async list(user, filters) {
      await assertFacilityAccess(user, filters.facilityId, db);
      const where = {
        session: { facilityId: filters.facilityId },
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.method ? { method: filters.method } : {}),
        ...(filters.from || filters.to ? { transactionDate: { ...(filters.from ? { gte: new Date(filters.from) } : {}), ...(filters.to ? { lte: new Date(filters.to) } : {}) } } : {}),
      };
      const [payments, total] = await Promise.all([
        db.payment.findMany({ where, include: paymentInclude, orderBy: { transactionDate: filters.order }, skip: (filters.page - 1) * filters.limit, take: filters.limit }),
        db.payment.count({ where }),
      ]);
      return { payments, pagination: pageResult(filters.page, filters.limit, total) };
    },
    async get(user, facilityId, paymentId) {
      const payment = await db.payment.findFirst({
        where: { id: paymentId, session: { facilityId } },
        include: paymentInclude,
      });
      if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'The payment was not found.');
      await assertFacilityAccess(user, payment.session.facilityId, db);
      return payment;
    },
    async cash(user, facilityId, sessionId) {
      if (!allowedPaymentRoles.includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot process payments.');
      const now = clock();
      try {
        return await db.$transaction(async (tx) => {
          const session = await loadActiveSession(tx, user, facilityId, sessionId);
          const priorSuccess = await tx.payment.findFirst({ where: { sessionId, status: 'SUCCESS' }, select: { id: true } });
          if (priorSuccess) throw new AppError(409, 'PAYMENT_ALREADY_COMPLETED', 'This parking session already has a successful payment.');
          const snapshot = await createCheckoutSnapshot(tx, session, now);
          await tx.payment.updateMany({ where: { sessionId, status: 'PENDING' }, data: { status: 'VOIDED', metadata: { reason: 'cash-payment-completed' } } });
          const payment = await createReceiptPayment(tx, { user, session, snapshot, method: 'CASH', status: 'SUCCESS', now, metadata: { source: 'cash-desk' } });
          await finishSession(tx, session, user, snapshot, payment.id, now);
          await recordAudit({ userId: user.id, facilityId, action: 'PAYMENT_RECORDED', entityType: 'Payment', entityId: payment.id, description: `Cash payment ${payment.paymentReference} was recorded.`, metadata: { amount: snapshot.amountDue, currency: snapshot.currency } }, tx);
          return tx.payment.findUnique({ where: { id: payment.id }, include: paymentInclude });
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        if (error instanceof AppError) throw error;
        if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) throw new AppError(409, 'PAYMENT_CONFLICT', 'This session was changed by another request. Refresh and try again.');
        throw error;
      }
    },
    async createMobileRequest(user, facilityId, sessionId) {
      if (!allowedPaymentRoles.includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot create payment requests.');
      const now = clock();
      return db.$transaction(async (tx) => {
        const session = await loadActiveSession(tx, user, facilityId, sessionId);
        const pending = await tx.payment.findFirst({ where: { sessionId, status: 'PENDING' }, select: { id: true } });
        if (pending) throw new AppError(409, 'PAYMENT_PENDING', 'A mobile-money request is already pending for this session.');
        const snapshot = await createCheckoutSnapshot(tx, session, now);
        const payment = await createReceiptPayment(tx, { user, session, snapshot, method: 'MOBILE_MONEY', status: 'PENDING', now, metadata: { simulation: true } });
        await recordAudit({ userId: user.id, facilityId, action: 'PAYMENT_REQUESTED', entityType: 'Payment', entityId: payment.id, description: `A simulated mobile-money request was created for ${session.ticketReference}.`, metadata: { amount: snapshot.amountDue, currency: snapshot.currency, simulation: true } }, tx);
        return payment;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    },
    async confirmMobile(user, paymentId, outcome) {
      if (!['OWNER', 'MANAGER', 'CASHIER'].includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'Only a cashier or manager can confirm simulated mobile-money payments.');
      const now = clock();
      try {
        return await db.$transaction(async (tx) => {
          const payment = await tx.payment.findUnique({ where: { id: paymentId }, include: { session: { include: { facility: { select: { id: true, name: true, timezone: true } }, vehicle: { select: { id: true, registrationNumber: true, vehicleType: true } }, parkingSlot: { select: { id: true, slotNumber: true, status: true } } } } } });
          if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'The payment was not found.');
          if (payment.method !== 'MOBILE_MONEY') throw new AppError(400, 'PAYMENT_METHOD_MISMATCH', 'Only simulated mobile-money requests can be confirmed here.');
          await assertFacilityAccess(user, payment.session.facilityId, tx);
          if (payment.status !== 'PENDING') throw new AppError(409, 'PAYMENT_NOT_PENDING', 'This payment request is no longer pending.');

          if (outcome === 'FAILED') {
            const updated = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED', transactionDate: now, metadata: { simulation: true, outcome: 'FAILED' } } });
            if (updated.count !== 1) throw new AppError(409, 'PAYMENT_NOT_PENDING', 'This payment request is no longer pending.');
            await recordAudit({ userId: user.id, facilityId: payment.session.facilityId, action: 'PAYMENT_FAILED', entityType: 'Payment', entityId: payment.id, description: `Simulated mobile-money payment ${payment.paymentReference} failed.`, metadata: { simulation: true } }, tx);
            return tx.payment.findUnique({ where: { id: payment.id }, include: paymentInclude });
          }

          const session = await loadActiveSession(tx, user, payment.session.facilityId, payment.sessionId);
          const snapshot = await createCheckoutSnapshot(tx, session, now);
          const paymentResult = await tx.payment.updateMany({
            where: { id: payment.id, status: 'PENDING' },
            data: { status: 'SUCCESS', amount: snapshot.amountDue, currency: snapshot.currency, receiptNumber: reference('RCT', now), transactionDate: now, responsibleUserId: user.id, metadata: { simulation: true, outcome: 'SUCCESS' } },
          });
          if (paymentResult.count !== 1) throw new AppError(409, 'PAYMENT_NOT_PENDING', 'This payment request is no longer pending.');
          await finishSession(tx, session, user, snapshot, payment.id, now);
          await recordAudit({ userId: user.id, facilityId: payment.session.facilityId, action: 'PAYMENT_CONFIRMED', entityType: 'Payment', entityId: payment.id, description: `Simulated mobile-money payment ${payment.paymentReference} succeeded.`, metadata: { simulation: true, amount: snapshot.amountDue } }, tx);
          return tx.payment.findUnique({ where: { id: payment.id }, include: paymentInclude });
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        if (error instanceof AppError) throw error;
        if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) throw new AppError(409, 'PAYMENT_CONFLICT', 'This payment was changed by another request. Refresh and try again.');
        throw error;
      }
    },
    async getReceipt(user, facilityId, paymentId) {
      const payment = await this.get(user, facilityId, paymentId);
      if (payment.status !== 'SUCCESS' || !payment.receiptNumber) throw new AppError(409, 'RECEIPT_NOT_READY', 'A receipt is available only after successful payment.');
      return receiptFromPayment(payment);
    },
    async getReceiptByNumber(user, receiptNumber) {
      const payment = await db.payment.findUnique({ where: { receiptNumber }, include: paymentInclude });
      if (!payment || payment.status !== 'SUCCESS') throw new AppError(404, 'RECEIPT_NOT_FOUND', 'The receipt was not found.');
      await assertFacilityAccess(user, payment.session.facilityId, db);
      return receiptFromPayment(payment);
    },
  };
}

function receiptFromPayment(payment) {
  return {
    receiptNumber: payment.receiptNumber,
    paymentReference: payment.paymentReference,
    ticketReference: payment.session.ticketReference,
    vehicleRegistration: payment.session.vehicle.registrationNumber,
    facilityName: payment.session.facility.name,
    slotNumber: payment.session.parkingSlot.slotNumber,
    entryTime: payment.session.entryTime,
    exitTime: payment.session.exitTime,
    durationMinutes: payment.session.durationMinutes,
    amountPaid: payment.amount,
    currency: payment.currency,
    paymentMethod: payment.method,
    paymentStatus: payment.status,
    responsibleUser: payment.responsibleUser,
    transactionDate: payment.transactionDate,
  };
}



