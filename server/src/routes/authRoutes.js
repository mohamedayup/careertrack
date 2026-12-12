// Public auth routes (mounted at /api/auth).
//
// Order matters for the mutations: rate-limit first (every attempt counts),
// then Origin validation, then signed double-submit CSRF, then input
// validation, then the controller. `GET /csrf` is the public bootstrap that
// seeds the client's double-submit header before register/login.

const express = require('express');
const { validateRegister, validateLogin } = require('../middleware/validateAuth');
const originValidation = require('../middleware/originValidation');
const csrfProtection = require('../middleware/csrfProtection');
const { createAuthRateLimiter } = require('../middleware/rateLimit');
const authenticate = require('../middleware/authenticate');
const authController = require('../controllers/authController');

const router = express.Router();

const registerRateLimiter = createAuthRateLimiter('registration');
const loginRateLimiter = createAuthRateLimiter('login');

router.get('/csrf', authController.getCsrfToken);

router.post(
  '/register',
  registerRateLimiter,
  originValidation,
  csrfProtection,
  validateRegister,
  authController.register
);

router.post(
  '/login',
  loginRateLimiter,
  originValidation,
  csrfProtection,
  validateLogin,
  authController.login
);

// Logout is a mutation on an authenticated session: valid cookie JWT first
// (401 if absent/invalid), then Origin and CSRF checks like every other
// state-changing request. No rate limiter (plan limits register/login only).
router.post('/logout', authenticate, originValidation, csrfProtection, authController.logout);

module.exports = router;
