
const express = require('express');

const authenticate = require('../middleware/authenticate');
const originValidation = require('../middleware/originValidation');
const csrfProtection = require('../middleware/csrfProtection');

const {
  validateCreate,
  validatePatch,
  validateReplace,
} = require('../middleware/validateApplication');

const applicationController = require('../controllers/applicationController');

const router = express.Router();

// All application routes require an authenticated user.
router.use(authenticate);

// Create an application.
router.post(
  '/',
  originValidation,
  csrfProtection,
  validateCreate,
  applicationController.createApplication
);

// List the authenticated user's applications.
router.get('/', applicationController.listApplications);

router.get('/stats', applicationController.getDashboardStats);

// Get one application belonging to the authenticated user.
router.get('/:id', applicationController.getApplication);

// Partially update an application.
router.patch(
  '/:id',
  originValidation,
  csrfProtection,
  validatePatch,
  applicationController.updateApplication
);

// Fully replace an application.
router.put(
  '/:id',
  originValidation,
  csrfProtection,
  validateReplace,
  applicationController.replaceApplication
);

// Delete an application.
router.delete(
  '/:id',
  originValidation,
  csrfProtection,
  applicationController.deleteApplication
);

module.exports = router;
