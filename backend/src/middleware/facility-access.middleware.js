import { AppError } from '../utils/AppError.js';
import { assertFacilityAccess } from '../services/facility-access.service.js';

export function requireFacilityAccess(getId = (request) => request.params.facilityId ?? request.body?.facilityId ?? request.query?.facilityId) {
  return async (request, _response, next) => {
    try {
      request.authorizedFacility = await assertFacilityAccess(request.user, getId(request));
      return next();
    } catch (error) {
      return next(error instanceof AppError ? error : error);
    }
  };
}
