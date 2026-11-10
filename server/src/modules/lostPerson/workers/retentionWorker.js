/**
 * Retention Worker
 *
 * Scheduled background task that enforces data minimization and privacy compliance.
 * Anonymizes closed cases (reunited or cancelled) older than retentionDaysClosedCases.
 */

const { LostPersonCase, SystemConfig } = require('../../../models');
const {
  CLOSED_CASE_STATUSES,
  DEFAULT_CONFIG,
} = require('../../../constants/lostPersonConstants');
const anonymisationService = require('../services/anonymisationService');
const logger = require('../../../config/logger');

/**
 * Executes a single retention cycle across all eligible closed cases.
 *
 * @param {object} [triggerActor=null] - Actor who initiated the cycle (null if scheduled worker)
 * @returns {Promise<{ processedCount: number, failedCount: number, retentionDays: number, cutoffDate: Date }>}
 */
async function runRetentionCycle(triggerActor = null) {
  const config = await SystemConfig.getGlobalConfig();
  const retentionDays = config?.retentionDaysClosedCases || DEFAULT_CONFIG.RETENTION_DAYS_CLOSED_CASES;
  const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

  const eligibleCases = await LostPersonCase.find({
    status: { $in: CLOSED_CASE_STATUSES },
    isAnonymized: { $ne: true },
    updatedAt: { $lt: cutoffDate },
  }).select('_id status updatedAt');

  logger.info('Retention worker cycle started', {
    retentionDays,
    cutoffDate,
    eligibleCount: eligibleCases.length,
  });

  let processedCount = 0;
  let failedCount = 0;

  const actor = triggerActor || { id: null, role: 'system' };

  for (const c of eligibleCases) {
    try {
      await anonymisationService.anonymizeCase(
        c._id,
        actor,
        `Automated retention policy (${retentionDays} days elapsed)`
      );
      processedCount++;
    } catch (err) {
      failedCount++;
      logger.error('Failed to anonymize case in retention cycle', {
        caseId: c._id,
        error: err.message,
      });
    }
  }

  logger.info('Retention worker cycle completed', {
    processedCount,
    failedCount,
  });

  return {
    processedCount,
    failedCount,
    retentionDays,
    cutoffDate,
  };
}

module.exports = {
  runRetentionCycle,
};
