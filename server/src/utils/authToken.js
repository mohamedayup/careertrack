// JWT issuance for authentication.
//
// The token is signed with JWT_SECRET (HS256) and carries only the user id
// as `sub`. It is issued ONLY as an HttpOnly cookie (see authCookie.js) —
// never returned in a response body and never accepted from headers, query
// strings, or request bodies. Verification lives in the `authenticate`
// middleware, which is a later task; this module only issues.

const jwt = require('jsonwebtoken');
const { getJwtExpiresIn, getJwtSecret } = require('../config/auth');

function issueAuthToken(user) {
  return jwt.sign({ sub: String(user._id) }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: getJwtExpiresIn(),
  });
}

module.exports = { issueAuthToken };
