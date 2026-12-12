// Small helper for intentional, client-facing HTTP errors.
//
// Follows the same plain-Error-with-status/code pattern already used in
// app.js: the centralized error handler reads `status`/`statusCode` and
// `code`, passes 4xx messages through, and keeps 5xx details server-side.

function createHttpError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.statusCode = status;
  error.code = code;
  return error;
}

module.exports = createHttpError;
module.exports.createHttpError = createHttpError;
