import { AppError } from '../utils/AppError.js';

export function validate(schemas) {
  return (request, _response, next) => {
    const validated = {};
    for (const key of ['body', 'params', 'query']) {
      if (!schemas[key]) continue;
      const result = schemas[key].safeParse(request[key]);
      if (!result.success) {
        return next(new AppError(400, 'VALIDATION_ERROR', 'The request data is invalid.', result.error.issues.map(({ path, message }) => ({ path: path.join('.'), message }))));
      }
      validated[key] = result.data;
    }
    request.validated = validated;
    return next();
  };
}
