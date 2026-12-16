import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { authorizedFacilityWhere, assertFacilityAccess } from '../../services/facility-access.service.js';
import { recordAudit } from '../../services/audit.service.js';

const safeFacility = ({ id, name, code, location, address, description, timezone, status, createdAt, updatedAt }) => ({
  id, name, code, location, address, description, timezone, status, createdAt, updatedAt,
});

export function createFacilityService(db = prisma) {
  return {
    async list(user) {
      const facilities = await db.facility.findMany({ where: authorizedFacilityWhere(user), orderBy: { name: 'asc' } });
      return facilities.map(safeFacility);
    },
    async get(user, facilityId) {
      const facility = await assertFacilityAccess(user, facilityId, db);
      return safeFacility(facility);
    },
    async create(user, data) {
      if (user.role !== 'OWNER' || user.facilityId !== null) throw new AppError(403, 'FORBIDDEN', 'Only a global owner can create a facility.');
      const facility = await db.facility.create({ data });
      await recordAudit({ userId: user.id, facilityId: facility.id, action: 'FACILITY_CREATED', entityType: 'Facility', entityId: facility.id, description: `Facility ${facility.name} was created.` }, db);
      return safeFacility(facility);
    },
    async update(user, facilityId, data) {
      await assertFacilityAccess(user, facilityId, db);
      const facility = await db.facility.update({ where: { id: facilityId }, data });
      await recordAudit({ userId: user.id, facilityId, action: 'FACILITY_UPDATED', entityType: 'Facility', entityId: facility.id, description: `Facility ${facility.name} details were updated.` }, db);
      return safeFacility(facility);
    },
    async setStatus(user, facilityId, status) {
      if (user.role !== 'OWNER' || user.facilityId !== null) throw new AppError(403, 'FORBIDDEN', 'Only a global owner can change facility status.');
      const facility = await db.facility.findUnique({ where: { id: facilityId } });
      if (!facility) throw new AppError(404, 'FACILITY_NOT_FOUND', 'The facility was not found.');
      const updated = await db.facility.update({ where: { id: facilityId }, data: { status } });
      await recordAudit({ userId: user.id, facilityId, action: 'FACILITY_STATUS_CHANGED', entityType: 'Facility', entityId: facilityId, description: `Facility status changed to ${status}.`, metadata: { status } }, db);
      return safeFacility(updated);
    },
  };
}
