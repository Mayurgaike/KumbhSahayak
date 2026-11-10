const express = require('express');
const router = express.Router();
const authenticate = require('../../../middleware/authenticate');
const authorize = require('../policies/authorize');
const { PERMISSIONS } = require('../policies/permissions');
const matchReviewController = require('../controllers/matchReviewController');

router.use(authenticate);

// Acquire Reviewer Lock (Volunteer, Admin)
router.post(
  '/:id/lock',
  authorize(PERMISSIONS.REVIEW_MATCH),
  matchReviewController.lockMatch
);

// Reviewer Heartbeat renewal (every 30s)
router.post(
  '/:id/heartbeat',
  authorize(PERMISSIONS.REVIEW_MATCH),
  matchReviewController.renewHeartbeat
);

// Voluntary Lock release
router.post(
  '/:id/unlock',
  authorize(PERMISSIONS.REVIEW_MATCH),
  matchReviewController.unlockMatch
);

// Confirm match (Admin, or Volunteer at scene)
router.post(
  '/:id/confirm',
  authorize(PERMISSIONS.CONFIRM_MATCH),
  matchReviewController.confirmMatch
);

// Reject match as false positive
router.post(
  '/:id/reject',
  authorize(PERMISSIONS.REVIEW_MATCH),
  matchReviewController.rejectMatch
);

module.exports = router;

