import bcrypt from 'bcryptjs';
import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { assertFacilityAccess, authorizedFacilityWhere } from '../../services/facility-access.service.js';
import { recordAudit } from '../../services/audit.service.js';
import { pageArgs, pageResult } from '../../utils/pagination.js';

const userSelect = {
  id: true, fullName: true, email: true, phone: true, role: true,
  status: true, facilityId: true, createdAt: true, updatedAt: true,
};

export function createUserService(db = prisma) {
  return {
    async list(actor, { facilityId, page, limit }) {
      if (facilityId) await assertFacilityAccess(actor, facilityId, db);
      const facilityWhere = authorizedFacilityWhere(actor);
      const where = {
        ...facilityWhere,
        ...(facilityId ? { facilityId } : {}),
      };
      const [users, total] = await Promise.all([
        db.user.findMany({ where, select: userSelect, orderBy: { createdAt: 'desc' }, ...pageArgs({ page, limit }) }),
        db.user.count({ where }),
      ]);
      return { users, pagination: pageResult(page, limit, total) };
    },
    async get(actor, userId) {
      const target = await db.user.findUnique({ where: { id: userId }, select: userSelect });
      if (!target) throw new AppError(404, 'USER_NOT_FOUND', 'The user was not found.');
      if (target.facilityId) await assertFacilityAccess(actor, target.facilityId, db);
      else if (!(actor.role === 'OWNER' && actor.facilityId === null)) throw new AppError(403, 'FORBIDDEN', 'You are not authorized to access this user.');
      return target;
    },
    async create(actor, input) {
      if (!['OWNER', 'MANAGER'].includes(actor.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot create staff accounts.');
      const isGlobalOwner = actor.role === 'OWNER' && actor.facilityId === null;
      if (!isGlobalOwner && !['ATTENDANT', 'CASHIER'].includes(input.role)) throw new AppError(403, 'ROLE_ASSIGNMENT_FORBIDDEN', 'Managers can only create attendant or cashier accounts.');
      if (!isGlobalOwner && input.facilityId && input.facilityId !== actor.facilityId) throw new AppError(403, 'FACILITY_FORBIDDEN', 'You cannot create a user in another facility.');
      const facilityId = isGlobalOwner ? input.facilityId ?? null : actor.facilityId;
      if (!isGlobalOwner && !facilityId) throw new AppError(403, 'FACILITY_FORBIDDEN', 'A manager must have a facility assignment.');
      if (facilityId) await assertFacilityAccess(actor, facilityId, db);
      const user = await db.user.create({
        data: {
          fullName: input.fullName,
          email: input.email.toLowerCase(),
          phone: input.phone ? normalizePhone(input.phone) : null,
          passwordHash: await bcrypt.hash(input.password, 12),
          role: input.role,
          facilityId,
        },
        select: userSelect,
      });
      await recordAudit({ userId: actor.id, facilityId, action: 'USER_CREATED', entityType: 'User', entityId: user.id, description: `A ${user.role.toLowerCase()} account was created.` }, db);
      return user;
    },
    async update(actor, userId, input) {
      const target = await db.user.findUnique({ where: { id: userId } });
      if (!target) throw new AppError(404, 'USER_NOT_FOUND', 'The user was not found.');
      const isGlobalOwner = actor.role === 'OWNER' && actor.facilityId === null;
      if (!isGlobalOwner && (!target.facilityId || target.facilityId !== actor.facilityId)) throw new AppError(403, 'FACILITY_FORBIDDEN', 'You are not authorized to update this user.');
      if (actor.role === 'MANAGER' && input.role && !['ATTENDANT', 'CASHIER'].includes(input.role)) throw new AppError(403, 'ROLE_ASSIGNMENT_FORBIDDEN', 'Managers cannot assign manager or owner roles.');
      if (actor.role === 'MANAGER' && input.facilityId && input.facilityId !== actor.facilityId) throw new AppError(403, 'FACILITY_FORBIDDEN', 'Managers cannot move a user to another facility.');
      const facilityId = input.facilityId === undefined ? target.facilityId : input.facilityId;
      if (facilityId) await assertFacilityAccess(actor, facilityId, db);
      const { phone, email, ...rest } = input;
      const data = {
        ...rest,
        ...(email !== undefined ? { email: email.toLowerCase() } : {}),
        ...(phone !== undefined ? { phone: phone ? normalizePhone(phone) : null } : {}),
        ...(actor.role === 'MANAGER' ? { facilityId: actor.facilityId } : {}),
        ...(isGlobalOwner && input.facilityId !== undefined ? { facilityId } : {}),
      };
      const updated = await db.user.update({ where: { id: userId }, data, select: userSelect });
      await recordAudit({ userId: actor.id, facilityId: updated.facilityId, action: 'USER_UPDATED', entityType: 'User', entityId: updated.id, description: `Staff account ${updated.email} was updated.`, metadata: { role: updated.role, status: updated.status } }, db);
      return updated;
    },
  };
}

function normalizePhone(value) {
  return value.replace(/[\s().-]/g, '');
}

