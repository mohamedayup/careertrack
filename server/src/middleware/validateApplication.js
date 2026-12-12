
const createHttpError = require('../utils/httpError');
const Application = require('../models/Application');

const ALLOWED_FIELDS = new Set([
  'companyName',
  'jobTitle',
  'location',
  'jobType',
  'jobUrl',
  'salary',
  'appliedDate',
  'status',
  'notes',
  'interviewDate',
]);

const REQUIRED_FIELDS = ['companyName', 'jobTitle'];

function validationError(errors) {
  return createHttpError(
    400,
    'VALIDATION_ERROR',
    errors.join('; ')
  );
}

function ensureBodyObject(req, next) {
  if (
    !req.body ||
    typeof req.body !== 'object' ||
    Array.isArray(req.body)
  ) {
    next(
      validationError(['Request body must be a JSON object'])
    );

    return false;
  }

  return true;
}

function validateString(body, field, errors, options = {}) {
  const {
    required = false,
    maxLength = Infinity,
  } = options;

  const value = body[field];

  if (value === undefined) {
    if (required) errors.push(`${field} is required`);
    return;
  }

  if (typeof value !== 'string') {
    errors.push(`${field} must be a string`);
    return;
  }

  const normalized = value.trim();

  if (required && normalized.length === 0) {
    errors.push(`${field} is required`);
    return;
  }

  if (!required && normalized.length === 0) {
    body[field] = '';
    return;
  }

  if (normalized.length > maxLength) {
    errors.push(
      `${field} must be at most ${maxLength} characters`
    );
    return;
  }

  body[field] = normalized;
}

function validateDate(body, field, errors, required = false) {
  const value = body[field];

  if (value === undefined) {
    if (required) errors.push(`${field} is required`);
    return;
  }

  if (
    typeof value !== 'string' &&
    !(value instanceof Date)
  ) {
    errors.push(`${field} must be a valid date`);
    return;
  }

  if (
    typeof value === 'string' &&
    value.trim() === ''
  ) {
    errors.push(`${field} must be a valid date`);
    return;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    errors.push(`${field} must be a valid date`);
    return;
  }

  body[field] = date;
}

function validateJobUrl(body, errors) {
  const value = body.jobUrl;

  if (value === undefined) return;

  if (typeof value !== 'string') {
    errors.push('jobUrl must be a valid http(s) URL');
    return;
  }

  const normalized = value.trim();

  if (!normalized) {
    body.jobUrl = '';
    return;
  }

  try {
    const url = new URL(normalized);

    if (
      url.protocol !== 'http:' &&
      url.protocol !== 'https:'
    ) {
      throw new Error('Invalid protocol');
    }

    body.jobUrl = url.toString();
  } catch {
    errors.push('jobUrl must be a valid http(s) URL');
  }
}

function validateEnum(body, field, allowedValues, errors) {
  const value = body[field];

  if (value === undefined) return;

  if (
    typeof value !== 'string' ||
    !allowedValues.includes(value)
  ) {
    errors.push(
      `${field} must be one of: ${allowedValues.join(', ')}`
    );
  }
}

function validateFields(req, next, mode) {
  if (!ensureBodyObject(req, next)) return;

  const body = req.body;
  const errors = [];

  // Reject activity, userId, _id, timestamps, and all other
  // unknown or server-controlled properties.
  for (const field of Object.keys(body)) {
    if (!ALLOWED_FIELDS.has(field)) {
      errors.push(`Unknown or immutable field: ${field}`);
    }
  }

  if (mode !== 'patch') {
    for (const field of REQUIRED_FIELDS) {
      if (body[field] === undefined) {
        errors.push(`${field} is required`);
      }
    }
  }

  validateString(body, 'companyName', errors, {
    required: mode !== 'patch',
    maxLength: 200,
  });

  validateString(body, 'jobTitle', errors, {
    required: mode !== 'patch',
    maxLength: 200,
  });

  validateString(body, 'location', errors, {
    maxLength: 200,
  });

  validateString(body, 'salary', errors, {
    maxLength: 100,
  });

  validateString(body, 'notes', errors, {
    maxLength: 5000,
  });

  validateEnum(
    body,
    'jobType',
    Application.JOB_TYPES,
    errors
  );

  validateEnum(
    body,
    'status',
    Application.STATUSES,
    errors
  );

  validateJobUrl(body, errors);

  validateDate(body, 'appliedDate', errors);
  validateDate(body, 'interviewDate', errors);

  if (Object.keys(body).length === 0) {
    errors.push(
      'At least one application field must be provided'
    );
  }

  if (errors.length > 0) {
    return next(validationError(errors));
  }

  return next();
}

function validateCreate(req, res, next) {
  return validateFields(req, next, 'create');
}

function validatePatch(req, res, next) {
  return validateFields(req, next, 'patch');
}

function validateReplace(req, res, next) {
  return validateFields(req, next, 'replace');
}

module.exports = {
  validateCreate,
  validatePatch,
  validateReplace,
};
