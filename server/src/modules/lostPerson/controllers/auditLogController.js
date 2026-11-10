/**
 * Audit Log Controller (Thin request parser & response serializer)
 * Under 40 lines per handler.
 */

const auditLogService = require('../services/auditLogService');
const { queryAuditLogsSchema } = require('../validators/lostPersonValidators');
const { sendPaginated } = require('../../../common/utils/responseHelper');
const asyncHandler = require('../../../common/utils/asyncHandler');

const listAuditLogs = asyncHandler(async (req, res) => {
  const parsedQuery = queryAuditLogsSchema.parse(req.query);
  const { logs, total, page, limit } = await auditLogService.listAuditLogs(parsedQuery);
  return sendPaginated(res, logs, total, page, limit);
});

module.exports = {
  listAuditLogs,
};

