import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { AppError } from '../../utils/AppError.js';
import { pageResult } from '../../utils/pagination.js';
import { reportDateFilter, utcIsoDay } from './report.utils.js';

const sessionSelect = {
  id: true, ticketReference: true, status: true, entryTime: true, exitTime: true,
  durationMinutes: true, calculatedAmount: true, paidAmount: true,
  vehicle: { select: { registrationNumber: true, vehicleType: true } },
  parkingSlot: { select: { slotNumber: true } },
};
const paymentSelect = {
  id: true, paymentReference: true, receiptNumber: true, amount: true, currency: true,
  method: true, status: true, transactionDate: true,
  session: { select: { ticketReference: true, vehicle: { select: { registrationNumber: true } } } },
  responsibleUser: { select: { fullName: true } },
};

export function createReportService(db = prisma, clock = () => new Date()) {
  return {
    async sessions(user, filters) {
      await assertFacilityAccess(user, filters.facilityId, db);
      const normalizedPlate = filters.registrationNumber?.trim().toUpperCase().replace(/[\s-]+/g, '');
      const where = {
        facilityId: filters.facilityId,
        ...(filters.status ? { status: filters.status } : {}),
        ...(normalizedPlate ? { vehicle: { is: { registrationNumber: { contains: normalizedPlate } } } } : {}),
        ...reportDateFilter(filters.from, filters.to, 'entryTime'),
      };
      const [items, total] = await Promise.all([
        db.parkingSession.findMany({ where, select: sessionSelect, orderBy: { entryTime: filters.order }, skip: (filters.page - 1) * filters.limit, take: filters.limit }),
        db.parkingSession.count({ where }),
      ]);
      return { items, pagination: pageResult(filters.page, filters.limit, total) };
    },
    async payments(user, filters) {
      await assertFacilityAccess(user, filters.facilityId, db);
      const where = {
        session: { facilityId: filters.facilityId },
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.method ? { method: filters.method } : {}),
        ...reportDateFilter(filters.from, filters.to, 'transactionDate'),
      };
      const [items, total] = await Promise.all([
        db.payment.findMany({ where, select: paymentSelect, orderBy: { transactionDate: filters.order }, skip: (filters.page - 1) * filters.limit, take: filters.limit }),
        db.payment.count({ where }),
      ]);
      return { items, pagination: pageResult(filters.page, filters.limit, total) };
    },
    async revenue(user, filters) {
      await assertFacilityAccess(user, filters.facilityId, db);
      const where = {
        session: { facilityId: filters.facilityId },
        status: 'SUCCESS',
        ...reportDateFilter(filters.from, filters.to, 'transactionDate'),
      };
      const payments = await db.payment.findMany({ where, select: { amount: true, method: true, transactionDate: true } });
      const daily = new Map();
      const methods = new Map();
      let totalCents = 0;
      for (const payment of payments) {
        const cents = Math.round(Number(payment.amount) * 100);
        totalCents += cents;
        const day = utcIsoDay(payment.transactionDate);
        daily.set(day, (daily.get(day) ?? 0) + cents);
        methods.set(payment.method, (methods.get(payment.method) ?? 0) + cents);
      }
      return {
        currency: 'RWF',
        from: filters.from ?? null,
        to: filters.to ?? clock().toISOString(),
        successfulPaymentCount: payments.length,
        totalAmount: (totalCents / 100).toFixed(2),
        byDay: [...daily].sort(([a], [b]) => a.localeCompare(b)).map(([date, cents]) => ({ date, amount: (cents / 100).toFixed(2) })),
        byMethod: [...methods].map(([method, cents]) => ({ method, amount: (cents / 100).toFixed(2) })),
      };
    },
    async occupancy(user, filters) {
      await assertFacilityAccess(user, filters.facilityId, db);
      const to = filters.to ? new Date(filters.to) : clock();
      const from = filters.from ? new Date(filters.from) : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
      const periodMinutes = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / 60_000));
      if (periodMinutes > 366 * 24 * 60) throw new AppError(400, 'REPORT_RANGE_TOO_LARGE', 'Occupancy reports are limited to a 366-day interval.');
      const [slots, sessions] = await Promise.all([
        db.parkingSlot.count({ where: { facilityId: filters.facilityId, status: { not: 'MAINTENANCE' } } }),
        db.parkingSession.findMany({
          where: { facilityId: filters.facilityId, entryTime: { lt: to }, OR: [{ exitTime: null }, { exitTime: { gt: from } }] },
          select: { entryTime: true, exitTime: true },
        }),
      ]);
      const occupiedSlotMinutes = sessions.reduce((sum, session) => {
        const start = Math.max(from.getTime(), session.entryTime.getTime());
        const end = Math.min(to.getTime(), session.exitTime?.getTime() ?? to.getTime());
        return sum + Math.max(0, Math.ceil((end - start) / 60_000));
      }, 0);
      const capacitySlotMinutes = slots * periodMinutes;
      return {
        facilityId: filters.facilityId,
        from: from.toISOString(),
        to: to.toISOString(),
        sessionCount: sessions.length,
        occupiedSlotMinutes,
        capacitySlotMinutes,
        utilizationPercentage: capacitySlotMinutes ? Number(((occupiedSlotMinutes / capacitySlotMinutes) * 100).toFixed(2)) : 0,
        basis: 'Session minutes overlapping the UTC report period divided by non-maintenance capacity in the current slot snapshot.',
      };
    },
  };
}
