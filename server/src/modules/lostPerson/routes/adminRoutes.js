/**
 * Administrative Routes (SystemConfig, Audit Trail, Anonymisation)
 * Thin route definition file (path + middleware + controller only).
 */

const express = require('express');
const router = express.Router();

const authenticate = require('../../../middleware/authenticate');
const authorize = require('../policies/authorize');
const { PERMISSIONS } = require('../../../constants/lostPersonConstants');

const systemConfigController = require('../controllers/systemConfigController');
const auditLogController = require('../controllers/auditLogController');
const anonymisationController = require('../controllers/anonymisationController');

// All admin routes require authentication
router.use(authenticate);

// System Configuration (Super Admin only)
router.get(
  '/config',
  authorize(PERMISSIONS.MANAGE_SYSTEM_CONFIG),
  systemConfigController.getConfig
);

router.patch(
  '/config',
  authorize(PERMISSIONS.MANAGE_SYSTEM_CONFIG),
  systemConfigController.updateConfig
);

router.put(
  '/config',
  authorize(PERMISSIONS.MANAGE_SYSTEM_CONFIG),
  systemConfigController.updateConfig
);

// Audit Trail (Super Admin and Admin)
router.get(
  '/audit-logs',
  authorize(PERMISSIONS.VIEW_AUDIT_LOGS),
  auditLogController.listAuditLogs
);

// Case Anonymisation / GDPR Scrubbing (Super Admin only)
router.post(
  '/cases/:id/anonymize',
  authorize(PERMISSIONS.ANONYMIZE_CASE),
  anonymisationController.anonymizeCase
);

// Manual trigger for Retention Worker (Super Admin only)
router.post(
  '/retention/run',
  authorize(PERMISSIONS.MANAGE_SYSTEM_CONFIG),
  anonymisationController.triggerRetention
);

module.exports = router;

