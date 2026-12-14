const express = require('express');
const router = express.Router();
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize');
const alertController = require('../controllers/alertController');

router.use(authenticate);

// Visitors & all authenticated users poll active emergency alerts & notifications
router.get('/active', alertController.getActiveBroadcasts);
router.get('/notifications', alertController.getMyNotifications);

// Management roles ONLY (Super Admin, Zone Admin, Volunteer)
router.get(
  '/history',
  authorizeRole('superadmin', 'admin', 'volunteer'),
  alertController.getHistoryBroadcasts
);

router.post(
  '/broadcast',
  authorizeRole('superadmin', 'admin', 'volunteer'),
  alertController.sendBroadcast
);

router.patch(
  '/:id/deactivate',
  authorizeRole('superadmin', 'admin', 'volunteer'),
  alertController.stopBroadcast
);

module.exports = router;
