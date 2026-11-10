/**
 * Handover Controller (Thin request parser & response serializer)
 */

const handoverService = require('../services/handoverService');
const { verifyHandoverSchema } = require('../validators/lostPersonValidators');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const verifyHandover = asyncHandler(async (req, res) => {
  const { otp, notes } = verifyHandoverSchema.parse(req.body);
  const updatedCase = await handoverService.verifyHandoverOtp(req.params.id, otp, req.user, notes);
  return sendSuccess(res, updatedCase, 200, 'Handover OTP verified and case reunited successfully');
});

const generateOtp = asyncHandler(async (req, res) => {
  const result = await handoverService.generateHandoverOtp(req.params.id);
  return sendSuccess(res, { expiresAt: result.expiresAt }, 200, 'Handover OTP refreshed and dispatched');
});

module.exports = {
  verifyHandover,
  generateOtp,
};

