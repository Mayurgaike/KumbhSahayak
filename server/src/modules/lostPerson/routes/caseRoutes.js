const express = require('express');
const router = express.Router();
const authenticate = require('../../../middleware/authenticate');
const authorize = require('../policies/authorize');
const { PERMISSIONS } = require('../policies/permissions');
const upload = require('../../../config/upload');
const { reportCreateLimiter, handoverOtpLimiter } = require('../../../common/middleware/rateLimiter');
const caseController = require('../controllers/caseController');
const handoverController = require('../controllers/handoverController');

// All case routes require user authentication
router.use(authenticate);

// Create / report lost person case (Visitor, Volunteer, Admin)
router.post(
  '/',
  reportCreateLimiter,
  authorize(PERMISSIONS.REPORT_LOST),
  upload.single('photo'),
  caseController.createCase
);

// List cases (Visitors scoped to own cases, Volunteers/Admins see all)
router.get('/', caseController.listCases);

// Get single case details
router.get('/:id', caseController.getCase);

// Cancel case (with reason)
router.post('/:id/cancel', caseController.cancelCase);

// Backward-compatible resolve/found endpoint
router.patch('/:id', authorize(PERMISSIONS.VIEW_ALL_CASES), caseController.confirmFound);

// Record family informed (transition to FAMILY_INFORMED)
router.post('/:id/family-informed', authorize(PERMISSIONS.CONFIRM_MATCH), caseController.markFamilyInformed);

// Verify Handover OTP (Volunteer, Admin)
router.post(
  '/:id/verify-handover',
  handoverOtpLimiter,
  authorize(PERMISSIONS.VERIFY_HANDOVER),
  handoverController.verifyHandover
);

// Request / refresh handover OTP
router.post(
  '/:id/request-otp',
  authorize(PERMISSIONS.CONFIRM_MATCH),
  handoverController.generateOtp
);

module.exports = router;

