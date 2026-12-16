import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { assertFacilityAccess } from '../../services/facility-access.service.js';
import { createDashboardService } from './dashboard.service.js';
import { AppError } from '../../utils/AppError.js';

const service = createDashboardService(prisma);
const schema = z.object({ facilityId: z.string().min(1).max(30) }).strict();
export const getDashboard = async (request, response) => {
  const { facilityId } = request.validated.query;
  await assertFacilityAccess(request.user, facilityId);
  const dashboard = await service.get(request.user, facilityId);
  if (!dashboard) throw new AppError(404, 'FACILITY_NOT_FOUND', 'The facility was not found.');
  response.json({ success: true, data: dashboard });
};
export const dashboardQuerySchema = schema;
