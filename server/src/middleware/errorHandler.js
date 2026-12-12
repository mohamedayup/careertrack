// Centralized error-handling middleware.
//
// Every error response uses the consistent shape:
//   { error: { code, message } }
//
// Mongoose validation and MongoDB duplicate-key errors are translated into
// client-facing responses. Unexpected errors are logged server-side only;
// clients always receive a generic message and stack traces / internal
// details are never sent in a response (in production or otherwise).

const DEFAULT_CODES = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_ERROR',
};

const DEFAULT_MESSAGES = {
  400: 'Bad request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not found',
  409: 'Conflict',
  413: 'Request body is too large',
  429: 'Too many requests',
  500: 'Internal server error',
};

function sendError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function defaultCode(status) {
  return DEFAULT_CODES[status] || 'ERROR';
}

function defaultMessage(status) {
  return DEFAULT_MESSAGES[status] || 'Internal server error';
}

function validationMessage(err) {
  const messages = Object.values(err.errors || {})
    .map((fieldError) => fieldError && fieldError.message)
    .filter(Boolean);
  return messages.length > 0 ? messages.join('; ') : 'Validation failed';
}

function duplicateKeyMessage(err) {
  const fields = Object.keys(err.keyValue || {});
  if (fields.length === 0) return 'Duplicate value (already exists)';
  return `Duplicate value for field(s): ${fields.join(', ')} (already exists)`;
}

// Express recognizes error-handling middleware by its four-argument signature.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Response already started; defer to Express's default error handling.
  if (res.headersSent) {
    return next(err);
  }

  // Mongoose validation failed (e.g. a missing/invalid User or Application field).
  if (err && err.name === 'ValidationError' && err.errors) {
    return sendError(res, 400, 'VALIDATION_ERROR', validationMessage(err));
  }

  // Mongoose cast failure (e.g. a malformed ObjectId or wrong-typed value).
  if (err && err.name === 'CastError') {
    const field = err.path ? ` for field '${err.path}'` : '';
    return sendError(res, 400, 'VALIDATION_ERROR', `Invalid value${field}`);
  }

  // MongoDB duplicate-key error from a unique index (e.g. users.email).
  // Only the field name is reported — never the conflicting value.
  if (err && err.code === 11000) {
    return sendError(res, 409, 'DUPLICATE_KEY', duplicateKeyMessage(err));
  }

  // Malformed JSON body rejected by express.json().
  if (
    err &&
    (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err))
  ) {
    return sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON');
  }
  if (err && err.type === 'entity.too.large') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  // Errors carrying an explicit HTTP status are intentional, client-facing
  // errors (4xx messages/codes are passed through; 5xx details stay server-side).
  const status = err ? err.statusCode || err.status : undefined;
  if (Number.isInteger(status) && status >= 400 && status < 600) {
    if (status < 500) {
      const code = typeof err.code === 'string' && err.code ? err.code : defaultCode(status);
      return sendError(res, status, code, err.message || defaultMessage(status));
    }
    console.error(err);
    const code = typeof err.code === 'string' && err.code ? err.code : defaultCode(status);
    return sendError(res, status, code, 'Internal server error');
  }

  // Unexpected error: log full details (including stack) on the server only
  // and return a generic 500 so internals are never exposed to clients.
  console.error(err);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Internal server error');
}

module.exports = errorHandler;
