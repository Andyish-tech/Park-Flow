import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { AppError } from '../../utils/AppError.js';
import { pageResult } from '../../utils/pagination.js';

const auditSelect = {
  id: true, facilityId: true, userId: true, action: true, entityType: true,
  entityId: true, description: true, metadata: true, timestamp: true,
  user: { select: { id: true, fullName: true, role: true } },
};

export function createAuditService(db = prisma) {
  return {
    async list(user, filters) {
      await assertFacilityAccess(user, filters.facilityId, db);
      const where = {
        facilityId: filters.facilityId,
        ...(filters.action ? { action: filters.action } : {}),
        ...(filters.entityType ? { entityType: filters.entityType } : {}),
        ...(filters.from || filters.to ? { timestamp: { ...(filters.from ? { gte: new Date(filters.from) } : {}), ...(filters.to ? { lte: new Date(filters.to) } : {}) } } : {}),
      };
      const [items, total] = await Promise.all([
        db.auditLog.findMany({ where, select: auditSelect, orderBy: { timestamp: 'desc' }, skip: (filters.page - 1) * filters.limit, take: filters.limit }),
        db.auditLog.count({ where }),
      ]);
      return { items, pagination: pageResult(filters.page, filters.limit, total) };
    },
    async get(user, facilityId, logId) {
      await assertFacilityAccess(user, facilityId, db);
      const item = await db.auditLog.findFirst({ where: { id: logId, facilityId }, select: auditSelect });
      if (!item) throw new AppError(404, 'AUDIT_LOG_NOT_FOUND', 'The audit log entry was not found.');
      return item;
    },
  };
}
