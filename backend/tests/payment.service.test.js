import { describe, expect, it, jest } from '@jest/globals';
import { createPaymentService } from '../src/modules/payments/payment.service.js';

const now = new Date('2026-12-16T13:00:00.000Z');
const user = { id: 'cashier-1', role: 'CASHIER', facilityId: 'facility-1' };
const session = {
  id: 'session-1', ticketReference: 'PF-TEST-1', facilityId: 'facility-1',
  vehicleId: 'vehicle-1', parkingSlotId: 'slot-1', activeSlotKey: 'slot-1',
  status: 'ACTIVE', entryTime: new Date(now.getTime() - 25 * 60_000),
  facility: { id: 'facility-1', name: 'Test Facility', timezone: 'UTC' },
  vehicle: { id: 'vehicle-1', registrationNumber: 'RAC123A', vehicleType: 'CAR' },
  parkingSlot: { id: 'slot-1', slotNumber: 'A01', status: 'OCCUPIED' },
};
const pricingRule = { vehicleType: 'CAR', hourlyRate: '500.00', minimumCharge: '300.00', minimumBillableDuration: 30, graceMinutes: 5, currency: 'RWF' };

function createDb({ slotUpdateCount = 1, sessionUpdateCount = 1, pendingPayment = null } = {}) {
  let payment = { id: 'payment-1', sessionId: session.id, paymentReference: 'PAY-TEST', receiptNumber: 'RCT-TEST', amount: '500.00', currency: 'RWF', method: 'MOBILE_MONEY', status: 'PENDING', transactionDate: now, responsibleUser: user, session: { ...session } };
  const db = {
    facility: { findUnique: jest.fn(async () => ({ id: 'facility-1', status: 'ACTIVE' })) },
    parkingSession: {
      findFirst: jest.fn(async () => ({ ...session })),
      updateMany: jest.fn(async () => ({ count: sessionUpdateCount })),
    },
    parkingSlot: { updateMany: jest.fn(async () => ({ count: slotUpdateCount })) },
    pricingRule: { findMany: jest.fn(async () => [pricingRule]) },
    payment: {
      findFirst: jest.fn(async () => pendingPayment),
      create: jest.fn(async ({ data }) => { payment = { ...payment, ...data, id: 'payment-1' }; return payment; }),
      updateMany: jest.fn(async ({ data }) => { payment = { ...payment, ...data }; return { count: 1 }; }),
      findUnique: jest.fn(async () => payment),
    },
    auditLog: { create: jest.fn(async () => ({})) },
  };
  db.$transaction = jest.fn(async (callback) => callback(db));
  return db;
}

describe('payment lifecycle', () => {
  it('records cash using a server-computed amount and releases the slot transactionally', async () => {
    const db = createDb();
    const service = createPaymentService(db, () => now);
    const payment = await service.cash(user, 'facility-1', 'session-1', '0.01');

    expect(db.payment.create.mock.calls[0][0].data.amount).toBe('500.00');
    expect(db.payment.create.mock.calls[0][0].data.status).toBe('SUCCESS');
    expect(payment.id).toBe('payment-1');
    expect(db.parkingSession.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'COMPLETED', paidAmount: '500.00', activeSlotKey: null }) }));
    expect(db.parkingSlot.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'AVAILABLE' } }));
  });

  it('keeps the session and occupied slot unchanged after a failed mobile-money simulation', async () => {
    const db = createDb();
    const service = createPaymentService(db, () => now);

    const result = await service.confirmMobile(user, 'payment-1', 'FAILED');
    expect(result.status).toBe('FAILED');
    expect(db.payment.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'FAILED' }) }));
    expect(db.parkingSession.updateMany).not.toHaveBeenCalled();
    expect(db.parkingSlot.updateMany).not.toHaveBeenCalled();
  });

  it('completes the session and releases the slot only after simulated success', async () => {
    const db = createDb();
    const service = createPaymentService(db, () => now);

    await service.confirmMobile(user, 'payment-1', 'SUCCESS');
    expect(db.payment.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'SUCCESS', receiptNumber: expect.any(String) }) }));
    expect(db.parkingSession.updateMany).toHaveBeenCalled();
    expect(db.parkingSlot.updateMany).toHaveBeenCalled();
  });

  it('does not release a slot if the session compare-and-set fails', async () => {
    const db = createDb({ sessionUpdateCount: 0 });
    const service = createPaymentService(db, () => now);
    await expect(service.cash(user, 'facility-1', 'session-1')).rejects.toMatchObject({ status: 409, code: 'SESSION_ALREADY_COMPLETED' });
    expect(db.parkingSlot.updateMany).not.toHaveBeenCalled();
  });
});

