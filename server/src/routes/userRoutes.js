// Protected user routes (mounted at /api/users).
//
// Every route here requires a valid HttpOnly-cookie JWT via `authenticate`.
// GET is a safe method, so no CSRF/Origin checks apply. There is
// deliberately no `/:id` profile route — only the caller's own `/me`.

const express = require('express');
const authenticate = require('../middleware/authenticate');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/me', authenticate, userController.getMe);

module.exports = router;
