// Input validation for the public auth endpoints.
//
// Runs after CSRF/Origin checks. On failure: 400 VALIDATION_ERROR with every
// field message joined, matching the centralized error shape. On success the
// normalized values (trimmed name, trimmed/lowercased email) are written back
// onto req.body. Passwords are never trimmed — leading/trailing spaces are
// part of the secret. Password length is capped at 72 BYTES (bcrypt's
// effective limit) so over-long input is rejected rather than silently
// truncated; login has no minimum-length rule.

const createHttpError = require('../utils/httpError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MAX_LENGTH = 100;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72;

function byteLength(value) {
  return Buffer.byteLength(value, 'utf8');
}

function validateName(body, errors) {
  const value = body.name;
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push('Name is required');
    return;
  }
  if (value.trim().length > NAME_MAX_LENGTH) {
    errors.push('Name must be at most 100 characters');
    return;
  }
  body.name = value.trim();
}

function validateEmail(body, errors) {
  const value = body.email;
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push('Email is required');
    return;
  }
  const normalized = value.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalized)) {
    errors.push('Please provide a valid email address');
    return;
  }
  body.email = normalized;
}

function validateRegisterPassword(body, errors) {
  const value = body.password;
  if (typeof value !== 'string' || value.length === 0) {
    errors.push('Password is required');
    return;
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    errors.push('Password must be at least 8 characters');
    return;
  }
  if (byteLength(value) > PASSWORD_MAX_BYTES) {
    errors.push('Password must be at most 72 bytes');
  }
}

function validateLoginPassword(body, errors) {
  const value = body.password;
  if (typeof value !== 'string' || value.length === 0) {
    errors.push('Password is required');
    return;
  }
  if (byteLength(value) > PASSWORD_MAX_BYTES) {
    errors.push('Password must be at most 72 bytes');
  }
}

function validationError(errors) {
  return createHttpError(400, 'VALIDATION_ERROR', errors.join('; '));
}

function ensureBodyObject(req, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    next(validationError(['Request body must be a JSON object']));
    return false;
  }
  return true;
}

function validateRegister(req, res, next) {
  if (!ensureBodyObject(req, next)) return;
  const errors = [];
  validateName(req.body, errors);
  validateEmail(req.body, errors);
  validateRegisterPassword(req.body, errors);
  if (errors.length > 0) return next(validationError(errors));
  return next();
}

function validateLogin(req, res, next) {
  if (!ensureBodyObject(req, next)) return;
  const errors = [];
  validateEmail(req.body, errors);
  validateLoginPassword(req.body, errors);
  if (errors.length > 0) return next(validationError(errors));
  return next();
}

module.exports = { validateRegister, validateLogin };
