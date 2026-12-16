import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { recordAudit } from '../../services/audit.service.js';
import { AppError } from '../../utils/AppError.js';
import { pageArgs, pageResult } from '../../utils/pagination.js';

const slotSelect = {
  id: true, facilityId: true, slotNumber: true, slotType: true,
  status: true, createdAt: true, updatedAt: true,
};

export function createParkingSlotService(db = prisma) {
  return {
    async list(user, facilityId, filters) {
      await assertFacilityAccess(user, facilityId, db);
      const where = { facilityId, ...(filters.status ? { status: filters.status } : {}), ...(filters.slotType ? { slotType: filters.slotType } : {}) };
      const [slots, total] = await Promise.all([
        db.parkingSlot.findMany({ where, select: slotSelect, orderBy: { slotNumber: 'asc' }, ...pageArgs(filters) }),
        db.parkingSlot.count({ where }),
      ]);
      return { slots, pagination: pageResult(filters.page, filters.limit, total) };
    },
    async get(user, facilityId, slotId) {
      await assertFacilityAccess(user, facilityId, db);
      const slot = await db.parkingSlot.findFirst({ where: { id: slotId, facilityId }, select: slotSelect });
      if (!slot) throw new AppError(404, 'SLOT_NOT_FOUND', 'The parking slot was not found.');
      return slot;
    },
    async createMany(user, facilityId, { slotNumbers, slotType }) {
      if (!['OWNER', 'MANAGER'].includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot create parking slots.');
      await assertFacilityAccess(user, facilityId, db);
      const values = slotNumbers.map((slotNumber) => slotNumber.toUpperCase());
      const existing = await db.parkingSlot.findMany({ where: { facilityId, slotNumber: { in: values } }, select: { slotNumber: true } });
      if (existing.length) throw new AppError(409, 'SLOT_NUMBER_EXISTS', `Slot number ${existing[0].slotNumber} already exists in this facility.`);
      try {
        await db.parkingSlot.createMany({ data: values.map((slotNumber) => ({ facilityId, slotNumber, slotType })) });
      } catch (error) {
        if (error.code === 'P2002') throw new AppError(409, 'SLOT_NUMBER_EXISTS', 'A slot number already exists in this facility.');
        throw error;
      }
      const slots = await db.parkingSlot.findMany({ where: { facilityId, slotNumber: { in: values } }, select: slotSelect, orderBy: { slotNumber: 'asc' } });
      await recordAudit({ userId: user.id, facilityId, action: 'PARKING_SLOTS_CREATED', entityType: 'ParkingSlot', description: `${slots.length} parking slot(s) were created.`, metadata: { count: slots.length, slotType } }, db);
      return slots;
    },
    async update(user, facilityId, slotId, input) {
      if (!['OWNER', 'MANAGER'].includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot update parking slots.');
      const existing = await this.get(user, facilityId, slotId);
      if (existing.status === 'OCCUPIED') throw new AppError(409, 'SLOT_OCCUPIED', 'An occupied slot cannot be edited.');
      try {
        const updated = await db.parkingSlot.update({ where: { id: slotId }, data: { ...input, ...(input.slotNumber ? { slotNumber: input.slotNumber.toUpperCase() } : {}) }, select: slotSelect });
        await recordAudit({ userId: user.id, facilityId, action: 'PARKING_SLOT_UPDATED', entityType: 'ParkingSlot', entityId: slotId, description: `Parking slot ${updated.slotNumber} was updated.` }, db);
        return updated;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new AppError(409, 'SLOT_NUMBER_EXISTS', 'That slot number already exists in this facility.');
        throw error;
      }
    },
    async setStatus(user, facilityId, slotId, status) {
      if (!['OWNER', 'MANAGER'].includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot change parking slot status.');
      await assertFacilityAccess(user, facilityId, db);
      const changed = await db.parkingSlot.updateMany({
        where: { id: slotId, facilityId, status: { not: 'OCCUPIED' } },
        data: { status },
      });
      if (!changed.count) {
        const slot = await db.parkingSlot.findFirst({ where: { id: slotId, facilityId }, select: { status: true } });
        if (!slot) throw new AppError(404, 'SLOT_NOT_FOUND', 'The parking slot was not found.');
        throw new AppError(409, 'SLOT_OCCUPIED', 'An occupied slot cannot be marked available or under maintenance.');
      }
      const updated = await db.parkingSlot.findUnique({ where: { id: slotId }, select: slotSelect });
      await recordAudit({ userId: user.id, facilityId, action: 'PARKING_SLOT_STATUS_CHANGED', entityType: 'ParkingSlot', entityId: slotId, description: `Parking slot ${updated.slotNumber} status changed to ${status}.`, metadata: { status } }, db);
      return updated;
    },
  };
}
