/**
 * Anonymisation Controller (Thin request parser & response serializer)
 * Under 40 lines per handler.
 */

const anonymisationService = require('../services/anonymisationService');
const retentionWorker = require('../workers/retentionWorker');
const { anonymizeCaseSchema } = require('../validators/lostPersonValidators');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const anonymizeCase = asyncHandler(async (req, res) => {
  const { reason, force } = anonymizeCaseSchema.parse(req.body || {});
  const result = await anonymisationService.anonymizeCase(req.params.id, req.user, reason, force);
  return sendSuccess(res, result, 200, 'Case anonymized successfully');
});

const triggerRetention = asyncHandler(async (req, res) => {
  const result = await retentionWorker.runRetentionCycle(req.user);
  return sendSuccess(res, result, 200, 'Retention cycle completed');
});

module.exports = {
  anonymizeCase,
  triggerRetention,
};

