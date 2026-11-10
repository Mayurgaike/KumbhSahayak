/**
 * Unified JSON Response Helpers
 * Guarantees a standardized, predictable contract for all frontend consumers.
 */

/**
 * Sends a standardized success response.
 *
 * @param {import('express').Response} res
 * @param {any} data - Response payload
 * @param {number} [statusCode=200] - HTTP status code
 * @param {string} [message=null] - Optional human-readable message
 * @param {object} [meta=null] - Optional extra metadata
 */
function sendSuccess(res, data, statusCode = 200, message = null, meta = null) {
  const payload = {
    success: true,
    data,
  };
  if (message) payload.message = message;
  if (meta) payload.meta = meta;

  return res.status(statusCode).json(payload);
}

/**
 * Sends a standardized paginated response.
 *
 * @param {import('express').Response} res
 * @param {Array} items - Page items
 * @param {number} total - Total count across all pages
 * @param {number} page - Current 1-based page
 * @param {number} limit - Items per page
 * @param {object} [extraMeta={}] - Additional metadata
 */
function sendPaginated(res, items, total, page, limit, extraMeta = {}) {
  const totalPages = Math.ceil(total / (limit || 1)) || 1;
  return res.status(200).json({
    success: true,
    data: items,
    cases: items,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
      ...extraMeta,
    },
  });
}

/**
 * Sends a standardized error response.
 *
 * @param {import('express').Response} res
 * @param {string} message - Error description
 * @param {number} [statusCode=400] - HTTP status code
 * @param {string} [code='BAD_REQUEST'] - Application error code
 * @param {any} [details=null] - Additional error details
 */
function sendError(res, message, statusCode = 400, code = 'BAD_REQUEST', details = null) {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

module.exports = {
  sendSuccess,
  sendPaginated,
  sendError,
};

