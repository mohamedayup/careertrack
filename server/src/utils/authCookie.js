// Auth cookie settings.
//
// The JWT lives only in this HttpOnly cookie: JavaScript cannot read it,
// so it can never end up in localStorage or page memory. `Secure` is on in
// production (HTTPS) and off in development so the cookie works over local
// HTTP while being HTTPS-only when deployed. `SameSite=Lax` plus the
// double-submit CSRF token are the CSRF defences (see middleware).
// `Max-Age` matches the JWT expiry so the cookie dies with the token.

const { getJwtExpiryMs, isProduction } = require('../config/auth');

const AUTH_COOKIE_NAME = 'careertrack_token';
const CSRF_COOKIE_NAME = 'csrf_token';

function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: 'lax',
    path: '/',
  };
}

function setAuthCookie(res, token) {
  return res.cookie(AUTH_COOKIE_NAME, token, {
    ...getAuthCookieOptions(),
    maxAge: getJwtExpiryMs(),
  });
}

// Logout: clear the auth cookie with the IDENTICAL attributes it was set
// with (otherwise browsers keep the original), expired immediately.
function clearAuthCookie(res) {
  return res.cookie(AUTH_COOKIE_NAME, '', {
    ...getAuthCookieOptions(),
    maxAge: 0,
  });
}

module.exports = {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  getAuthCookieOptions,
  setAuthCookie,
  clearAuthCookie,
};
