export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

export const badRequest = (message, code = 'BAD_REQUEST', details) => new ApiError(400, code, message, details);
export const unauthorized = (message = 'Log in to continue', code = 'UNAUTHORIZED') => new ApiError(401, code, message);
export const forbidden = (message = "You don't have access to this", code = 'FORBIDDEN') => new ApiError(403, code, message);
export const notFound = (message = 'Not found') => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (message, code = 'CONFLICT', details) => new ApiError(409, code, message, details);
