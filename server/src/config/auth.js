// Authentication configuration.
//
// Everything auth-related is read from the environment at CALL time (never
// cached or thrown at import time), so importing the Express app — e.g. for
// the health route — never fails just because auth env vars are absent.
// The JWT is only ever issued as an HttpOnly cookie (see utils/authCookie.js);
// the secret below signs both the JWT and the CSRF double-submit tokens
// (domain-separated, see utils/csrfToken.js) and must never be committed.

const DEFAULT_EXPIRES_IN = '7d';

const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

function configError(message) {
  const error = new Error(message);
  error.status = 500;
  error.statusCode = 500;
  error.code = 'INTERNAL_ERROR';
  return error;
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw configError(
      'JWT_SECRET is not set. Copy server/.env.example to server/.env and provide a long random secret.'
    );
  }
  return secret;
}

function getJwtExpiresIn() {
  const value = process.env.JWT_EXPIRES_IN;
  return value && String(value).trim() ? String(value).trim() : DEFAULT_EXPIRES_IN;
}

// Parse JWT_EXPIRES_IN (plain seconds, or <n>s|m|h|d as jsonwebtoken accepts)
// into milliseconds so the auth cookie's Max-Age always matches token expiry.
function getJwtExpiryMs() {
  const value = getJwtExpiresIn();
  if (/^\d+$/.test(value)) {
    return Number(value) * 1000;
  }
  const match = value.match(/^(\d+)\s*(s|m|h|d)$/i);
  if (match) {
    return Number(match[1]) * UNIT_MS[match[2].toLowerCase()];
  }
  throw configError('JWT_EXPIRES_IN is invalid. Use seconds or a value like 15m, 1h or 7d.');
}

function isProduction() {
  return process.env.NODE_ENV === 'production';
}

module.exports = {
  getJwtSecret,
  getJwtExpiresIn,
  getJwtExpiryMs,
  isProduction,
};
