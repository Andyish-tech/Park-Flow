function utcDayStart(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function amountString(value) {
  return value?.toFixed(2) ?? '0.00';
}

export function createDashboardService(db) {
  return {
    async get(user, facilityId, now = new Date()) {
      const facility = await db.facility.findUnique({ where: { id: facilityId } });
      if (!facility) return null;
      const today = utcDayStart(now);
      const [totalSlots, availableSlots, occupiedSlots, maintenanceSlots, activeSessions, vehiclesToday, lifetimePayments, todayPayments, byMethod] = await Promise.all([
        db.parkingSlot.count({ where: { facilityId } }),
        db.parkingSlot.count({ where: { facilityId, status: 'AVAILABLE' } }),
        db.parkingSlot.count({ where: { facilityId, status: 'OCCUPIED' } }),
        db.parkingSlot.count({ where: { facilityId, status: 'MAINTENANCE' } }),
        db.parkingSession.count({ where: { facilityId, status: 'ACTIVE' } }),
        db.vehicle.count({ where: { facilityId, createdAt: { gte: today, lte: now } } }),
        db.payment.aggregate({ where: { session: { facilityId }, status: 'SUCCESS' }, _sum: { amount: true }, _count: { _all: true } }),
        db.payment.aggregate({ where: { session: { facilityId }, status: 'SUCCESS', transactionDate: { gte: today, lte: now } }, _sum: { amount: true }, _count: { _all: true } }),
        db.payment.groupBy({ by: ['method'], where: { session: { facilityId }, status: 'SUCCESS' }, _sum: { amount: true }, _count: { _all: true } }),
      ]);
      return {
        facility: { id: facility.id, name: facility.name, timezone: facility.timezone },
        slots: { total: totalSlots, available: availableSlots, occupied: occupiedSlots, maintenance: maintenanceSlots },
        activeSessions,
        vehiclesRegisteredToday: vehiclesToday,
        occupancyPercentage: totalSlots ? Number(((occupiedSlots / totalSlots) * 100).toFixed(1)) : 0,
        revenue: {
          currency: 'RWF',
          lifetimeSuccessful: amountString(lifetimePayments._sum.amount),
          lifetimePaymentCount: lifetimePayments._count._all,
          todaySuccessful: amountString(todayPayments._sum.amount),
          todayPaymentCount: todayPayments._count._all,
          byMethod: byMethod.map(({ method, _sum, _count }) => ({ method, amount: amountString(_sum.amount), paymentCount: _count._all })),
          dayStartsAt: today.toISOString(),
        },
      };
    },
  };
}
