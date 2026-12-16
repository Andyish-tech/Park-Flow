import { AppError } from '../utils/AppError.js';

export function notFoundHandler(_request, response) {
  response.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'The requested API route was not found.' },
  });
}

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;

  let status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
  let code = error.code ?? 'REQUEST_ERROR';
  let message = error.message ?? 'The request could not be completed.';
  let details = error instanceof AppError ? error.details : undefined;

  if (error.code === 'P2002') {
    status = 409;
    code = 'DUPLICATE_RESOURCE';
    message = 'A record with these details already exists.';
    details = undefined;
  } else if (error.code === 'P2003') {
    status = 409;
    code = 'RELATED_RECORD_CONFLICT';
    message = 'The request conflicts with a related record.';
    details = undefined;
  } else if (error.code === 'P2025') {
    status = 404;
    code = 'RESOURCE_NOT_FOUND';
    message = 'The requested record was not found.';
    details = undefined;
  } else if (error.code === 'P2034') {
    status = 409;
    code = 'TRANSACTION_CONFLICT';
    message = 'The record changed during this request. Refresh and try again.';
    details = undefined;
  } else if (error.code === 'LIMIT_FILE_SIZE') {
    status = 413;
    code = 'UPLOAD_TOO_LARGE';
    message = 'The uploaded image exceeds the 5 MB limit.';
    details = undefined;
  } else if (error.code?.startsWith('LIMIT_')) {
    status = 400;
    code = 'UPLOAD_REJECTED';
    message = 'The upload did not meet the file requirements.';
    details = undefined;
  } else if (error.type === 'entity.too.large') {
    status = 413;
    code = 'REQUEST_TOO_LARGE';
    message = 'The request body exceeds the 1 MB limit.';
    details = undefined;
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'The request body is not valid JSON.';
    details = undefined;
  }

  if (status >= 500) {
    console.error(JSON.stringify({ level: 'error', code, message: error.message, name: error.name }));
    code = 'INTERNAL_SERVER_ERROR';
    message = 'An unexpected server error occurred.';
    details = undefined;
  }

  response.status(status).json({
    success: false,
    error: { code, message, ...(details ? { details } : {}) },
  });
}
