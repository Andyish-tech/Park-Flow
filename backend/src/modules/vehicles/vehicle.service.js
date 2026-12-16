import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { recordAudit } from '../../services/audit.service.js';
import { AppError } from '../../utils/AppError.js';
import { pageResult } from '../../utils/pagination.js';

const vehicleSelect = {
  id: true, facilityId: true, registrationNumber: true, vehicleType: true,
  customerPhone: true, photoReference: true, createdAt: true, updatedAt: true,
};
const sessionInclude = {
  select: {
    id: true,
    ticketReference: true,
    facilityId: true,
    vehicleId: true,
    parkingSlotId: true,
    attendantId: true,
    entryTime: true,
    status: true,
    entryPhotoPath: true,
    createdAt: true,
    vehicle: { select: { id: true, registrationNumber: true, vehicleType: true } },
    parkingSlot: { select: { id: true, slotNumber: true, status: true } },
  },
};

export function normalizeRegistrationNumber(value) {
  return value.trim().toUpperCase().replace(/[\s-]+/g, '');
}

export function createVehicleService(db = prisma) {
  return {
    async list(user, { facilityId, registrationNumber, vehicleType, page, limit }) {
      await assertFacilityAccess(user, facilityId, db);
      const normalized = registrationNumber ? normalizeRegistrationNumber(registrationNumber) : undefined;
      const where = {
        facilityId,
        ...(vehicleType ? { vehicleType } : {}),
        ...(normalized ? { registrationNumber: { contains: normalized } } : {}),
      };
      const [vehicles, total] = await Promise.all([
        db.vehicle.findMany({ where, select: vehicleSelect, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
        db.vehicle.count({ where }),
      ]);
      return { vehicles, pagination: pageResult(page, limit, total) };
    },
    async get(user, vehicleId) {
      const vehicle = await db.vehicle.findUnique({ where: { id: vehicleId }, select: vehicleSelect });
      if (!vehicle) throw new AppError(404, 'VEHICLE_NOT_FOUND', 'The vehicle was not found.');
      await assertFacilityAccess(user, vehicle.facilityId, db);
      return vehicle;
    },
    async register(user, facilityId, data, photoReference) {
      if (!['OWNER', 'MANAGER', 'ATTENDANT'].includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot register vehicles.');
      const registrationNumber = normalizeRegistrationNumber(data.registrationNumber);
      if (!/^[A-Z0-9]{3,24}$/.test(registrationNumber)) throw new AppError(400, 'INVALID_REGISTRATION_NUMBER', 'Use 3 to 24 letters or numbers for the registration number.');
      try {
        return await db.$transaction(async (tx) => {
          await assertFacilityAccess(user, facilityId, tx);
          const slot = await tx.parkingSlot.findFirst({ where: { id: data.parkingSlotId, facilityId } });
          if (!slot) throw new AppError(404, 'SLOT_NOT_FOUND', 'The selected parking slot was not found in this facility.');
          if (slot.status === 'MAINTENANCE') throw new AppError(409, 'SLOT_MAINTENANCE', 'A slot under maintenance cannot be allocated.');
          if (slot.status === 'OCCUPIED') throw new AppError(409, 'SLOT_OCCUPIED', 'The selected parking slot is already occupied.');

          let vehicle = await tx.vehicle.findUnique({ where: { facilityId_registrationNumber: { facilityId, registrationNumber } } });
          if (vehicle) {
            const active = await tx.parkingSession.findFirst({ where: { activeVehicleKey: registrationNumber }, select: { id: true } });
            if (active) throw new AppError(409, 'VEHICLE_ALREADY_PARKED', 'This vehicle already has an active parking session at this facility.');
          }

          const allocated = await tx.parkingSlot.updateMany({ where: { id: slot.id, facilityId, status: 'AVAILABLE' }, data: { status: 'OCCUPIED' } });
          if (allocated.count !== 1) throw new AppError(409, 'SLOT_UNAVAILABLE', 'The selected parking slot is no longer available.');

          vehicle = vehicle
            ? await tx.vehicle.update({ where: { id: vehicle.id }, data: { vehicleType: data.vehicleType, ...(data.customerPhone !== undefined ? { customerPhone: data.customerPhone } : {}), ...(photoReference ? { photoReference } : {}) } })
            : await tx.vehicle.create({ data: { facilityId, registrationNumber, vehicleType: data.vehicleType, customerPhone: data.customerPhone ?? null, photoReference } });
          const ticketReference = `PF-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomUUID().slice(0, 8).toUpperCase()}`;
          const session = await tx.parkingSession.create({
            data: {
              ticketReference, facilityId, vehicleId: vehicle.id, parkingSlotId: slot.id,
              attendantId: user.id, activeVehicleKey: registrationNumber, activeSlotKey: slot.id,
              entryPhotoPath: photoReference,
            },
            include: sessionInclude,
          });
          await recordAudit({ userId: user.id, facilityId, action: 'VEHICLE_REGISTERED', entityType: 'Vehicle', entityId: vehicle.id, description: `Vehicle ${registrationNumber} was registered and assigned to slot ${slot.slotNumber}.`, metadata: { ticketReference, slotNumber: slot.slotNumber } }, tx);
          return { vehicle, session };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        if (error instanceof AppError) throw error;
        if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
          throw new AppError(409, 'PARKING_ALLOCATION_CONFLICT', 'The vehicle or slot was allocated by another request. Refresh the slot list and try again.');
        }
        throw error;
      }
    },
    async update(user, vehicleId, input) {
      if (!['OWNER', 'MANAGER'].includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot update vehicle details.');
      const existing = await this.get(user, vehicleId);
      const updated = await db.vehicle.update({ where: { id: vehicleId }, data: input, select: vehicleSelect });
      await recordAudit({ userId: user.id, facilityId: existing.facilityId, action: 'VEHICLE_UPDATED', entityType: 'Vehicle', entityId: vehicleId, description: `Vehicle ${updated.registrationNumber} details were updated.` }, db);
      return updated;
    },
  };
}





