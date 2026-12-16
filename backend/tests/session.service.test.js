import { describe, expect, it, jest } from '@jest/globals';
import { createSessionService } from '../src/modules/sessions/session.service.js';

const now = new Date('2026-12-16T12:00:00.000Z');
const session = {
  id: 'session-1',
  ticketReference: 'PF-TEST-001',
  facilityId: 'facility-1',
  status: 'ACTIVE',
  entryTime: new Date(now.getTime() - 65 * 60_000),
  facility: { id: 'facility-1', name: 'Central', timezone: 'UTC' },
  vehicle: { id: 'vehicle-1', registrationNumber: 'RAC123A', vehicleType: 'CAR' },
  parkingSlot: { id: 'slot-1', slotNumber: 'A01', status: 'OCCUPIED' },
};

function serviceFor({ status = 'ACTIVE', rules = [{ id: 'rule-1', vehicleType: 'CAR', hourlyRate: '500.00', minimumCharge: '300.00', minimumBillableDuration: 30, graceMinutes: 10, currency: 'RWF' }] } = {}) {
  const db = {
    facility: { findUnique: jest.fn(async () => ({ id: 'facility-1', status: 'ACTIVE' })) },
    parkingSession: { findFirst: jest.fn(async () => ({ ...session, status })) },
    pricingRule: { findMany: jest.fn(async () => rules) },
    auditLog: { create: jest.fn(async () => ({})) },
  };
  return { service: createSessionService(db, () => now), db };
}

describe('checkout preview service', () => {
  it('uses server time and facility pricing to produce a rounded amount', async () => {
    const { service, db } = serviceFor();
    const result = await service.checkoutPreview({ role: 'ATTENDANT', facilityId: 'facility-1' }, session.id, 'facility-1');

    expect(result.durationMinutes).toBe(65);
    expect(result.amountDue).toBe('1000.00');
    expect(result.checkoutTime).toBe(now.toISOString());
    expect(db.pricingRule.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ facilityId: 'facility-1', active: true }) }));
  });

  it('refuses inactive sessions and missing facility pricing', async () => {
    const inactive = serviceFor({ status: 'COMPLETED' });
    await expect(inactive.service.checkoutPreview({ role: 'ATTENDANT', facilityId: 'facility-1' }, session.id, 'facility-1'))
      .rejects.toMatchObject({ status: 409, code: 'SESSION_NOT_ACTIVE' });

    const noRules = serviceFor({ rules: [] });
    await expect(noRules.service.checkoutPreview({ role: 'ATTENDANT', facilityId: 'facility-1' }, session.id, 'facility-1'))
      .rejects.toMatchObject({ status: 422, code: 'PRICING_RULE_NOT_FOUND' });
  });
});

