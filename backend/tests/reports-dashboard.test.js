import { describe, expect, it, jest } from '@jest/globals';
import { createDashboardService } from '../src/modules/dashboard/dashboard.service.js';
import { createReportService } from '../src/modules/reports/report.service.js';
import { createAuditService } from '../src/modules/audit-logs/audit.service.js';
import { toCsv } from '../src/utils/csv.js';

const facilityId = 'facility-1';
const owner = { id: 'owner-1', role: 'OWNER', facilityId: null };
const now = new Date('2026-12-16T12:00:00.000Z');

function dbBase() {
  return { facility: { findUnique: jest.fn(async () => ({ id: facilityId, name: 'Central', status: 'ACTIVE', timezone: 'UTC' })) } };
}

describe('facility dashboard and reporting', () => {
  it('aggregates dashboard counts and successful revenue for one authorized facility', async () => {
    const db = dbBase();
    db.parkingSlot = { count: jest.fn(async ({ where }) => ({ AVAILABLE: 8, OCCUPIED: 3, MAINTENANCE: 1 }[where.status] ?? 12)) };
    db.parkingSession = { count: jest.fn(async () => 3) };
    db.vehicle = { count: jest.fn(async () => 2) };
    db.payment = {
      aggregate: jest.fn(async ({ where }) => ({ _sum: { amount: where.transactionDate ? 500 : 1500 }, _count: { _all: where.transactionDate ? 1 : 4 } })),
      groupBy: jest.fn(async () => [{ method: 'CASH', _sum: { amount: 1000 }, _count: { _all: 3 } }]),
    };
    const result = await createDashboardService(db).get(owner, facilityId, now);

    expect(result.slots).toEqual({ total: 12, available: 8, occupied: 3, maintenance: 1 });
    expect(result.occupancyPercentage).toBe(25);
    expect(result.revenue.lifetimeSuccessful).toBe('1500.00');
    expect(db.parkingSlot.count).toHaveBeenCalledWith({ where: { facilityId, status: 'OCCUPIED' } });
  });

  it('aggregates revenue by UTC day and payment method', async () => {
    const db = dbBase();
    db.payment = { findMany: jest.fn(async () => [
      { amount: '10.10', method: 'CASH', transactionDate: new Date('2026-12-15T23:00:00.000Z') },
      { amount: '1.35', method: 'CASH', transactionDate: new Date('2026-12-16T01:00:00.000Z') },
    ]) };
    const result = await createReportService(db, () => now).revenue(owner, { facilityId });

    expect(result.totalAmount).toBe('11.45');
    expect(result.successfulPaymentCount).toBe(2);
    expect(result.byDay).toEqual([{ date: '2026-12-15', amount: '10.10' }, { date: '2026-12-16', amount: '1.35' }]);
  });

  it('uses the selected facility for the audit query', async () => {
    const db = dbBase();
    db.auditLog = { findMany: jest.fn(async () => []), count: jest.fn(async () => 0) };
    const result = await createAuditService(db).list(owner, { facilityId, page: 1, limit: 25 });
    expect(result.pagination.total).toBe(0);
    expect(db.auditLog.findMany.mock.calls[0][0].where.facilityId).toBe(facilityId);
  });

  it('quotes CSV and escapes formula-leading cells', () => {
    expect(toCsv(['Plate', 'Value'], [['=HYPERLINK("x")', 'a,b']]))
      .toBe('"Plate","Value"\r\n"\'=HYPERLINK(""x"")","a,b"');
  });
});

