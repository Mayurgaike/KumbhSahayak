/**
 * Case Controller (Thin request parser & response serializer)
 * Adheres strictly to the < 40 lines per handler guideline.
 */

const caseService = require('../services/caseService');
const { createCaseSchema, cancelCaseSchema } = require('../validators/lostPersonValidators');
const { sendSuccess, sendPaginated } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const createCase = asyncHandler(async (req, res) => {
  const parsedData = createCaseSchema.parse(req.body);
  const newCase = await caseService.createCase(parsedData, req.user, req.file);
  return sendSuccess(res, newCase, 201, 'Lost person case registered and search activated');
});

const getCase = asyncHandler(async (req, res) => {
  const caseDoc = await caseService.getCaseById(req.params.id, req.user);
  return sendSuccess(res, caseDoc);
});

const listCases = asyncHandler(async (req, res) => {
  const { cases, total, page, limit } = await caseService.listCases(
    { status: req.query.status, search: req.query.search },
    { page: req.query.page, limit: req.query.limit },
    req.user
  );
  return sendPaginated(res, cases, total, page, limit);
});

const cancelCase = asyncHandler(async (req, res) => {
  const { reason } = cancelCaseSchema.parse(req.body);
  const cancelledCase = await caseService.cancelCase(req.params.id, reason, req.user);
  return sendSuccess(res, cancelledCase, 200, 'Case cancelled successfully');
});

const markFamilyInformed = asyncHandler(async (req, res) => {
  const updatedCase = await caseService.markFamilyInformed(req.params.id, req.user);
  return sendSuccess(res, updatedCase, 200, 'Family informed status recorded');
});

const confirmFound = asyncHandler(async (req, res) => {
  const actor = { id: req.user.id, role: req.user.role };
  const reason = req.body?.reason || 'Confirmed found by field officer/volunteer';
  const updatedCase = await caseService.resolveCaseFound(req.params.id, reason, actor);
  return sendSuccess(res, updatedCase, 200, 'Case marked reunited');
});

module.exports = {
  createCase,
  getCase,
  listCases,
  cancelCase,
  markFamilyInformed,
  confirmFound,
};

