import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { AppError } from '../../utils/AppError.js';
import { pageResult } from '../../utils/pagination.js';
import { calculateParkingCharge } from '../../utils/pricing.js';
import { recordAudit } from '../../services/audit.service.js';

const sessionInclude = {
  facility: { select: { id: true, name: true, timezone: true } },
  vehicle: { select: { id: true, registrationNumber: true, vehicleType: true, customerPhone: true, photoReference: true } },
  parkingSlot: { select: { id: true, slotNumber: true, slotType: true, status: true } },
  attendant: { select: { id: true, fullName: true } },
  checkedOutBy: { select: { id: true, fullName: true } },
  payments: { select: { id: true, paymentReference: true, status: true, amount: true, method: true, transactionDate: true }, orderBy: { transactionDate: 'desc' } },
};

export async function createCheckoutSnapshot(db, session, now = new Date()) {
  const rules = await db.pricingRule.findMany({
    where: {
      facilityId: session.facilityId,
      active: true,
      effectiveDate: { lte: now },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }],
      AND: [{ OR: [{ vehicleType: session.vehicle.vehicleType }, { vehicleType: null }] }],
    },
    orderBy: { effectiveDate: 'desc' },
  });
  const pricingRule = rules.find((rule) => rule.vehicleType === session.vehicle.vehicleType) ?? rules.find((rule) => rule.vehicleType === null);
  if (!pricingRule) throw new AppError(422, 'PRICING_RULE_NOT_FOUND', 'No active pricing rule applies to this vehicle at this facility.');
  const charge = calculateParkingCharge({
    entryTime: session.entryTime,
    exitTime: now,
    hourlyRate: pricingRule.hourlyRate,
    minimumCharge: pricingRule.minimumCharge,
    minimumBillableDuration: pricingRule.minimumBillableDuration,
    graceMinutes: pricingRule.graceMinutes,
  });
  return {
    sessionId: session.id,
    ticketReference: session.ticketReference,
    facility: session.facility,
    vehicle: session.vehicle,
    parkingSlot: session.parkingSlot,
    entryTime: session.entryTime,
    checkoutTime: now.toISOString(),
    durationMinutes: charge.durationMinutes,
    billableMinutes: charge.billableMinutes,
    hourlyRate: pricingRule.hourlyRate,
    minimumCharge: pricingRule.minimumCharge,
    currency: pricingRule.currency,
    amountDue: charge.amount,
    pricingRuleId: pricingRule.id,
  };
}
export function createSessionService(db = prisma, clock = () => new Date()) {
  return {
    async list(user, filters, { activeOnly = false } = {}) {
      await assertFacilityAccess(user, filters.facilityId, db);
      const normalizedPlate = filters.registrationNumber?.trim().toUpperCase().replace(/[\s-]+/g, '');
      const where = {
        facilityId: filters.facilityId,
        ...(activeOnly ? { status: 'ACTIVE' } : filters.status ? { status: filters.status } : {}),
        ...(filters.ticketReference ? { ticketReference: { contains: filters.ticketReference.trim() } } : {}),
        ...(normalizedPlate ? { vehicle: { is: { registrationNumber: { contains: normalizedPlate } } } } : {}),
        ...(filters.from || filters.to ? { entryTime: { ...(filters.from ? { gte: new Date(filters.from) } : {}), ...(filters.to ? { lte: new Date(filters.to) } : {}) } } : {}),
      };
      const [sessions, total] = await Promise.all([
        db.parkingSession.findMany({ where, include: sessionInclude, orderBy: { [filters.sortBy ?? 'entryTime']: filters.order }, skip: (filters.page - 1) * filters.limit, take: filters.limit }),
        db.parkingSession.count({ where }),
      ]);
      return { sessions, pagination: pageResult(filters.page, filters.limit, total) };
    },
    async get(user, sessionId, facilityId) {
      const session = await db.parkingSession.findFirst({ where: { id: sessionId, facilityId }, include: sessionInclude });
      if (!session) throw new AppError(404, 'SESSION_NOT_FOUND', 'The parking session was not found.');
      await assertFacilityAccess(user, session.facilityId, db);
      return session;
    },
    async checkoutPreview(user, sessionId, facilityId) {
      const session = await this.get(user, sessionId, facilityId);
      if (session.status !== 'ACTIVE') throw new AppError(409, 'SESSION_NOT_ACTIVE', 'Only an active parking session can be checked out.');
      const snapshot = await createCheckoutSnapshot(db, session, clock());
      await recordAudit({ userId: user.id, facilityId: session.facilityId, action: 'CHECKOUT_INITIATED', entityType: 'ParkingSession', entityId: session.id, description: 'Checkout was initiated.', metadata: { durationMinutes: snapshot.durationMinutes, amountDue: snapshot.amountDue, currency: snapshot.currency } }, db);
      return snapshot;
    },
  };
}




