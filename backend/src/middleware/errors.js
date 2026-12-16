import multer from 'multer';
import { ApiError } from '../lib/errors.js';

export function errorHandler(err, _req, res, _next) {
  let e = err;
  if (err instanceof multer.MulterError) {
    e = new ApiError(400, 'BAD_IMAGE', err.code === 'LIMIT_FILE_SIZE' ? 'Use an image under 4 MB' : 'That upload did not work');
  } else if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    e = new ApiError(err.status, 'BAD_REQUEST', 'That request could not be read');
  }
  if (!(e instanceof ApiError)) {
    console.error(err);
    e = new ApiError(500, 'SERVER_ERROR', 'Something went wrong, try again');
  }
  res.status(e.status).json({ error: { code: e.code, message: e.message, fields: e.details } });
}
