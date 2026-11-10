/**
 * Custody Controller (Thin request parser & response serializer)
 */

const custodyService = require('../services/custodyService');
const { sendSuccess } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const getCustodyHistory = asyncHandler(async (req, res) => {
  const history = await custodyService.getCustodyHistory({
    caseId: req.query.caseId,
    foundPersonId: req.query.foundPersonId,
  });
  return sendSuccess(res, history);
});

module.exports = {
  getCustodyHistory,
};

