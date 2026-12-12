// Rate limiting for the public auth endpoints.
//
// 10 attempts per 15 minutes per IP per endpoint (register and login have
// separate buckets), applied FIRST in the auth route chain so every attempt
// counts, including ones later rejected by Origin/CSRF/validation. Responses
// use the standard { error: { code, message } } shape. The store is in-memory
// per process: counters reset on restart and are not shared across instances
// (revisit trust-proxy / shared store at deployment).

const rateLimitModule = require('express-rate-limit');
const rateLimit = rateLimitModule.rateLimit || rateLimitModule;

const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 10;

function createAuthRateLimiter(name) {
  return rateLimit({
    windowMs: AUTH_WINDOW_MS,
    limit: AUTH_MAX_ATTEMPTS,
    standardHeaders: true,
    legacyHeaders: false,
    handler(req, res) {
      return res.status(429).json({
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: `Too many ${name} attempts. Please try again later.`,
        },
      });
    },
  });
}

module.exports = { createAuthRateLimiter };
