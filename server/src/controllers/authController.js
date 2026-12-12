// Auth route handlers: CSRF bootstrap, register, login.
//
// The JWT is set ONLY as an HttpOnly cookie via setAuthCookie and is never
// included in any response body. The CSRF bootstrap returns the (readable-
// cookie) CSRF token value — never the JWT — so the client can seed its
// double-submit header before the first mutating request.

const { getJwtExpiryMs, isProduction } = require('../config/auth');
const { CSRF_COOKIE_NAME, clearAuthCookie, setAuthCookie } = require('../utils/authCookie');
const { generateCsrfToken } = require('../utils/csrfToken');
const { registerUser, loginUser } = require('../services/authService');

function getCsrfToken(req, res, next) {
  try {
    const csrfToken = generateCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isProduction(),
      sameSite: 'lax',
      path: '/',
      maxAge: getJwtExpiryMs(),
    });
    return res.status(200).json({ csrfToken });
  } catch (err) {
    return next(err);
  }
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const { user, token } = await registerUser({ name, email, password });
    setAuthCookie(res, token);
    return res.status(201).json({ user });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const { user, token } = await loginUser({ email, password });
    setAuthCookie(res, token);
    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

function logout(req, res) {
  clearAuthCookie(res);
  return res.status(200).json({ message: 'Logged out successfully' });
}

module.exports = { getCsrfToken, register, login, logout };
