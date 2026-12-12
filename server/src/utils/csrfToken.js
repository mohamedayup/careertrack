// Signed double-submit CSRF tokens.
//
// A token is `<random token id>.<HMAC-SHA256(token id)>`, signed with the
// server secret (domain-separated with a `csrf:` HMAC-key prefix so a CSRF
// value can never double as a JWT, and vice versa). The server sets the token
// in a READABLE cookie and the client echoes it in the `X-CSRF-Token`
// header; middleware requires both to be present, signature-valid, and equal.
// Because the signature needs the server secret, a third party cannot forge
// a valid token merely by setting cookies on the victim's browser.

const crypto = require('crypto');
const { getJwtSecret } = require('../config/auth');

const TOKEN_ID_BYTES = 32; // 64 hex chars
const SIGNATURE_HEX = /^[0-9a-f]{64}$/;

function signTokenId(tokenId, secret) {
  return crypto.createHmac('sha256', `csrf:${secret}`).update(tokenId).digest('hex');
}

function generateCsrfToken() {
  const tokenId = crypto.randomBytes(TOKEN_ID_BYTES).toString('hex');
  return `${tokenId}.${signTokenId(tokenId, getJwtSecret())}`;
}

function verifyCsrfToken(value) {
  if (typeof value !== 'string') return false;
  const parts = value.split('.');
  if (parts.length !== 2) return false;
  const [tokenId, signature] = parts;
  if (!SIGNATURE_HEX.test(tokenId) || !SIGNATURE_HEX.test(signature)) return false;
  const expected = signTokenId(tokenId, getJwtSecret());
  const actualBuffer = Buffer.from(signature, 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

module.exports = { generateCsrfToken, verifyCsrfToken };
