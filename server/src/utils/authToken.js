// JWT issuance and verification for authentication.
//
// The token is signed with JWT_SECRET (HS256) and carries only the user id
// as `sub`. It is issued ONLY as an HttpOnly cookie (see authCookie.js) —
// never returned in a response body and never accepted from headers, query
// strings, or request bodies. Verification here pins HS256 (defeating
// alg=none / algorithm-confusion downgrades) and is used exclusively by the
// `authenticate` middleware on the cookie token — never on client-supplied
// header/query/body values.

const jwt = require('jsonwebtoken');
const { getJwtExpiresIn, getJwtSecret } = require('../config/auth');

function issueAuthToken(user) {
  return jwt.sign({ sub: String(user._id) }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: getJwtExpiresIn(),
  });
}

function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
}

module.exports = { issueAuthToken, verifyAuthToken };
