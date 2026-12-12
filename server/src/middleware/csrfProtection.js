// CSRF protection (double-submit, signed tokens).
//
// Applies to every state-changing request, including register/login/logout.
// Safe methods (GET/HEAD/OPTIONS) are exempt. A mutating request must present
// the `csrf_token` cookie AND the same value in the `X-CSRF-Token` header;
// the value must be signature-valid (see utils/csrfToken.js) and the two
// copies must match under timing-safe comparison. Any failure → 403.

const crypto = require('crypto');
const createHttpError = require('../utils/httpError');
const { CSRF_COOKIE_NAME } = require('../utils/authCookie');
const { verifyCsrfToken } = require('../utils/csrfToken');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function csrfFailure() {
  return createHttpError(403, 'CSRF_VALIDATION_FAILED', 'CSRF token is missing or invalid');
}

function safeEqual(a, b) {
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');
  return bufferA.length === bufferB.length && crypto.timingSafeEqual(bufferA, bufferB);
}

function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const cookieToken = req.cookies ? req.cookies[CSRF_COOKIE_NAME] : undefined;
  const headerToken = req.get ? req.get('X-CSRF-Token') : undefined;

  if (!cookieToken || !headerToken) return next(csrfFailure());

  let signatureValid = false;
  try {
    signatureValid = verifyCsrfToken(cookieToken) && verifyCsrfToken(headerToken);
  } catch {
    return next(csrfFailure());
  }

  if (!signatureValid || !safeEqual(String(cookieToken), String(headerToken))) {
    return next(csrfFailure());
  }
  return next();
}

module.exports = csrfProtection;
