/**
 * Match Review Controller (Thin request parser & response serializer)
 */

const matchReviewService = require('../services/matchReviewService');
const { reviewMatchSchema } = require('../validators/lostPersonValidators');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const lockMatch = asyncHandler(async (req, res) => {
  const candidate = await matchReviewService.acquireReviewerLock(req.params.id, req.user.id);
  return sendSuccess(res, {
    lockedBy: candidate.lockedBy,
    lockedUntil: candidate.lockedUntil,
  }, 200, 'Reviewer lock acquired');
});

const renewHeartbeat = asyncHandler(async (req, res) => {
  const result = await matchReviewService.renewReviewerHeartbeat(req.params.id, req.user.id);
  return sendSuccess(res, result, 200, 'Reviewer lock heartbeat renewed');
});

const unlockMatch = asyncHandler(async (req, res) => {
  await matchReviewService.releaseReviewerLock(req.params.id, req.user.id);
  return sendSuccess(res, null, 200, 'Reviewer lock released');
});

const confirmMatch = asyncHandler(async (req, res) => {
  const { notes } = reviewMatchSchema.parse(req.body);
  const result = await matchReviewService.confirmMatch(req.params.id, req.user, notes);
  return sendSuccess(res, result, 200, 'Match confirmed successfully');
});

const rejectMatch = asyncHandler(async (req, res) => {
  const { rejectionReason } = reviewMatchSchema.parse(req.body);
  const result = await matchReviewService.rejectMatch(req.params.id, req.user, rejectionReason);
  return sendSuccess(res, result, 200, 'Match rejected as false positive');
});

module.exports = {
  lockMatch,
  renewHeartbeat,
  unlockMatch,
  confirmMatch,
  rejectMatch,
};

