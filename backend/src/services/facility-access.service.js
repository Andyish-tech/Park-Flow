import { AppError } from '../utils/AppError.js';
import { prisma } from '../config/database.js';

export async function assertFacilityAccess(user, facilityId, db = prisma) {
  if (!facilityId) throw new AppError(400, 'FACILITY_REQUIRED', 'A facilityId is required.');
  const facility = await db.facility.findUnique({ where: { id: facilityId } });
  if (!facility || facility.status !== 'ACTIVE') throw new AppError(404, 'FACILITY_NOT_FOUND', 'The active facility was not found.');
  const isGlobalOwner = user.role === 'OWNER' && user.facilityId === null;
  if (!isGlobalOwner && user.facilityId !== facilityId) {
    throw new AppError(403, 'FACILITY_FORBIDDEN', 'You are not authorized to access this facility.');
  }
  return facility;
}

export function authorizedFacilityWhere(user) {
  if (user.role === 'OWNER' && user.facilityId === null) return {};
  return { id: user.facilityId ?? '__no_authorized_facility__' };
}
