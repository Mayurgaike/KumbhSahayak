const express = require('express');
const router = express.Router();
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize');
const oversightController = require('../controllers/oversightController');

router.use(authenticate);

// Zone Admin & Super Admin: view volunteers and volunteer work records
router.get(
  '/admin-overview',
  authorizeRole('admin', 'superadmin'),
  oversightController.getAdminOverview
);

router.get(
  '/volunteer/:id',
  authorizeRole('admin', 'superadmin'),
  oversightController.getVolunteerDetail
);

router.patch(
  '/volunteers/:id/status',
  authorizeRole('admin', 'superadmin'),
  oversightController.updateVolunteerStatus
);

// Super Admin only: view all admins, admin work, and volunteers under each admin
router.get(
  '/superadmin-overview',
  authorizeRole('superadmin'),
  oversightController.getSuperAdminOverview
);

router.get(
  '/admin/:id',
  authorizeRole('superadmin'),
  oversightController.getAdminDetail
);

router.post(
  '/admins',
  authorizeRole('superadmin'),
  oversightController.createZoneAdmin
);

router.patch(
  '/admins/:id/status',
  authorizeRole('superadmin'),
  oversightController.updateAdminStatus
);

module.exports = router;
