const express = require('express');
const router = express.Router();
const authenticate = require('../../../middleware/authenticate');
const authorize = require('../policies/authorize');
const { PERMISSIONS } = require('../policies/permissions');
const upload = require('../../../config/upload');
const { reportCreateLimiter } = require('../../../common/middleware/rateLimiter');
const foundPersonController = require('../controllers/foundPersonController');

router.use(authenticate);

// Register found person (Volunteer, Admin)
router.post(
  '/',
  reportCreateLimiter,
  authorize(PERMISSIONS.REGISTER_FOUND),
  upload.single('photo'),
  foundPersonController.registerFoundPerson
);

// List found persons
router.get(
  '/',
  authorize(PERMISSIONS.VIEW_ALL_CASES),
  foundPersonController.listFoundPersons
);

// Get match candidates and active cases for a found person
router.get(
  '/:id/matches',
  authorize(PERMISSIONS.VIEW_ALL_CASES),
  foundPersonController.getFoundPersonMatches
);

// Trigger re-comparison against active cases
router.post(
  '/:id/compare',
  authorize(PERMISSIONS.REGISTER_FOUND),
  foundPersonController.recompareFoundPerson
);

// Transfer custody
router.post(
  '/:id/transfer',
  authorize(PERMISSIONS.UPDATE_CUSTODY),
  foundPersonController.transferCustody
);

module.exports = router;

