// Origin validation for mutating requests.
//
// Defence in depth alongside SameSite cookies and the CSRF double-submit
// token: when a browser sends an Origin (or, failing that, a Referer), its
// origin must exactly match the configured frontend origin (CLIENT_URL).
// A present-but-wrong or malformed value is rejected with 403. When neither
// header is present (non-browser clients, tests) the request proceeds and is
// still subject to CSRF double-submit. If CLIENT_URL is unset and a header
// IS presented, the check fails closed.

const createHttpError = require('../utils/httpError');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function configuredOrigin() {
  const clientUrl = process.env.CLIENT_URL;
  if (!clientUrl) return null;
  try {
    return new URL(clientUrl).origin;
  } catch {
    return null;
  }
}

function originOf(value) {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function originValidation(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const originHeader = req.get ? req.get('Origin') : undefined;
  const refererHeader = req.get ? req.get('Referer') : undefined;
  const presented = originHeader || refererHeader;
  if (!presented) return next();

  const expected = configuredOrigin();
  const actual = originOf(presented);
  if (!expected || actual === null || actual !== expected) {
    return next(createHttpError(403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed'));
  }
  return next();
}

module.exports = originValidation;
