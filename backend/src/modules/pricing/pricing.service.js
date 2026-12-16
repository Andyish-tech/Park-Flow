import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { recordAudit } from '../../services/audit.service.js';
import { AppError } from '../../utils/AppError.js';

function overlap(rule, start, end) {
  return rule.effectiveDate < (end ?? new Date('9999-12-31T00:00:00.000Z'))
    && (!rule.effectiveUntil || rule.effectiveUntil > start);
}

export function createPricingService(db = prisma) {
  return {
    async list(user, facilityId) {
      await assertFacilityAccess(user, facilityId, db);
      return db.pricingRule.findMany({ where: { facilityId }, orderBy: [{ vehicleType: 'asc' }, { effectiveDate: 'desc' }] });
    },
    async get(user, facilityId, ruleId) {
      await assertFacilityAccess(user, facilityId, db);
      const rule = await db.pricingRule.findFirst({ where: { id: ruleId, facilityId } });
      if (!rule) throw new AppError(404, 'PRICING_RULE_NOT_FOUND', 'The pricing rule was not found.');
      return rule;
    },
    async save(user, facilityId, input, ruleId = null) {
      if (!['OWNER', 'MANAGER'].includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'You cannot change facility pricing.');
      await assertFacilityAccess(user, facilityId, db);
      return db.$transaction(async (tx) => {
        const existing = ruleId ? await tx.pricingRule.findFirst({ where: { id: ruleId, facilityId } }) : null;
        if (ruleId && !existing) throw new AppError(404, 'PRICING_RULE_NOT_FOUND', 'The pricing rule was not found.');
        const data = { ...(existing ?? {}), ...input };
        const start = data.effectiveDate ?? new Date();
        const end = data.effectiveUntil ?? null;
        if (end && end <= start) throw new AppError(400, 'INVALID_EFFECTIVE_RANGE', 'effectiveUntil must be after effectiveDate.');
        if (data.active) {
          const candidates = await tx.pricingRule.findMany({
            where: {
              facilityId,
              active: true,
              vehicleType: data.vehicleType ?? null,
              ...(ruleId ? { NOT: { id: ruleId } } : {}),
            },
          });
          if (candidates.some((candidate) => overlap(candidate, start, end))) {
            throw new AppError(409, 'PRICING_RULE_OVERLAP', 'An active pricing rule already covers part of this time range for the same vehicle type.');
          }
        }
        const saved = existing
          ? await tx.pricingRule.update({ where: { id: existing.id }, data: input })
          : await tx.pricingRule.create({ data: { ...input, facilityId } });
        await recordAudit({ userId: user.id, facilityId, action: existing ? 'PRICING_RULE_UPDATED' : 'PRICING_RULE_CREATED', entityType: 'PricingRule', entityId: saved.id, description: `Pricing rule ${saved.name} was ${existing ? 'updated' : 'created'}.`, metadata: { active: saved.active, vehicleType: saved.vehicleType, currency: saved.currency } }, tx);
        return saved;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    },
  };
}
