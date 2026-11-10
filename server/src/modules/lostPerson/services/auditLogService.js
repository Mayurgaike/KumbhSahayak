/**
 * Audit Log Service
 *
 * Provides searchable, paginated access to the immutable audit trail
 * for compliance, administrative reviews, and civic oversight.
 */

const { AuditLog } = require('../../../models');

/**
 * Lists audit log entries with optional filters and pagination.
 *
 * @param {object} filters - Filter criteria
 * @param {string} [filters.actorId] - User ID who triggered the action
 * @param {string} [filters.action] - Action name or partial regex
 * @param {string} [filters.entityType] - Target entity type (case, match, custody, config, photo)
 * @param {string} [filters.entityId] - Target entity ObjectId
 * @param {string|Date} [filters.startDate] - Start timestamp filter
 * @param {string|Date} [filters.endDate] - End timestamp filter
 * @param {number} [filters.page=1] - 1-based page number
 * @param {number} [filters.limit=20] - Number of items per page
 * @returns {Promise<{ logs: Array, total: number, page: number, limit: number }>}
 */
async function listAuditLogs(filters = {}) {
  const query = {};

  if (filters.actorId) {
    query.actorId = filters.actorId;
  }

  if (filters.action) {
    query.action = { $regex: new RegExp(filters.action, 'i') };
  }

  if (filters.entityType) {
    query.entityType = filters.entityType;
  }

  if (filters.entityId) {
    query.entityId = filters.entityId;
  }

  if (filters.startDate || filters.endDate) {
    query.timestamp = {};
    if (filters.startDate) {
      query.timestamp.$gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      query.timestamp.$lte = new Date(filters.endDate);
    }
  }

  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actorId', 'name email role')
      .lean(),
    AuditLog.countDocuments(query),
  ]);

  return {
    logs,
    total,
    page,
    limit,
  };
}

module.exports = {
  listAuditLogs,
};

