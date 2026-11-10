/**
 * Found Person Controller (Thin request parser & response serializer)
 */

const foundPersonService = require('../services/foundPersonService');
const { createFoundPersonSchema, custodyTransferSchema } = require('../validators/lostPersonValidators');
const { sendSuccess, sendPaginated } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const registerFoundPerson = asyncHandler(async (req, res) => {
  const parsed = createFoundPersonSchema.parse(req.body);
  const foundPerson = await foundPersonService.registerFoundPerson(parsed, req.user, req.file);
  const responseData = foundPerson.toObject ? foundPerson.toObject() : { ...foundPerson };
  responseData.candidates = foundPerson.candidates || [];
  return sendSuccess(res, responseData, 201, 'Found person registered and matching evaluated');
});

const getFoundPersonMatches = asyncHandler(async (req, res) => {
  const result = await foundPersonService.getFoundPersonMatches(req.params.id);
  return sendSuccess(res, result, 200, 'Found person matches retrieved');
});

const recompareFoundPerson = asyncHandler(async (req, res) => {
  const result = await foundPersonService.recompareFoundPerson(req.params.id);
  return sendSuccess(res, result, 200, 'Comparison refreshed');
});

const listFoundPersons = asyncHandler(async (req, res) => {
  const { items, total, page, limit } = await foundPersonService.listFoundPersons(
    { status: req.query.status, custodyPoint: req.query.custodyPoint },
    { page: req.query.page, limit: req.query.limit }
  );
  return sendPaginated(res, items, total, page, limit);
});

const transferCustody = asyncHandler(async (req, res) => {
  const parsed = custodyTransferSchema.parse(req.body);
  const updated = await foundPersonService.transferCustody(req.params.id, parsed, req.user);
  return sendSuccess(res, updated, 200, 'Custody successfully transferred');
});

module.exports = {
  registerFoundPerson,
  getFoundPersonMatches,
  recompareFoundPerson,
  listFoundPersons,
  transferCustody,
};

