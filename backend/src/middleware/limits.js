import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { ApiError } from '../lib/errors.js';

const limiter = (minutes, limit, options) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new ApiError(429, 'TOO_MANY', 'Too many attempts, try again in a few minutes')),
    ...options,
  });

export const createLimits = () => ({
  // Counts failed logins only, for each address and email together.
  login: limiter(15, 10, {
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase().slice(0, 200)}`,
  }),
  signup: limiter(15, 10),
  applications: limiter(60, 10),
});
