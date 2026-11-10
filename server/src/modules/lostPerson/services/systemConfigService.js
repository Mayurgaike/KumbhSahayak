/**
 * System Configuration Service
 *
 * Manages runtime tunables (thresholds, timeouts, retention periods)
 * restricted to Super Admin, recording all updates in AuditLog.
 */

const { SystemConfig, AuditLog } = require('../../../models');
const { AUDIT_ENTITY_TYPE, ERROR_CODES } = require('../../../constants/lostPersonConstants');
const AppError = require('../../../common/errors/AppError');
const logger = require('../../../config/logger');

/**
 * Retrieves the global system configuration.
 * Automatically initializes singleton defaults if not already present.
 *
 * @returns {Promise<import('mongoose').Document>} SystemConfig document
 */
async function getConfig() {
  return SystemConfig.getGlobalConfig();
}

/**
 * Updates runtime tunables for the system.
 * Validates cross-field constraints (e.g. high >= low threshold) and logs an audit record.
 *
 * @param {object} updates - Validated config update fields
 * @param {object} actor - Authenticated user updating the config
 * @returns {Promise<import('mongoose').Document>} Updated SystemConfig document
 * @throws {AppError} If cross-field validation fails
 */
async function updateConfig(updates, actor) {
  const currentConfig = await SystemConfig.getGlobalConfig();

  // Validate threshold cross-constraints with existing database values if only one is updated
  const effectiveHigh = updates.matchingThresholdHigh !== undefined
    ? updates.matchingThresholdHigh
    : currentConfig.matchingThresholdHigh;

  const effectiveLow = updates.matchingThresholdLow !== undefined
    ? updates.matchingThresholdLow
    : currentConfig.matchingThresholdLow;

  if (effectiveHigh < effectiveLow) {
    throw AppError.badRequest(
      `High matching threshold (${effectiveHigh}%) cannot be lower than low matching threshold (${effectiveLow}%)`,
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  // Preserve previous values for audit trail
  const previousValues = {};
  for (const key of Object.keys(updates)) {
    previousValues[key] = currentConfig[key];
  }

  // Apply updates
  Object.assign(currentConfig, updates);
  currentConfig.updatedBy = actor?._id || actor?.id || null;
  await currentConfig.save();

  logger.info('System configuration updated by superadmin', {
    updatedBy: currentConfig.updatedBy,
    updatedFields: Object.keys(updates),
  });

  // Record audit log
  try {
    await AuditLog.create({
      entityType: AUDIT_ENTITY_TYPE.CONFIG,
      entityId: currentConfig._id,
      action: 'UPDATE_SYSTEM_CONFIG',
      actorId: actor?._id || actor?.id || null,
      actorRole: actor?.role || 'superadmin',
      reason: 'Runtime tunables modified via admin control panel',
      metadata: {
        previousValues,
        updatedFields: updates,
      },
      timestamp: new Date(),
    });
  } catch (auditErr) {
    logger.warn('Failed to record system config update in AuditLog', { error: auditErr.message });
  }

  return currentConfig;
}

module.exports = {
  getConfig,
  updateConfig,
};
