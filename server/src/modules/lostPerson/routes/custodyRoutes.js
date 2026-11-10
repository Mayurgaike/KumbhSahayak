const express = require('express');
const router = express.Router();
const authenticate = require('../../../middleware/authenticate');
const authorize = require('../policies/authorize');
const { PERMISSIONS } = require('../policies/permissions');
const custodyController = require('../controllers/custodyController');

router.use(authenticate);

// Get chain of custody history
router.get(
  '/logs',
  authorize(PERMISSIONS.UPDATE_CUSTODY),
  custodyController.getCustodyHistory
);

module.exports = router;

