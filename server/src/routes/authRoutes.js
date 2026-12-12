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

module.exports = router;
