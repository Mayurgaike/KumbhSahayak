/**
 * System Config Controller (Thin request parser & response serializer)
 * Under 40 lines per handler.
 */

const systemConfigService = require('../services/systemConfigService');
const { updateSystemConfigSchema } = require('../validators/lostPersonValidators');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const getConfig = asyncHandler(async (req, res) => {
  const config = await systemConfigService.getConfig();
  return sendSuccess(res, config);
});

const updateConfig = asyncHandler(async (req, res) => {
  const parsedData = updateSystemConfigSchema.parse(req.body);
  const updated = await systemConfigService.updateConfig(parsedData, req.user);
  return sendSuccess(res, updated, 200, 'System configuration updated successfully');
});

module.exports = {
  getConfig,
  updateConfig,
};

